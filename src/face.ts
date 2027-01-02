import * as THREE from 'three';
import { low } from './device'; import { BEARD, BEARD_HEAD } from './head'; import { FILL, toon } from './toon'; import { brushes, BROW, EYES, HER, HIM, LIPS, sheets } from './visage'; import { Express, FLEX } from './express';
export type Who = 'sagnik' | 'raina' | 'aman' | 'subham'; /** The last ten are for the two leads only; a roommate shows the nearest of the first six. */ export type Mood = 'soft' | 'smile' | 'blink' | 'shock' | 'shy' | 'angry' | 'laugh' | 'grin' | 'tease' | 'sad' | 'worry' | 'think' | 'surprise' | 'love' | 'sleepy' | 'wink'; export const MOODS: Mood[] = ['soft', 'smile', 'blink', 'shock', 'shy', 'angry']; export const plain = (m: Mood): Mood => MOODS.includes(m) ? m : m === 'laugh' || m === 'grin' || m === 'tease' || m === 'wink' || m === 'love' ? 'smile' : m === 'surprise' ? 'shock' : m === 'sleepy' ? 'blink' : 'soft';
/** Whole faces for the roommates, one picture for each mood. */
export function faceTexture(who: Who, mood: Mood) {
  const S = 1024, px = low ? 512 : S, c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d')!; g.scale(px / S, px / S); const skin = who === 'aman' ? '#d99a70' : '#e2a47c', shade = '#c98563', line = '#4a2230';
  const E = 176, Y = 520, blink = mood === 'blink' || mood === 'smile', wide = mood === 'shock' ? 1.14 : 1, h = 62 * wide, w = 80, opening = () => { g.beginPath(); g.moveTo(-w, 14); g.bezierCurveTo(-w * .7, -h, w * .55, -h * 1.12, w, -8); g.bezierCurveTo(w * .75, h * .82, -w * .55, h * .92, -w, 14); g.closePath(); };
  g.fillStyle = skin; g.fillRect(0, 0, S, S); g.lineCap = g.lineJoin = 'round';
  const { nib, soft } = brushes(g);
  const INK = '#25141f', FINE = '#7d4636';
  g.fillStyle = skin; g.fillRect(0, 0, 66, S); g.fillRect(S - 66, 0, 66, S);
  for (const s of [-1, 1]) { g.save(); g.translate(512 + s * E, Y); g.scale(s, 1);
    // brow
    g.save(); if (mood === 'angry') { g.translate(10, -122); g.rotate(-.27); g.translate(-10, 134); } g.fillStyle = '#231821'; g.beginPath(); const by = mood === 'shock' ? -26 : mood === 'shy' ? -6 : 0; g.moveTo(-96, -118 + by); g.quadraticCurveTo(10, -156 + by, 122, -112 + by); g.quadraticCurveTo(14, -124 + by, -92, -90 + by); g.closePath(); g.fill(); g.restore();
    if (blink) { const c = mood === 'smile' ? -50 : 50; nib([[-86, 12], [0, c], [90, 6]], 13, INK, .62, .2); nib([[-50, -52], [10, -84], [80, -46]], 4, FINE); }
    else { g.save(); opening(); g.fillStyle = '#fffaf7'; g.fill(); g.clip(); g.fillStyle = 'rgba(120,90,160,.33)'; g.fillRect(-w, -h * 1.2, w * 2, h * .62);
      const ir = 51 * (mood === 'shock' ? .8 : 1), q = g.createLinearGradient(0, -ir, 0, ir); q.addColorStop(0, '#1d0f16'); q.addColorStop(.5, '#5a3220'); q.addColorStop(1, '#b9773f'); g.fillStyle = q; g.beginPath(); g.ellipse(-3, 3, ir * .84, ir, 0, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#1d0f16'; g.stroke(); g.fillStyle = '#120a10'; g.beginPath(); g.ellipse(-3, 0, ir * .36, ir * .45, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,214,160,.55)'; g.beginPath(); g.ellipse(-3, ir * .62, ir * .45, ir * .22, 0, 0, 7); g.fill(); g.restore();
      g.fillStyle = '#25141f'; g.beginPath(); g.moveTo(-w - 6, 18); g.bezierCurveTo(-w * .7, -h - 8, w * .55, -h * 1.12 - 14, w + 4, -10); g.lineTo(w + 8, 6); g.bezierCurveTo(w * .5, -h * .84, -w * .6, -h * .72, -w - 6, 18); g.closePath(); g.fill(); // the fold of the lid is one light stroke
      nib([[w * .02, h * .70], [w * .62, h * .66], [w + 2, -4]], 5, '#4a2630', .72, .05);
      nib([[-w * .62, -h - 14], [w * .1, -h * 1.42], [w * .96, -h * .60]], 4.2, FINE, .6, .05);
      g.restore(); g.save(); g.translate(512 + s * E, Y); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-22, -24, 13, 16, -.3, 0, 7); g.fill(); g.beginPath(); g.arc(22, 26, 6, 0, 7); g.fill(); }
    g.restore(); }
  const blush = mood === 'shy' ? .75 : mood === 'angry' ? .85 : .22; for (const s of [-1, 1]) { const q = g.createRadialGradient(512 + s * 250, 640, 5, 512 + s * 250, 640, 105); q.addColorStop(0, `rgba(255,96,110,${blush})`); q.addColorStop(1, 'rgba(255,96,110,0)'); g.fillStyle = q; g.fillRect(512 + s * 250 - 110, 530, 220, 220); if (mood === 'shy') { for (let i = -1; i < 2; i++) nib([[512 + s * 250 + i * 26 + 9, 616], [512 + s * 250 + i * 26 - 9, 658]], 5.5, 'rgba(206,52,78,.75)', .4, .05); } }
  g.fillStyle = shade; g.beginPath(); g.moveTo(502, 640); g.lineTo(536, 657); g.lineTo(504, 664); g.closePath(); g.fill(); nib([[490, 660], [510, 671], [538, 657]], 5, FINE, .6, .05);
  const my = 772; if (mood === 'shock') { g.fillStyle = '#7a2436'; g.beginPath(); g.ellipse(512, my + 8, 34, 42, 0, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = line; g.stroke(); } else if (mood === 'smile') { g.fillStyle = '#8c2a3e'; g.beginPath(); g.moveTo(444, my - 8); g.quadraticCurveTo(512, my + 2, 580, my - 8); g.quadraticCurveTo(560, my + 56, 512, my + 56); g.quadraticCurveTo(464, my + 56, 444, my - 8); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(456, my - 3); g.quadraticCurveTo(512, my + 6, 568, my - 3); g.lineTo(560, my + 14); g.quadraticCurveTo(512, my + 20, 464, my + 14); g.fill(); nib([[434, my - 14], [512, my + 6], [590, my - 14]], 6, line, .5, .2); nib([[488, my + 72], [512, my + 78], [538, my + 71]], 4, line, .5, .05); } else { nib([[446, my - 7], [512, my + (mood === 'angry' ? -26 : mood === 'shy' ? 14 : 16)], [578, my - 9]], 7, line, .5, .18); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// ---- the two leads: a painted shadow and eyes with depth ----
const gauss = (y: number, c: number, w: number) => Math.exp(-(((y - c) / w) ** 2));
/** Distance from each cell to the nearest cell that is `on`, in cells. */
function distances(on: Uint8Array, N: number) { const D = new Float64Array(N * N), f = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1); for (let i = 0; i < D.length; i++) D[i] = on[i] ? 0 : 1e9; const pass = (at: (i: number) => number) => { for (let i = 0; i < N; i++) f[i] = D[at(i)]; let k = 0; v[0] = 0; z[0] = -1e18; z[1] = 1e18; for (let q = 1; q < N; q++) { let s = 0; for (; ;) { s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); if (s > z[k] || k === 0) break; k--; } if (s <= z[k]) { v[k] = q; } else { k++; v[k] = q; z[k] = s; } z[k + 1] = 1e18; } k = 0; for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; D[at(q)] = (q - v[k]) ** 2 + f[v[k]]; } }; for (let x = 0; x < N; x++) pass(i => i * N + x); for (let y = 0; y < N; y++) pass(i => y * N + i); return D.map(Math.sqrt); }
/**
 * Face shadow map. Eleven hand-placed shadow shapes, for light swinging from straight ahead to right behind, are blended by their
 * distance fields. Each texel then holds the light angle (0 ahead, 1 behind) at which that spot falls into shade.
 */
export const shadeMap = (() => { let t: THREE.DataTexture | null = null; return () => { if (t) return t; const N = 192, K = [0, .10, .19, .28, .37, .46, .55, .66, .80, .93, 1], edge = [-9, -1.04, -.90, -.66, -.38, -.12, .06, .34, .72, 1.02, 9], bend = [0, .1, .5, .9, 1, .9, .7, .5, .3, .1, 0], nose = [0, 0, .5, .9, 1.2, 1.5, 1.6, 1.6, 1.6, 1.6, 1.6];
  const lit: Uint8Array[] = []; K.forEach((_, i) => { const m = new Uint8Array(N * N), was = lit[i - 1]; for (let r = 0; r < N; r++) { const Y = ((r + .5) / N - .5) * .30, q = Y > 0 ? Y / .121 : Y / .130, w = .098 * Math.sqrt(Math.max(.03, 1 - q * q)) * (1 - Math.max(0, -q) ** 1.7 * .34), B = edge[i] * w + bend[i] * w * (.13 * gauss(Y, .012, .016) - .20 * gauss(Y, -.034, .024) + .12 * gauss(Y, -.074, .013) - .06 * gauss(Y, .07, .03));
    for (let c = 0; c < N; c++) { const X = ((c + .5) / N - .5) * .26; let on = X > B; const d = (.006 - Y) / .054; if (d > 0 && d < 1 && X < .0015 && X > -nose[i] * (.002 + .015 * d)) on = false; // the nose's own shadow
      if (i === 4 || i === 5) { const k = i === 4 ? 1 : .62, x = (X + .044) / (.026 * k), y = (Y + .032) / (.026 * k); if (y < .75 && y > -1.5 && Math.abs(x + .12 * y) < (y + 1.5) / 2.25) on = true; } // light that still catches the far cheek
      m[r * N + c] = +(on && (!was || was[r * N + c] === 1)); } } lit.push(m); });
  const inn = lit.map(m => distances(m.map(v => 1 - v), N)), out = lit.map(m => distances(m, N)); let T = new Float32Array(N * N); for (let p = 0; p < T.length; p++) { let i = 0; while (i < K.length - 2 && lit[i + 1][p]) i++; const a = Math.min(inn[i][p], 60), b = Math.min(out[i + 1][p], 60); T[p] = K[i] + (K[i + 1] - K[i]) * a / Math.max(1e-6, a + b); }
  for (let k = 0; k < 5; k++) { const B = T.slice(); for (let r = 1; r < N - 1; r++) for (let c = 1; c < N - 1; c++) { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += T[(r + a) * N + c + b]; B[r * N + c] = s / 9; } T = B; }
  const H = new Uint16Array(T.length); T.forEach((v, i) => H[i] = THREE.DataUtils.toHalfFloat(v)); t = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; })();
/** Face material for a lead: skin, eyes, brows and mouth laid over each other, shadow from the map above, a concave iris that shifts with the view, and warm light at the edge of the shade. */
export function leadFace(who: 'sagnik' | 'raina') {
  const he = who === 'sagnik', L = he ? HIM : HER, art = sheets(L), pic = (c: HTMLCanvasElement, colour = true) => { const t = new THREE.CanvasTexture(c); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, x = new Express(he), u = { ...x.u, shadeT: { value: shadeMap() }, eyeC: { value: pic(art.eyes) }, eyeT: { value: pic(art.open, false) }, lipC: { value: pic(art.lips) }, browT: { value: pic(art.brow, false) }, browC: { value: new THREE.Color(L.brow) }, irA: { value: new THREE.Color(he ? '#25110c' : '#1d0b07') }, irB: { value: new THREE.Color(he ? '#7f4823' : '#7a4322') } }, ir = L.iris, n1 = (v: number) => v < 0 ? `(${v.toFixed(2)})` : v.toFixed(2), box = (b: { x: number; y: number; w: number; h: number }) => `vec4(${[b.x, b.y, b.w, b.h].map(n1).join(',')})`;
  const m = toon({ map: pic(art.base), rim: .3 }), was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 fX,fY,fZ,vP;\n' + FLEX + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed=flex(transformed);').replace('#include <project_vertex>', '#include <project_vertex>\n vP=position; fX=normalize(normalMatrix*vec3(1.,0.,0.)); fY=normalize(normalMatrix*vec3(0.,1.,0.)); fZ=normalize(normalMatrix*vec3(0.,0.,1.));');
    s.fragmentShader = `varying vec3 fX,fY,fZ; uniform sampler2D shadeT,eyeC,eyeT,lipC,browT; uniform vec2 gaze,eyeMix; uniform vec4 eyeN,browL,browR; uniform vec3 lipN,irA,irB,browC; uniform float iris,blush,hot; float inEye=0.,edgeD=1.;
      /* one cell of a sheet. The steps come from outside: taken here they would jump where the face is mirrored */
      vec4 cell(sampler2D t,vec2 q,vec4 b,vec2 n,float i,vec2 dx,vec2 dy){ vec2 c=clamp((q-b.xy)/b.zw,.004,.996), k=vec2(1.,-1.)/(b.zw*n); return textureGrad(t,vec2((mod(i,n.x)+c.x)/n.x,1.-(floor(i/n.x+.001)+c.y)/n.y),dx*k,dy*k); }
      float inBox(vec2 q,vec4 b,float e){ vec2 c=min(q-b.xy,b.xy+b.zw-q); return smoothstep(0.,e,c.x)*smoothstep(0.,e,c.y); }\n${he ? BEARD_HEAD : ''}\n` + s.fragmentShader
      .replace('#include <uv_pars_fragment>', `#include <uv_pars_fragment>\n/* how far a spot is from falling into shade: positive is lit */ float faceD(vec3 L){ float x=dot(L,fX),z=dot(L,fZ),y=dot(L,fY); float a=acos(clamp(z/max(length(vec2(x,z)),1e-4),-1.,1.))/3.14159; a*=1.-.24*smoothstep(.15,.9,y); return texture2D(shadeT,vec2(x>0.?vMapUv.x:1.-vMapUv.x,vMapUv.y)).r-a; }`)
      .replace('#include <lights_toon_pars_fragment>', THREE.ShaderChunk.lights_toon_pars_fragment.replace('vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;', 'edgeD=faceD(directLight.direction); vec3 irradiance = max(.6*smoothstep(-.010,.010,edgeD)+.4*smoothstep(.055,.075,edgeD),inEye*.55) * directLight.color;'))
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 P=vec2(vMapUv.x,1.-vMapUv.y)*1024., gx=dFdx(P), gy=dFdy(P); float sd=P.x>512.?1.:-1.; vec2 mir=vec2(sd,1.);
        vec2 bq=vec2(abs(P.x-512.)-${n1(L.blush[0])},P.y-${n1(L.blush[1])}); float bl=exp(-dot(bq/vec2(${n1(L.blush[2] * .56)},${n1(L.blush[3] * .56)}),bq/vec2(${n1(L.blush[2] * .56)},${n1(L.blush[3] * .56)}))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.105,.095),min(.9,bl*blush)); // warm cheeks
        vec2 hq=vec2(bq.x+(bq.y+10.)*.42,bq.y+10.); float st=1e3; for(int i=-1;i<2;i++) st=min(st,abs(hq.x-float(i)*26.)+max(0.,abs(hq.y)-20.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.035,.060),smoothstep(3.4,1.4,st)*hot*.72);
        vec2 lq=P-vec2(512.,${n1(L.my)}); vec4 LB=${box(LIPS)}; vec3 lc=mix(cell(lipC,lq,LB,vec2(4.,3.),lipN.x,gx,gy),cell(lipC,lq,LB,vec2(4.,3.),lipN.y,gx,gy),lipN.z).rgb; float red=bl*blush*.8; diffuseColor.rgb=mix(diffuseColor.rgb,lc,inBox(lq,LB,16.)*(1.-min(.9,red)));
        vec2 eq=vec2(abs(P.x-512.)-${n1(L.eye)},P.y-520.), dx=gx*mir, dy=gy*mir; vec4 EB=${box(EYES)}; float a=sd>0.?eyeN.x:eyeN.z, b=sd>0.?eyeN.y:eyeN.w, k=sd>0.?eyeMix.x:eyeMix.y; vec3 ec=mix(cell(eyeC,eq,EB,vec2(4.,2.),a,dx,dy),cell(eyeC,eq,EB,vec2(4.,2.),b,dx,dy),k).rgb; float ew=inBox(eq,EB,18.); diffuseColor.rgb=mix(diffuseColor.rgb,ec,ew*(1.-min(.85,bl*blush)));
        vec4 em=mix(cell(eyeT,eq,EB,vec2(4.,2.),a,dx,dy),cell(eyeT,eq,EB,vec2(4.,2.),b,dx,dy),k)*ew; inEye=em.r;
        vec2 e=vec2((P.x-512.-sd*${n1(L.eye)}),520.-P.y)/vec2(${n1(ir * .84)},${n1(ir)})/iris-gaze; float r0=length(e),aa=clamp(fwidth(r0)*1.2,.004,.12); // never a branch here: the width of a pixel goes wrong along its edge and the rim of the eye sparkles
        { vec3 E=normalize(vViewPosition); vec3 v=vec3(dot(E,fX),dot(E,fY),max(dot(E,fZ),.4)); vec2 par=v.xy/v.z;
        vec2 p=e-par*.42*(1.-.8*min(r0*r0,1.)), q=e-par*.60; float r=length(p); // the iris is a bowl, the pupil sits at the bottom of it
        #if NUM_DIR_LIGHTS > 0
        vec2 Lh=vec2(dot(directionalLights[0].direction,fX),dot(directionalLights[0].direction,fY));
        #else
        vec2 Lh=vec2(-.3,.6);
        #endif
        Lh=normalize(Lh+vec2(0.,.7)); float an=atan(p.y,p.x), fib=.5+.5*sin(an*23.+sin(an*7.)*2.); vec3 c=mix(irA,irB,smoothstep(.55,-.75,dot(p,Lh))); c*=1.-.16*fib*smoothstep(.35,.8,r); float cr=smoothstep(.30,.36,dot(p,-Lh))*smoothstep(.98,.90,length(p*vec2(1.,1.02)+Lh*.02))*smoothstep(.52,.58,length(p+Lh*.16)); c+=irB*cr*.75; // light gathers on the far wall of the bowl
        c=mix(c,vec3(.012,.005,.010),smoothstep(.40+aa,.40-aa,length(q*vec2(1.05,.92)))); c=mix(c,vec3(.018,.007,.013),smoothstep(.80,.93,r0)); vec3 w=diffuseColor.rgb; w=mix(w,c,smoothstep(1.+aa,1.-aa,r0)); w*=mix(vec3(.90),vec3(.42,.35,.54),em.g*.85);
        vec2 kk=e+par*.10; float g1=length((kk-vec2(-.36,.36))*vec2(${he ? '3.3,2.7' : '4.0,3.3'})), g2=length((kk-vec2(.36,-.42))*8.); w=mix(w,vec3(1.02),max(smoothstep(1.+aa*3.,1.-aa*3.,g1),smoothstep(1.+aa*7.,1.-aa*7.,g2)*.9)); diffuseColor.rgb=mix(diffuseColor.rgb,w,smoothstep(.35,.65,em.r)); }
        { vec4 B=sd>0.?browL:browR; vec2 c0=vec2(-26.,4.), o=vec2(eq.x+B.w,eq.y-${n1(L.browY)}+B.x)-c0; float cs=cos(B.y),sn=sin(B.y); o=vec2(cs*o.x-sn*o.y,sn*o.x+cs*o.y)+c0; o.y+=B.z*(1.-pow((o.x-10.)/95.,2.)); float w=cell(browT,o,${box(BROW)},vec2(1.),0.,dx,dy).r*inBox(o,${box(BROW)},3.); diffuseColor.rgb=mix(diffuseColor.rgb,browC,smoothstep(.06,.94,w)*${he ? '1.' : '.93'}); } }\n${he ? BEARD : ''}`)
      .replace('#include <opaque_fragment>', `
      #if NUM_DIR_LIGHTS > 0
      { float w=exp(-pow((edgeD+.012)/.034,2.)); // blood under the skin, seen where light runs out
      #ifdef SELF
      w=max(w*gSelf,gSelf*(1.-gSelf)*2.6);
      #endif
      outgoingLight+=diffuseColor.rgb*directionalLights[0].color*.3183*vec3(.66,.10,.02)*w*(1.-inEye)*.62; }
      #endif
      ${FILL}
      #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'lead' + who;
  return { mat: m, x };
}
