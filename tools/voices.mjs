// Collects every spoken line in the game into private/voice-lines.json, then hands it to voices.py.
// Usage: npm run voices     (first time: pip install onnxruntime sherpa-onnx soundfile imageio-ffmpeg numpy; it then downloads a 2.7 GB voice model into private/voice-model)
// Needs a graphics card with about 4 GB free. Who sounds like what: tools/voice-cast.json. Mood and pronunciation of each line: tools/voice-script.txt.
import { createServer } from 'vite'; import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
const sv = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, logLevel: 'error', appType: 'custom' }), load = f => sv.ssrLoadModule('/src/' + f);
const [{ TEXT }, { LINES, WHO, named }, { NOTES, LAST, RAIN, SMOKE }, { voiceKey }] = [await load('story.ts'), await load('lines.ts'), await load('notes.ts'), await load('voice.ts')];
const out = new Map(), add = (who, t) => { if (t) out.set(voiceKey(who, t), { key: voiceKey(who, t), who, t }); }, walk = v => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (typeof v.t === 'string' && v.who) { if (v.who !== 'note') add(v.name?.toLowerCase() ?? v.who, v.t); } else Object.values(v).forEach(walk); } };
walk(TEXT); walk(RAIN); walk(SMOKE); add('sagnik', TEXT.fah); for (const t of TEXT.yap) for (const w of ['sagnik', 'raina']) add(w, t); for (const t of TEXT.roomies) for (const w of ['aman', 'subham']) add(w, t);
for (const [k, l] of Object.entries(WHO)) for (const w of l) for (const t of LINES[k]) add(w, t); for (const c of LINES.catName) add('raina', named(c)); for (const n of NOTES) add('sagnik', n.t); add('sagnik', LAST.t);
fs.writeFileSync('private/voice-lines.json', JSON.stringify([...out.values()], null, 1)); console.log(out.size, 'spoken lines'); await sv.close();
// the mood each line is acted in, so the face can match it
const moods = {}; for (const l of fs.readFileSync('tools/voice-script.txt', 'utf8').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const [who, m, t] = l.split(' | '); if (m.trim() !== 'chat' && (who === 'sagnik' || who === 'raina')) moods[voiceKey(who.trim(), t.trim())] = m.trim(); } fs.mkdirSync('public/voices', { recursive: true }); fs.writeFileSync('public/voices/moods.json', JSON.stringify(moods));
if (!process.argv.includes('--list')) process.exit(spawnSync(process.env.VOICE_PYTHON ?? 'python', ['tools/voices.py', ...process.argv.slice(2)], { stdio: 'inherit' }).status ?? 1);
