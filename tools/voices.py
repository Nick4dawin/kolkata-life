"""Turns private/voice-lines.json into small mp3 files in public/voices. Runs entirely on this computer: no text leaves it.
Your own recordings win: put private/my-voice/<key>.wav (or .m4a/.mp3) there and it is used instead. Keys are in private/voice-lines.json."""
import json, os, re, subprocess, sys, urllib.request
import numpy as np, soundfile as sf, imageio_ffmpeg
from kokoro_onnx import Kokoro
M='private/voice-model'; URL='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
os.makedirs(M,exist_ok=True); os.makedirs('public/voices',exist_ok=True); os.makedirs('private/my-voice',exist_ok=True)
for f in ('kokoro-v1.0.onnx','voices-v1.0.bin'):
    if not os.path.exists(f'{M}/{f}'): print('downloading',f); urllib.request.urlretrieve(URL+f,f'{M}/{f}')
K=Kokoro(f'{M}/kokoro-v1.0.onnx',f'{M}/voices-v1.0.bin'); FF=imageio_ffmpeg.get_ffmpeg_exe()
# voice (or a blend), speed, pitch
CAST={'sagnik':({'hm_omega':.55,'am_michael':.45},1.04,1.0),'raina':({'hf_alpha':.55,'af_heart':.45},1.03,1.03),'uncle':({'hm_psi':1},1.0,.90),'thakuma':({'hf_beta':1},.88,.93),'aman':({'hm_psi':.6,'am_puck':.4},1.1,1.05),'subham':({'hm_omega':.5,'am_onyx':.5},1.02,.94),'folkm':({'hm_psi':.6,'hm_omega':.4},1.08,1.0),'folkf':({'hf_beta':.7,'af_nova':.3},1.08,1.02),'claude':({'am_puck':.5,'bm_fable':.5},1.06,1.14)}
# Bengali and pet names, spelled the way they sound
BN=dict(p.split('=') for p in '''ei=एइ je=जे dada=दादा eta=एटा ki=कि peyechen=पेयेछेन ghaash-e=घाशे ghaash=घाश ghaash-er=घाशेर ghaash-o=घाशो chalaben=चालाबेन na=ना arre=आरे baba=बाबा eto=ऐतो boro=बोड़ो thakte=थाकते keno=कैनो bhai=भाइ ekhane=ऐखाने hoy=होय noy=नोय porechen=पोरेछेन ebar=ऐबार tao=टाओ porun=पोरुन bolchhe=बोलछे gaach=गाछ e=ए likha=लेखा ache=आछे porte=पोड़ते paren=पारेन ami=आमि nijer=निजेर haate=हाते jol=जोल diyechi=दियेछि chhi=छि shundor=शुन्दोर kharap=खाराप amar=आमार bagaan=बागान ghurun=घुरुन dakbo=डाकबो cha=चा khaben=खाबेन dutoi=दुटोइ kintu=किन्तु age=आगे namaan=नामान amader=आमादेर shomoy=शोमोय chhilo=छिलो bhalo=भालो ekhon=ऐखोन dekhun=देखुन ek=ऐक er=एर daag=दाग ke=के porishkar=पोरिश्कार korbe=कोरबे apnar=आपनार r=र naam=नाम tulbo=तुलबो ta=टा pochhondo=पोछोन्दो holo=होलो kore=कोरे debo=देबो didi=दीदी apni=आपनि ektu=ऐकटु bojhan=बोझान oke=ओके oi=ओइ dike=दिके o=ओ prem=प्रेम korchen=कोरछेन koren=कोरेन opor=ओपोर dekhe=देखे chalan=चालान chokh=चोख kothay=कोथाय notun=नोतुन to=तो uff=उफ़ wala=वाला dilam=दिलाम shunlen=शुनलेन aaste=आस्ते go=गो ore=ओरे re=रे phuchka=फुचका khabi=खाबि gorom=गोरोम thanda=ठान्डा aaj=आज gelo=गैलो khobor=खोबोर shondhe=शोन्धे hoye=होये kobe=कोबे hobe=होबे haan=हाँ bolo=बोलो bhalo=भालो khub=खूब kamray=कामड़ाय ma=मा chhele=छेले dekho=दैखो tomake=तोमाके phelechhe=फेलेछे laga=लगा le=ले bandh=बंद kar=कर kaku=काकू jethu=जेठू sorry=सोरि jacchi=जाच्छी bhul=भूल geche=गैछे theek=ठीक hai=है billi=बिल्ली bebez=बेबेज़ motkesh=मोटकेश raina=रैना sagnik=शाग्निक kalu=कालू kolkata=कोलकाता mishti=मिष्टि biryani=बिरियानी momo=मोमो luchi=लुची rosogolla=रोशोगोल्ला chanachur=चानाचूर nolen=नोलेन gur=गुड़ jhalmuri=झालमुड़ी payesh=पायेश beguni=बेगुनी munshi=मुन्शी maggi=मैगी bangla=बांग्ला biswa=बिश्शो aman=अमन subham=शुभम'''.split())
ALWAYS={'bebez','motkesh','raina','sagnik','kalu','kaku','jethu','kolkata','mishti','biryani','momo','luchi','rosogolla','phuchka','chanachur','nolen','gur','jhalmuri','payesh','beguni','munshi','maggi','cha','arre','haan','billi','uff','bhai','dada','bangla','biswa','aman','subham','theek','hai'}
BENGALI={'uncle','thakuma','folkm','folkf'}; PURE=re.compile(r'^(Haan, bolo|Arre|Bhai, head|Ek round|Door bandh|Sorry kaku|Jacchi|Bhul|Theek|Bolo, kon)')
SAY={'FAHHH!':'Faaaah!','Hmph.':'Hmmf.','…':'Hmm.','Hehe':'','Uff, same!':'Uff, same!'}
def clean(t):
    t=SAY.get(t,t); t=re.sub(r'(?i)^(ha(ha)+|haha|pfft|hehe(he)?)[.!,]*\s*','',t); t=t.replace('’',"'").replace('“','').replace('”','').replace('…',', ').replace('CC2','C C two'); t=re.sub(r'\b[A-Z]{3,}\b',lambda m:m.group(0) if m.group(0) in('GPS',) else m.group(0).lower(),t); return re.sub(r'^[,\s]+','',t).strip()
def desi(p):
    # American phonemes nudged towards Indian English
    for a,b in (('ɾ','ɖ'),('θ','t'),('ð','d'),('ɹ','ɾ'),('oʊ','oː'),('eɪ','eː'),('w','ʋ'),('v','ʋ'),('ɐ','ə')): p=p.replace(a,b)
    return re.sub(r't(?!ʃ)','ʈ',re.sub(r'd(?!ʒ)','ɖ',p))
def phon(who,t):
    bn=who in BENGALI or bool(PURE.match(t)); runs=[]
    for w in re.findall(r"[A-Za-z0-9'ঀ-৿]+(?:-[A-Za-z]+)*|[^\sA-Za-z0-9]+",t):
        l=w.lower(); parts=[w] if l in BN or '-' not in w else w.split('-')
        for q in parts:
            k=q.lower(); hi=k in BN and (bn or k in ALWAYS)
            if not re.search(r'[A-Za-z0-9]',q): (runs[-1][1].append(q) if runs else None); continue
            if runs and runs[-1][0]==hi: runs[-1][1].append(BN[k] if hi else q)
            else: runs.append([hi,[BN[k] if hi else q]])
    out=[]
    for hi,ws in runs:
        s=re.sub(r'\s+([,.!?:;]+)',r'\1',' '.join(ws)); p=K.tokenizer.phonemize(s,'hi' if hi else 'en-us'); out.append(p if hi else desi(p))
    return ' '.join(out).strip()
def style(b): return sum(K.get_voice_style(v)*w for v,w in b.items())
def make(l,dst):
    who,t=l['who'],l['t']; b,sp,pi=CAST[who]; own=next((f'private/my-voice/{l["key"]}{e}' for e in('.wav','.m4a','.mp3') if os.path.exists(f'private/my-voice/{l["key"]}{e}')),None)
    if own: subprocess.run([FF,'-y','-v','error','-i',own,'-ac','1','-ar','24000','private/tmp.wav'],check=True); a,sr=sf.read('private/tmp.wav')
    else:
        c=clean(t); a,sr=K.create(phon(who,c),voice=style(b),speed=sp/pi*(.8 if t.startswith('FAH') else 1),is_phonemes=True)
    a=np.asarray(a,dtype=np.float32); lv=np.abs(a)>.012; i=np.where(lv)[0]; a=a[max(0,i[0]-600):i[-1]+2400] if len(i) else a
    if not own and pi!=1: n=int(len(a)/pi); a=np.interp(np.linspace(0,len(a)-1,n),np.arange(len(a)),a)
    fr=np.array([np.sqrt(np.mean(a[j:j+720]**2)) for j in range(0,max(1,len(a)-720),720)]); rms=np.sqrt(np.mean(fr[fr>fr.max()*.15]**2)); a=np.tanh(a/rms*.13*1.1)/1.1; e=min(480,len(a)//4); a[-e:]*=np.linspace(1,0,e)
    sf.write('private/tmp.wav',a,sr); subprocess.run([FF,'-y','-v','error','-i','private/tmp.wav','-ac','1','-ar','24000','-b:a','32k',dst],check=True); return int(len(a)/sr*1000)
if __name__=='__main__':
    lines=json.load(open('private/voice-lines.json',encoding='utf8')); idx='public/voices/index.json'; old=json.load(open(idx)) if os.path.exists(idx) and '--all' not in sys.argv else {}; new={}
    for n,l in enumerate(lines):
        dst=f'public/voices/{l["key"]}.mp3'; own=any(os.path.exists(f'private/my-voice/{l["key"]}{e}') for e in('.wav','.m4a','.mp3')); new[l['key']]=old[l['key']] if l['key'] in old and os.path.exists(dst) and not own else make(l,dst)
        if n%40==0: print(n,'/',len(lines),flush=True)
    for f in os.listdir('public/voices'):
        if f.endswith('.mp3') and f[:-4] not in new: os.remove('public/voices/'+f)
    json.dump(new,open(idx,'w'),separators=(',',':')); print('done:',len(new),'lines,',sum(new.values())//1000,'seconds,',sum(os.path.getsize('public/voices/'+f) for f in os.listdir('public/voices'))//1024,'KB')
