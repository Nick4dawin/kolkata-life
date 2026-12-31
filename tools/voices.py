"""Turns private/voice-lines.json into small mp3 files in public/voices. Runs entirely on this computer: no text leaves it.
Voices: svara-TTS (Apache-2.0), trained on Indian speakers. Moods and pronunciation: tools/voice-script.txt. Every take is checked by a speech recogniser when one is installed; bad takes are redone.
Your own recordings win: put private/my-voice/<key>.wav (or .m4a/.mp3) there and it is used instead. Keys are in private/voice-lines.json.
Options: --all (record everything again), --who raina,uncle (only these, again), --keys 035eb008 (only these lines, again), --takes 4."""
import glob, hashlib, json, os, re, subprocess, sys, threading, time, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, onnxruntime as ort, soundfile as sf, imageio_ffmpeg
M='private/voice-model'; PORT=8431; FF=imageio_ffmpeg.get_ffmpeg_exe(); arg=lambda k,d='': sys.argv[sys.argv.index(k)+1] if k in sys.argv else d
FILES={'svara-Q6_K.gguf':('https://huggingface.co/mradermacher/svara-tts-v1-GGUF/resolve/main/svara-tts-v1.Q6_K.gguf','c77fd222eb443315e2aa481647b41b7443ad19393fba4e68a8d7d0d710719127'),'snac-decoder.onnx':('https://huggingface.co/onnx-community/snac_24khz-ONNX/resolve/main/onnx/decoder_model.onnx','9e2991fce96c3b49c508304e656052f4f6b860fe8432164fcd976eee195fd4f0'),'llama.zip':('https://github.com/ggml-org/llama.cpp/releases/download/b13865/llama-b13865-bin-win-vulkan-x64.zip',None)}
# speaker(s), speed, pitch. Several speakers: each line keeps one of them, so a street sounds like a crowd.
CAST=json.load(open('tools/voice-cast.json',encoding='utf8'))
# names and Bengali words inside English lines, in Bengali letters so they come out right
BN=dict(p.split('=') for p in 'motkesh=মোটকেশ bebez=বেবেজ raina=রায়না sagnik=সাগ্নিক kalu=কালু kaku=কাকু jethu=জেঠু cha=চা kolkata=কলকাতা mishti=মিষ্টি biryani=বিরিয়ানি momo=মোমো luchi=লুচি rosogolla=রসগোল্লা phuchka=ফুচকা chanachur=চানাচুর nolen=নলেন gur=গুড় jhalmuri=ঝালমুড়ি payesh=পায়েস beguni=বেগুনি bangla=বাংলা biswa=বিশ্ব amore=আমোরে mio=মিও haan=হ্যাঁ arre=আরে'.split())
def clean(t):
    t=re.sub(r'(?i)^(ha(ha)+|haha|pfft|hehe(he)*)[.!,]*\s*','',t).replace('’',"'"); t=re.sub('[“”]','',t); t=re.sub(r'^…\s*','',t).replace('…',', ')
    t=re.sub(r"\b[A-Z]{2,}\b",lambda m:m.group(0).lower(),t); t=re.sub(r'(?i)\bmy hair\b','my hair',t); t=re.sub(r'\bi\b','I',t); t=re.sub(r"[A-Za-z]+",lambda m:BN.get(m.group(0).lower(),m.group(0)),t).strip(); t=t[:1].upper()+t[1:]
    return t if re.search(r'[.!?।]$',t) else t+'!'
def script():
    d={}
    for l in open('tools/voice-script.txt',encoding='utf8'):
        if l.startswith('#') or not l.strip(): continue
        p=[x.strip() for x in l.split(' | ')]; d[(p[0],p[2])]=(p[1],p[3] if len(p)>3 else None)
    return d
def setup():
    os.makedirs(M,exist_ok=True)
    for n,(u,h) in FILES.items():
        f=f'{M}/{n}'
        if os.path.exists(f) or (n=='llama.zip' and glob.glob(f'{M}/llama/llama-server*')): continue
        print('downloading',n); urllib.request.urlretrieve(u,f+'.part')
        if h:
            s=hashlib.sha256()
            with open(f+'.part','rb') as r:
                while b:=r.read(1<<22): s.update(b)
            if s.hexdigest()!=h: raise SystemExit(f'{n}: the download does not match its checksum')
        os.replace(f+'.part',f)
    if not glob.glob(f'{M}/llama/llama-server*'): zipfile.ZipFile(f'{M}/llama.zip').extractall(f'{M}/llama'); os.remove(f'{M}/llama.zip')
def up():
    try: return json.load(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/health',timeout=2)).get('status')=='ok'
    except Exception: return False
def post(p,d): return json.load(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{PORT}{p}',json.dumps(d).encode(),{'Content-Type':'application/json'}),timeout=300))
DEC=None
def speak(speaker,text,mood,seed,temp):
    ids=post('/tokenize',{'content':f'{speaker}: {text}'+('' if mood=='neutral' else f' <{mood}>'),'add_special':False})['tokens']; r=post('/completion',{'prompt':[128000,128259,156939,*ids,128260,128009,128261,128257],'n_predict':min(1000,160+len(text)*13),'temperature':temp,'top_p':.8,'top_k':120,'min_p':0,'repeat_penalty':1.1,'repeat_last_n':64,'seed':seed,'return_tokens':True,'cache_prompt':False,'stop':['<custom_token_2>']}); c=[]
    for t in r['tokens']:
        if t==128258: break
        v=t-128266-(len(c)%7)*4096
        if t>=128266 and 0<=v<4096: c.append(v)
    n=len(c)//7
    if n<3: return None,False
    f=np.array(c[:n*7],np.int64).reshape(n,7); a=DEC.run(None,{i.name:x for i,x in zip(DEC.get_inputs(),(f[:,[0]].reshape(1,-1),f[:,[1,4]].reshape(1,-1),f[:,[2,3,5,6]].reshape(1,-1)))})[0].reshape(-1); return a.astype(np.float32),r['stop_type']!='limit'
# ---- checking ----
EARS={}; TURN=threading.Semaphore(4)
def ears():
    D=os.environ.get('VOICE_EARS') or M+'/ears'
    try: import sherpa_onnx as so
    except ImportError: return
    g=lambda p: (sorted(glob.glob(f'{D}/{p}',recursive=True),key=len) or [None])[0]; e=g('**/base.en-encoder.int8.onnx'); b=g('**/*bn-vosk*/encoder.onnx')
    if e: q=e[:-len('encoder.int8.onnx')]; EARS['en']=so.OfflineRecognizer.from_whisper(encoder=e,decoder=q+'decoder.int8.onnx',tokens=q+'tokens.txt',num_threads=2,tail_paddings=800)
    if b: q=os.path.dirname(b); EARS['bn']=so.OnlineRecognizer.from_transducer(tokens=q+'/tokens.txt',encoder=b,decoder=q+'/decoder.onnx',joiner=q+'/joiner.onnx',num_threads=2,decoding_method='modified_beam_search')
def hear(k,a):
    R=EARS[k]; s=R.create_stream(); s.accept_waveform(24000,np.concatenate([np.zeros(6000,np.float32),a,np.zeros(12000,np.float32)]))
    if k=='en': R.decode_stream(s); return s.result.text.strip()
    s.input_finished()
    while R.is_ready(s): R.decode_stream(s)
    return R.get_result(s).strip()
def squash(t): t=t.lower(); return re.sub(r'[^a-z\u0980-\u09ff]','',t).translate({ord(a):b for a,b in zip('ীূঊঈণষশওঁঃ','িুউইনসসো\u0020\u0020')}).replace(' ','')
def miss(want,got):
    a,b=squash(want),squash(got); d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p=d[:]; d[0]=i
        for j,y in enumerate(b,1): d[j]=min(p[j]+1,d[j-1]+1,p[j-1]+(x!=y))
    return d[-1]/max(1,len(a))
def pitch(a):
    f=[]
    for i in range(0,len(a)-1536,720):
        x=a[i:i+1536]
        if np.sqrt((x**2).mean())<.02: continue
        r=np.fft.irfft(np.abs(np.fft.rfft(x*np.hanning(1536),4096))**2)[:400]; k=60+np.argmax(r[60:]); 
        if r[k]>.45*r[0]: f.append(24000/k)
    return float(np.median(f)) if len(f)>4 else 0
def judge(text,a,plain='',hz=None):
    """0 is perfect. Wrong words, a pitch that does not suit the character, or far too long or short for the number of letters, count against a take."""
    sec=len(trim(a))/24000; want=.6+.07*len(re.findall('[\u0900-\u09ffA-Za-z]',text)); odd=max(0,sec/want-1.7)+max(0,.45-sec/want)*2; bn=len(re.findall('[\u0980-\u09ff]',text)); la=len(re.findall('[A-Za-z]',text)); k='bn' if bn>la else 'en' if la else None
    p=pitch(a) if hz else 0; odd+=0 if not p else .03*max(0,12*np.log2(hz[0]/p),12*np.log2(p/hz[1])); got=[]
    if 'bn' in EARS and bn: h=hear('bn',a); got.append((miss(text,h),h))
    w=re.sub('[\u0980-\u09ff]+','',plain or ('' if bn else text))
    if 'en' in EARS and re.search('[A-Za-z]{2}',w): h=hear('en',a); got.append((miss(w,h),h))
    m,h=min(got) if got else (0,''); return m+odd,h
# ---- sound ----
def trim(a,th=.02): i=np.where(np.abs(a)>th*max(.2,np.abs(a).max()))[0]; return a[max(0,i[0]-480):i[-1]+1900] if len(i) else a
def tight(a,most=.42):
    """Shorten long silences between sentences."""
    q=np.array([np.abs(a[j:j+240]).max() for j in range(0,len(a),240)])<.03*np.abs(a).max(); keep=np.ones(len(a),bool); n=0
    for j,z in enumerate(list(q)+[False]):
        if z: n+=1; continue
        if n*.01>most: c=int((n*.01-most)*24000); m=j*240-n*240+int(most*12000); keep[m:m+c]=False
        n=0
    return a[keep]
def level(a):
    fr=np.array([np.sqrt(np.mean(a[j:j+720]**2)) for j in range(0,max(1,len(a)-720),720)]); r=np.sqrt(np.mean(fr[fr>fr.max()*.15]**2)); a=np.tanh(a/r*.143)/1.1; e=min(480,len(a)//4); a[-e:]*=np.linspace(1,0,e); a[:96]*=np.linspace(0,1,96); return a
def split(t,plain):
    cut=lambda q: re.findall(r'[^.!?।]+[.!?।]*\s*',q); A,B=cut(t),cut(plain); out=[['','']]; same=len(A)==len(B)
    for i,s in enumerate(A):
        if out[-1][0] and len(out[-1][0])+len(s)>95: out.append(['',''])
        out[-1][0]+=s; out[-1][1]+=B[i] if same else ''
    return [(a.strip(),b.strip()) for a,b in out if a.strip()]
def length(f): return int(len(subprocess.run([FF,'-v','error','-i',f,'-ac','1','-ar','8000','-f','s16le','-'],capture_output=True).stdout)/16) # in ms
def own(k): return next((f'private/my-voice/{k}{e}' for e in('.wav','.m4a','.mp3') if os.path.exists(f'private/my-voice/{k}{e}')),None)
def take(l,S,takes):
    who,k=l['who'],l['key']; mood,say=S.get((who,l['t']),('chat',None)); text=say or clean(l['t']); c=CAST[who]; sp=c['speaker']; sp=sp[int(k,16)%len(sp)] if isinstance(sp,list) else sp; parts=[]; worst=0; heard=[]
    if c.get('mood') : mood=c['mood'].get(mood,mood)
    for i,(s,plain) in enumerate(split(text,clean(l['t']))):
        best=None
        for n in range(takes):
            a,ok=speak(sp,s,mood,int(k,16)%99991+i*31+n*977,[.65,.55,.75,.5,.8,.6][n%6])
            if a is None: continue
            with TURN: q,h=judge(s,a,plain,c.get('hz'))
            q+=0 if ok else .6
            if best is None or q<best[0]: best=(q,a,h)
            if best[0]<c.get('good',.38) or n and best[0]<.6: break # good at once, or the better of two; more only when clearly wrong
        parts+=[trim(best[1]),np.zeros(3600,np.float32)]; worst=max(worst,best[0]); heard.append(best[2])
    a=np.concatenate(parts[:-1]); w=f'private/voice-tmp/{k}.wav'; dst=f'public/voices/{k}.mp3'; p,v=c.get('pitch',1),c.get('speed',1); a=tight(a); sf.write(w,level(a),24000)
    subprocess.run([FF,'-y','-v','error','-i',w,'-af',f'asetrate={int(24000*p)},aresample=24000,atempo={v/p:.4f}','-ac','1','-b:a','40k',dst],check=True); os.remove(w); return k,length(dst),round(worst,2),sp,mood,text,' / '.join(heard)
if __name__=='__main__':
    setup(); os.makedirs('public/voices',exist_ok=True); os.makedirs('private/my-voice',exist_ok=True); os.makedirs('private/voice-tmp',exist_ok=True); lines=json.load(open('private/voice-lines.json',encoding='utf8')); S=script(); idx='public/voices/index.json'; old=json.load(open(idx)) if os.path.exists(idx) else {}; again=set(filter(None,arg('--who').split(','))); keys=set(filter(None,arg('--keys').split(','))); al='--all' in sys.argv; new={}; todo=[]
    for l in lines:
        k=l['key']; dst=f'public/voices/{k}.mp3'; o=own(k)
        if o: subprocess.run([FF,'-y','-v','error','-i',o,'-ac','1','-ar','24000',f'private/voice-tmp/{k}.wav'],check=True); a,_=sf.read(f'private/voice-tmp/{k}.wav',dtype='float32'); a=level(tight(trim(a),.36)); sf.write(f'private/voice-tmp/{k}.wav',a,24000); subprocess.run([FF,'-y','-v','error','-i',f'private/voice-tmp/{k}.wav','-b:a','40k',dst],check=True); os.remove(f'private/voice-tmp/{k}.wav'); new[k]=int(len(a)/24)
        elif k in old and os.path.exists(dst) and not al and l['who'] not in again and k not in keys: new[k]=old[k]
        else: todo.append(l)
    srv=None
    if todo:
        o=ort.SessionOptions(); o.intra_op_num_threads=2; DEC=ort.InferenceSession(M+'/snac-decoder.onnx',o,providers=['CPUExecutionProvider']); ears()
        if not up():
            exe=os.path.abspath(next(f for f in glob.glob(f'{M}/llama/llama-server*') if os.path.splitext(f)[1] in ('','.exe'))); gpu=re.findall(r'^\s+(\w+): ',subprocess.run([exe,'--list-devices'],capture_output=True,text=True).stdout,re.M); srv=subprocess.Popen([exe,*(['--device',gpu[0]] if gpu else []),'-m',M+'/svara-Q6_K.gguf','-ngl','99','-c','19200','-np','16','--load-mode','none','-bs','--host','127.0.0.1','--port',str(PORT),'--no-webui'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            for _ in range(120):
                if up(): break
                time.sleep(1)
        log=[]; t0=time.time(); who={l['key']:l['who'] for l in lines}
        try:
            with ThreadPoolExecutor(16) as P:
                for n,r in enumerate(P.map(lambda l: take(l,S,int(arg('--takes','4'))),todo),1):
                    new[r[0]]=r[1]; log.append(r); print(who[r[0]],r[2],r[4],r[5][:50],'|',r[6][:60],flush=True)
                    if n%20==0: print(n,'/',len(todo),round(time.time()-t0),'s',flush=True); json.dump({**old,**new},open(idx,'w'),separators=(',',':'))
        finally:
            if srv: srv.terminate()
        json.dump([[who[r[0]],*r] for r in sorted(log,key=lambda r:-r[2])],open('private/voice-report.json','w',encoding='utf8'),ensure_ascii=False,indent=0); bad=[r for r in log if r[2]>.35]; print(len(bad),'doubtful takes, listed first in private/voice-report.json')
    for f in os.listdir('public/voices'):
        if f.endswith('.mp3') and f[:-4] not in new: os.remove('public/voices/'+f)
    json.dump(new,open(idx,'w'),separators=(',',':')); print('done:',len(new),'lines,',sum(new.values())//1000,'seconds,',sum(os.path.getsize('public/voices/'+f) for f in os.listdir('public/voices'))//1024,'KB')
