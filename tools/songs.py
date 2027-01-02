"""Prepares the ride songs: private/music/<name>.mp3 (the originals) become small, evenly loud files in public/music. Names and licences are in src/radio.ts.
Only add songs that are free to share (CC0 or CC BY), and keep their maker on the Credits page. Usage: npm run songs"""
import json, os, re, subprocess, sys; import imageio_ffmpeg
FF=imageio_ffmpeg.get_ffmpeg_exe(); os.makedirs('public/music',exist_ok=True); names=re.findall(r"\b[kh]\('([a-z0-9-]+)'",open('src/radio.ts',encoding='utf8').read()); N='loudnorm=I=-18:TP=-1.5:LRA=11'
for n in names:
    src,dst=f'private/music/{n}.mp3',f'public/music/{n}.mp3'
    if not os.path.exists(src): print('missing',src); continue
    if os.path.exists(dst) and '--again' not in sys.argv: continue
    r=subprocess.run([FF,'-hide_banner','-threads','2','-i',src,'-af',N+':print_format=json','-f','null','-'],capture_output=True,text=True,encoding='utf8',errors='replace').stderr; m=json.loads(r[r.rindex('{'):r.rindex('}')+1])
    f=N+f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    subprocess.run([FF,'-y','-v','error','-threads','2','-i',src,'-map','0:a','-map_metadata','-1','-af',f,'-ar','44100','-c:a','libmp3lame','-b:a','112k','-joint_stereo','1',dst],check=True); print(n,f"{os.path.getsize(dst)/1e6:.1f} MB, was {m['input_i']} LUFS",flush=True)
