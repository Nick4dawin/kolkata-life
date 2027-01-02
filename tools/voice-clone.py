"""Speaks a character's lines in the voice of a short clip and puts them in private/my-voice/<key>.wav, where `npm run voices` picks them up. Runs only on this computer.
Model: Chatterbox Turbo (MIT, ResembleAI/chatterbox-turbo-ONNX) in private/voice-model/chatterbox. Clips stay in private/ and are never committed.
Only use a clip of someone who has agreed to it; both people here have. The synthetic starting voices (private/my-voice/base-*.wav) are still there as a fallback: --clip base-bengali.wav
Usage: python tools/voice-clone.py sagnik|raina [--keys a,b] [--again] [--takes 5] [--clip file] [--out folder/]"""
import json, os, re, sys, time, zlib; import numpy as np, onnxruntime as ort, soundfile as sf, sherpa_onnx as so; from tokenizers import Tokenizer
sys.path.insert(0,'tools'); sys.stdout.reconfigure(encoding='utf8'); import voices as v
D='private/voice-model/chatterbox/'; O='private/my-voice/'; who=sys.argv[1]
CLIP={'sagnik':('ref-calm.wav',1.,(90,165)),'raina':('her-n5.wav,accent-english.wav',1.,(200,320))}[who]; opts=lambda k,d: sys.argv[sys.argv.index(k)+1] if k in sys.argv else d; CLIP=(opts('--clip',CLIP[0]),*CLIP[1:]); OUT=opts('--out',O)
# how to read names and Bengali words with English letters
SAY=dict(p.split('=') for p in "motkesh=Moat-kaysh bebez=bay-bez raina=Rye-na sagnik=Shagnik kaku=kaakoo jethu=jaythoo cha=chaa kalu=Kaaloo amore=Amoray biswa=Bishwo bangla=Baangla kolkata=Kolkaata mishti=Mishtee luchi=Loochee rosogolla=Roshogolla phuchka=Foochka chanachur=Chaanachoor gur=Goor jhalmuri=Jhaalmoori payesh=Paayesh beguni=Baygoonee billi=billee".split())
# whole lines in Bengali: the earlier Bengali recording is kept and only its voice is changed
KEEP={'Haan, bolo bolo','Arre!','Jacchi, jacchi!','Bhul hoye geche!','Bolo, kon dike?','Theek hai, navigator!','FAHHH!'}
TAG={'sad':'[sigh] '}; GASP={'Who is THAT.','Sagnik. There’s a NOTE.','Did you write this? When did you write this?','Oh. It stopped.'}
def text(l,mood):
    t=l['t'].replace('’',"'").replace('“','').replace('”',''); fun=re.match(r'(?i)^(ha(ha)+|hehe(he)*|pfft)[.!,]*\s*',t); t=t[fun.end():] if fun else t; t=re.sub(r'^…\s*','',t).replace('…',', ').strip(); t=re.sub(r'\b[A-Z]{2,}\b',lambda m:m[0].lower(),t); t=re.sub(r'\bi\b','I',t)
    t='. '.join(s[:1].upper()+s[1:] for s in t.split('. ')); plain=t; t=re.sub('[A-Za-z]+',lambda m:SAY.get(m[0].lower(),m[0]),t); t+='' if re.search(r'[.!?]$',t) else '!' if mood in('happy','surprise','fear') else '.'
    t=HEAR.get(l['t'],t)
    return ('[laugh] ' if fun or l['t'] in LAUGH else '[gasp] ' if l['t'] in GASP else TAG.get(mood,'') if len(t)>18 else '')+t,plain
# lines the model stumbles over, written the way they should sound
HEAR={'A virgin mojito. I have self-respect.':'A virgin mo-heeto. I have self respect.','…I’m going to need a second cha.':"I'm going to need a second chaah.",'Ours now.':"It's ours, now.",'Mint. Again.':'Mint, again?','It’s how it goes now.':"It is how it goes, now.",'Crackpot.':'Crack-pot.','Crackpot?':'Crack-pot?','Hmph.':'Hmmph!','Kalu looks good.':'Kaaloo, looks good.','That’s just… humidity.':"That's just, humidity.",'I am ninety percent rain now.':"I'm ninety percent rain, right now.",'…':'[sigh]'}
LAUGH={'You’re holding the phone upside down, aren’t you?'}
opt=ort.SessionOptions(); opt.intra_op_num_threads=int(os.environ.get('VOICE_THREADS','10')); ses=lambda n: ort.InferenceSession(f'{D}onnx/{n}.onnx',opt,providers=['CPUExecutionProvider']); enc,emb,lm,dec=map(ses,('speech_encoder','embed_tokens','language_model_q4','conditional_decoder')); tok=Tokenizer.from_file(D+'tokenizer.json'); pk=[i.name for i in lm.get_inputs() if 'past_key_values' in i.name]
ex=so.SpeakerEmbeddingExtractor(so.SpeakerEmbeddingExtractorConfig(model='private/voice-model/ears/who.onnx',num_threads=2)); v.ears()
def face(a): s=ex.create_stream(); s.accept_waveform(24000,a); s.input_finished(); q=np.array(ex.compute(s)); return q/np.linalg.norm(q)
def bend(a,p): n=int(len(a)/p); return np.interp(np.arange(n)*p,np.arange(len(a)),a).astype(np.float32) if p!=1 else a
COLD=[enc.run(None,{'audio_values':bend(sf.read(O+c,dtype='float32')[0],CLIP[1])[None]}) for c in CLIP[0].split(',')] # a calm clip, and maybe a lively one
if who=='raina' and len(COLD)>1: COLD=[(np.concatenate([COLD[0][0][:,:1],COLD[1][0][:,1:]],1),*COLD[0][1:])] # who speaks comes from the first clip, how it is said from the second
def use(i): global COND,PROMPT,SP,FEAT; COND,PROMPT,SP,FEAT=COLD[i%len(COLD)]
use(0); ME=np.load(O+{'sagnik':'me.npy','raina':'her.npy'}[who])
def sound(q): return dec.run(None,dict(speech_tokens=np.concatenate([PROMPT,np.array([list(q)+[4299]*3],np.int64)],1),speaker_embeddings=SP,speaker_features=FEAT))[0].reshape(-1).astype(np.float32)
def speak(t,seed,temp):
    g=np.random.default_rng(seed); e=np.concatenate((COND,emb.run(None,{'input_ids':np.array([tok.encode(t).ids],np.int64)})[0]),1); n=e.shape[1]; past={k:np.zeros([1,16,0,64],np.float32) for k in pk}; pos=np.arange(n,dtype=np.int64)[None]; out=[6561]
    for _ in range(60+len(t)*3):
        r=lm.run(None,dict(inputs_embeds=e,attention_mask=np.ones((1,n),np.int64),position_ids=pos,**past)); l=r[0][0,-1].astype(np.float64); u=np.unique(out); l[u]=np.where(l[u]<0,l[u]*1.2,l[u]/1.2); k=np.argsort(-l)[:1000]; p=np.exp((l[k]-l[k[0]])/temp); p/=p.sum(); m=int(np.searchsorted(np.cumsum(p),.95))+1; c=int(k[g.choice(m,p=p[:m]/p[:m].sum())]); out.append(c)
        if c==6562: return sound([q for q in out[1:] if q<6561]),True
        past=dict(zip(pk,r[1:])); n+=1; pos=pos[:,-1:]+1; e=emb.run(None,{'input_ids':np.array([[c]],np.int64)})[0]
    return sound([q for q in out[1:] if q<6561]),False
def parts(t,most=170):
    o=['']
    for s in re.findall(r'[^.!?]+[.!?]*\s*',t):
        if o[-1] and len(o[-1])+len(s)>most: o.append('')
        o[-1]+=s
    return [p.strip() for p in o if p.strip()]
HA=['Ha ha ha ha! ','[laugh] Hahaha! ','Hahaha! ']
def score(a,plain,ok,fun=False):
    h=v.hear('en',a); got=re.findall(r'(?i)\b(?:a?ha)+h?\b',h); w=v.miss(plain,re.sub(r'(?i)\b(?:a?ha)+h?\b','',h) if fun else h)+(0 if not fun or 2<=sum(q.lower().count('ha') for q in got)<=9 else .3); s=float(face(a)@ME) if len(a)>9600 else .3; p=v.pitch(a); off=max(0,12*np.log2(CLIP[2][0]/p),12*np.log2(p/CLIP[2][1])) if p else 0; return min(w,1.2)+1.3*max(0,.62-s)+.04*off+(0 if ok else .8),w,s,p,h
if __name__=='__main__':
    arg=lambda k,d: sys.argv[sys.argv.index(k)+1] if k in sys.argv else d; keys=list(filter(None,arg('--keys','').split(','))); takes=int(arg('--takes','5')); S=v.script(); shift=int(arg('--seed','0')); os.makedirs('private/voice-tmp/bn',exist_ok=True); os.makedirs(OUT,exist_ok=True); rep=OUT+f"report-{who}{'-back' if '--back' in sys.argv else ''}.json"; R=json.load(open(rep,encoding='utf8')) if os.path.exists(rep) else {}; t0=time.time()
    L=[l for l in json.load(open('private/voice-lines.json',encoding='utf8')) if l['who']==who and (re.search('[A-Za-z]',l['t']) or l['key'] in keys) and (not keys or l['key'] in keys)]; L.sort(key=lambda l: keys.index(l['key']) if keys else 0); n=0
    if '--back' in sys.argv: L.reverse() # a second helper working from the end
    for l in L:
        k=l['key']; dst=OUT+k+'.wav'; mood=S.get((who,l['t']),('chat',))[0]
        if os.path.exists(dst) and '--again' not in sys.argv: continue
        if l['t'] in KEEP:
            src=f'private/voice-tmp/bn/{k}.mp3'
            if not os.path.exists(src): open(src,'wb').write(open(f'public/voices/{k}.mp3','rb').read())
            b=v.subprocess.run([v.FF,'-v','error','-i',src,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout; a=sound(enc.run(None,{'audio_values':np.frombuffer(b,np.float32).copy()[None]})[1][0]); r=score(a,l['t'],True); out=[v.trim(a)]; row=[0,r[1],r[2],r[3],v.hear('bn',a)]
        else:
            t,plain=text(l,mood); out=[]; row=None; A,B=parts(t),parts(plain); B=B if len(A)==len(B) else A
            for i,(s,pl) in enumerate(zip(A,B)):
                best=None
                for q in range(takes):
                    use(q+(mood in('happy','surprise','tease','laugh'))); fun=s.startswith('[laugh]'); a,ok=speak(HA[q%3]+s[8:] if fun else s,zlib.crc32(k.encode())+shift+i*101+q*7919,[.7,.8,.6,.75,.65,.85][q%6]); r=score(a,pl,ok,fun)
                    if best is None or r[0]<best[1][0]: best=(a,r)
                    if best[1][0]<.2 or q>=2 and best[1][0]<.32: break
                out+=[v.trim(best[0]),np.zeros(3600,np.float32)]; row=[round(best[1][0],2),*best[1][1:]] if row is None or best[1][0]>row[0] else row
            out=out[:-1]
        if k in R and '--again' in sys.argv and '--force' not in sys.argv and R[k][2]<=row[0]: print('kept the earlier take of',k,R[k][2],'<=',round(row[0],2),flush=True); continue
        sf.write(dst,np.clip(np.concatenate(out),-1,1),24000); n+=1; R[k]=[l['t'],mood,*[round(float(x),2) for x in row[:4]],row[4]]; json.dump(R,open(rep,'w',encoding='utf8'),ensure_ascii=False,indent=0); print(f"{n}/{len(L)} {time.time()-t0:.0f}s {k} total {row[0]:.2f} words {row[1]:.2f} like {row[2]:.2f} {row[3]:.0f}Hz | {l['t'][:60]} | {row[4][:70]}",flush=True)
