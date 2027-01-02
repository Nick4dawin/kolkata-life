import * as THREE from 'three';
import { low } from './device'; import type { Who } from './face';
/** The heads of the two leads, each drawn from photos of every side. Sagnik: long face, square jaw, flat chin, straight nose, deep-set eyes. Raina: a soft full oval with round cheeks, a small chin and a rounded nose. */
const ss = THREE.MathUtils.smoothstep, bell = (v: number, c: number, w: number) => Math.exp(-(((v - c) / w) ** 2));
/** Smooth line through points [at, value], sorted by `at`. */
const line = (p: [number, number][]) => (x: number) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, va] = p[i - 1], [b, vb] = p[i], h = b - a, t = (x - a) / h, s = (j: number) => j < 1 || j >= p.length - 1 ? 0 : (p[j + 1][1] - p[j - 1][1]) / (p[j + 1][0] - p[j - 1][0]), t2 = t * t, t3 = t2 * t; return va * (2 * t3 - 3 * t2 + 1) + s(i - 1) * h * (t3 - 2 * t2 + t) + vb * (-2 * t3 + 3 * t2) + s(i) * h * (t3 - t2); } return p[p.length - 1][1]; };
/** chin: how far the face goes below the eyes; lip: where the lips meet; wide and deep: half width and depth from the eyes (0) to under the chin (1); jaw: how steeply the jaw climbs to the ear. */
const HIM = { chin: .1355, lip: -.0735, top: .0950, crown: .120, jaw: .25, wide: line([[0, .0950], [.18, .0946], [.36, .0917], [.52, .0864], [.66, .0782], [.78, .0668], [.88, .0514], [.95, .0336], [1, 0]]), deep: line([[0, .0980], [.20, .0975], [.40, .0953], [.58, .0914], [.74, .0868], [.86, .0782], [.94, .0580], [1, 0]]), nose: [.0385, .0545, .0218, .0088, .0066], wing: [.0130, .0046], bridge: .0034, brow: .0042, socket: .0052, cheek: [.062, -.030, .0026, .018], lips: [.026, .0046, .0052], front: [-.110, .0022, .024] };
/** Aman: a shorter, rounder face with a broad nose. Subham: long and narrow, with a small chin. */
const AMAN: typeof HIM = { ...HIM, chin: .130, jaw: .23, top: .0960, wide: line([[0, .0960], [.18, .0958], [.36, .0935], [.52, .0888], [.66, .0808], [.78, .0694], [.88, .0532], [.95, .0345], [1, 0]]), nose: [.0385, .0540, .0190, .0100, .0078], wing: [.0138, .0050], bridge: .0020, brow: .0030, cheek: [.058, -.038, .0032, .020] }, SUBHAM: typeof HIM = { ...HIM, chin: .139, jaw: .27, top: .0935, wide: line([[0, .0935], [.18, .0928], [.36, .0892], [.52, .0828], [.66, .0738], [.78, .0624], [.88, .0478], [.95, .0312], [1, 0]]), nose: [.0395, .0555, .0225, .0084, .0062], brow: .0030, cheek: [.060, -.030, .0018, .018] };
const HER: typeof HIM = { chin: .131, lip: -.0738, top: .0945, crown: .118, jaw: .22, wide: line([[0, .0945], [.18, .0945], [.36, .0928], [.52, .0882], [.66, .0802], [.78, .0690], [.88, .0532], [.95, .0345], [1, 0]]), deep: line([[0, .0980], [.20, .0978], [.40, .0965], [.58, .0938], [.74, .0895], [.86, .0810], [.94, .0600], [1, 0]]), nose: [.0395, .0550, .0182, .0098, .0074], wing: [.0118, .0038], bridge: .0014, brow: .0012, socket: .0040, cheek: [.052, -.042, .0040, .022], lips: [.024, .0054, .0060], front: [-.109, .0042, .020] };
export function headOf(who: Who) {
  const he = who !== 'raina', H = { sagnik: HIM, raina: HER, aman: AMAN, subham: SUBHAM }[who], LIP = H.lip;
  const g = new THREE.SphereGeometry(1, low ? 56 : 96, low ? 64 : 104), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, N = new THREE.Vector3(); for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.max(0, -y), r = Math.max(1e-5, Math.hypot(x, z)), sn = x / r, cs = z / r; let X: number, Y: number, Z: number;
    // the jaw climbs from the chin to the ear, and the skull turns in behind it
    const up = 1 - (H.jaw * ss(-cs, -.86, .06) + .24 * ss(-cs, .0, .9)) * (1 - .35 * ss(d, .90, 1)) - .05 * ss(d, .90, 1);
    if (y > 0) { X = x * H.top; Y = y * H.crown; Z = z * (z > 0 ? .098 : .112); } else { const q = Math.sign(sn) * Math.abs(sn) ** (he ? 1 - .03 * ss(d, .3, .8) : 1); X = q * H.wide(d) * (1 - .10 * ss(-cs, .0, .9) * ss(d, .4, 1)); Y = -d * H.chin * up; Z = cs > 0 ? cs * H.deep(d) : z * .112 * (1 - .16 * d) * (1 - d * d * .18); }
    const u = .5 + X / .26, v = .5 + (y > 0 ? Y : -d * H.chin * (1 + (up - 1) * ss(cs, 1, .5))) / .30;
    if (z > .2) { const t = ss(-Y, -.010, .038), A = Math.abs(X); // the nose: a straight bridge, a rounded tip and two wings
      Z += t ** 1.2 * (1 - ss(-Y, H.nose[0], H.nose[1])) * H.nose[2] * bell(X, 0, H.nose[3] + H.nose[4] * t) + H.wing[1] * bell(A, H.wing[0], .0062) * bell(Y, -.0425, .0065) + H.bridge * bell(X, 0, .009) * bell(Y, .006, .014);
      Z += H.brow * bell(Y, .030, .013) * bell(A, .030, .030) - H.socket * bell(Y, .001, .013) * bell(A, .043, .020) + H.cheek[2] * bell(Y, H.cheek[1], .018) * bell(A, H.cheek[0], H.cheek[3]); // brow, sockets, cheekbones
      Z += bell(X, 0, H.lips[0]) * (H.lips[1] * bell(Y, LIP + .0064, .0048) + H.lips[2] * bell(Y, LIP - .0078, .0056) - .0016 * bell(Y, LIP, .0022) - .0030 * bell(Y, LIP - .0165, .0050)) + H.front[1] * bell(Y, H.front[0], .013) * bell(X, 0, H.front[2]); }
    if (who === 'sagnik' || who === 'aman') { const k = .0030 * ss(-Y, .060, .095) * ss(cs, -.2, .25); X += Math.sign(x) * k * Math.min(1, Math.abs(sn) * 2.5); Z += k * Math.max(0, cs); } // the beard has a little thickness
    p.setXYZ(i, X, Y, Z); N.set(x * .66, y * .42 + .14, z + .46).normalize(); n.setXYZ(i, N.x, N.y, N.z); uv.setXY(i, cs > -.15 ? THREE.MathUtils.clamp(u, .07, .93) : .5 + Math.sign(x || 1) * .47, v);
  } return g;
}
/** One ear, for the wearer's side `s`: a rolled rim, the hollow inside it and a lobe. Two parts, skin and shade. */
export function ear(s: number, skin: THREE.Material, shade: THREE.Material) {
  const g = new THREE.Group(), rim = new THREE.CatmullRomCurve3([[.004, .004, -.004], [.006, .016, .008], [.009, .027, .004], [.012, .029, -.008], [.014, .020, -.018], [.013, .004, -.020], [.010, -.012, -.014], [.006, -.024, -.005], [.003, -.028, .003], [.002, -.020, .007]].map(p => new THREE.Vector3(...p as [number, number, number])));
  const t = new THREE.TubeGeometry(rim, low ? 24 : 40, .0043, 8), q = t.attributes.position, c = new THREE.Vector3(), K = low ? 24 : 40; for (let i = 0; i <= K; i++) { rim.getPointAt(i / K, c); const w = .62 + .55 * Math.sin(Math.PI * Math.min(1, i / K * 1.05)) + .25 * bell(i / K, .84, .10); for (let j = 0; j <= 8; j++) { const o = i * 9 + j; q.setXYZ(o, c.x + (q.getX(o) - c.x) * w, c.y + (q.getY(o) - c.y) * w, c.z + (q.getZ(o) - c.z) * w); } } t.computeVertexNormals();
  const plate = new THREE.SphereGeometry(1, 20, 16), bowl = new THREE.SphereGeometry(1, 14, 10), nub = new THREE.SphereGeometry(1, 10, 8); plate.scale(.0060, .0265, .0150).rotateX(-.16).translate(.0058, .000, -.0060); bowl.scale(.0030, .0120, .0075).rotateX(-.20).translate(.0105, -.0035, -.0052); nub.scale(.0042, .0058, .0036).translate(.0060, -.0050, .0052);
  for (const [a, m] of [[t, skin], [plate, skin], [bowl, shade], [nub, skin]] as const) g.add(new THREE.Mesh(a, m)); g.scale.set(s, 1, 1); if (s < 0) g.traverse(o => { if (o instanceof THREE.Mesh) { const x = o.geometry.index!; for (let i = 0; i < x.count; i += 3) { const a = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, a); } } }); return g;
}
/** The beard, drawn hair by hair in the shader so it stays sharp from any side: dark on the lip and chin, thin enough on the sides to see skin. Goes after the face picture is read; `vP` is the spot on the head. */
export const BEARD_HEAD = `varying vec3 vP; uniform float jawOpen,lipW,lipUp; float hsh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float strand(vec2 q,float den){ q.y+=hsh(vec2(floor(q.x),3.))*7.; vec2 c=floor(q),f=fract(q)-.5; float aa=clamp(fwidth(q.x)*.8,.02,.5), x=f.x+(hsh(c+1.7)-.5)*.34+f.y*(hsh(c+7.3)-.5)*.8, w=.30*smoothstep(.52,.05,abs(f.y+.08)); return smoothstep(w+aa,w-aa,abs(x))*step(hsh(c+3.1),den)*(1.-smoothstep(.3,.5,aa)*.45); }
vec2 turn(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }`;
/** `full`: 0 is dark on the chin and thin at the sides, 1 is one even beard up to the ears. */
export const beard = (full: number) => `{ float X=abs(vP.x), y=vP.y, s=atan(X,vP.z)*.092, side=1.-step(vP.x,0.)*2.; vec2 o=vec2(vP.x>0.?0.:37.,0.);
  float hs=max(strand(turn(vec2(s,y),.42)*vec2(430.,120.)+o,.80),strand(turn(vec2(s,y),.22)*vec2(390.,108.)+o+11.5,.65)), hc=max(strand(turn(vec2(X,y),.10)*vec2(350.,105.)+o,.9),strand(turn(vec2(X,y),-.14)*vec2(300.,95.)+o+5.5,.8)), hm=strand(turn(vec2(X,y),1.02)*vec2(380.,120.)+o,.95);
  float line=-.082+.070*pow(clamp((s-.030)/.104,0.,1.),2.1), under=line-y+(hs-.4)*.006; // below the line that runs from the sideburn to the corner of the mouth
  float cheek=smoothstep(-.003,.016,under)*smoothstep(.153,.143,s+max(0.,-y-.06)*-.25);
  float chin=smoothstep(.058,.030,X+(hc-.5)*.006)*smoothstep(-.084,-.0955,y+jawOpen*.9+(hc-.5)*.005);
  float bare=${(1 - .55 * full).toFixed(2)}*smoothstep(1.15,.72,length(vec2((X-.0158)/.0098,(y+.0845+jawOpen)/.0125))+(hc-.5)*.22); chin*=1.-bare*.92;
  float soul=smoothstep(.0112,.0050,X+(hc-.5)*.003+max(0.,y+.094)*.25)*smoothstep(-.0850-jawOpen,-.0885-jawOpen,y)*smoothstep(-.112,-.104,y);
  float rise=max(0.,lipUp)*min(1.3,X*X/.00085), top=-.0500-8.6*X*X+rise*.55, bot=-.0656-8.2*X*X+rise*1.05, lip=smoothstep(-.0016,.0016,top-y+(hm-.5)*.0036)*smoothstep(-.0010,.0014,y-bot+(hm-.5)*.0026)*smoothstep(.0435,.0360,X-lipW*.5)*(1.-.16*smoothstep(.0024,.0006,X));
  float join=smoothstep(.0262,.0302,X-lipW*1.1)*smoothstep(.0425,.0360,X-lipW+(hc-.5)*.004)*smoothstep(-.0700,-.0780,y)*.80; // from the moustache down to the chin, a little thinner
  join*=1.-bare*.9; float dark=clamp(max(max(chin,soul),max(lip,join)),0.,1.); cheek*=1.-.8*step(s,.034)*(1.-dark);
  const vec3 INKY=vec3(.0120,.0062,.0066), BROWN=vec3(.0440,.0205,.0160); vec3 c=diffuseColor.rgb; float lit=1.-inEye;
  c=mix(c,c*vec3(.47,.40,.42),cheek*${(.78 + .12 * full).toFixed(2)}*lit); c=mix(c,INKY*2.6,cheek*hs*${(.56 + .36 * full).toFixed(2)}*lit); c=mix(c,mix(INKY,BROWN,(max(hc*step(.5,1.-lip),hm*step(.5,lip)))*.30),dark*${(.95 - .13 * full).toFixed(2)}*lit); diffuseColor.rgb=c; }`;
