// Construye la escena: todo el edificio va en unas pocas mallas para que dibujarlo cueste poco
import * as T from './vendor/three.js'; import * as M from './shared/map.js';
const tc = new T.Color(); const lin = h => { tc.setHex(h); return [tc.r, tc.g, tc.b]; };
export class Builder {
  constructor() { this.p = []; this.c = []; this.i = []; }
  quad(v, col, k = [1, 1, 1, 1]) { const n = this.p.length / 3, l = lin(col); v.forEach((q, j) => { this.p.push(...q); this.c.push(l[0] * k[j], l[1] * k[j], l[2] * k[j]); }); this.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  box(x, y, z, hx, hy, hz, col, c = 1, s = 0, ao = 1) {
    const w = (a, b, d) => [x + a * hx * c - d * hz * s, y + b * hy, z + a * hx * s + d * hz * c], lit = (nx, nz) => 0.66 + 0.2 * Math.abs(nx) + 0.1 * (nz > 0) + 0.06 * nx;
    const f = (nx, nz, ...v) => { const L = lit(nx * c - nz * s, nx * s + nz * c); this.quad(v, col, [L * ao, L * ao, L, L]); };
    f(1, 0, w(1, -1, 1), w(1, -1, -1), w(1, 1, -1), w(1, 1, 1)); f(-1, 0, w(-1, -1, -1), w(-1, -1, 1), w(-1, 1, 1), w(-1, 1, -1));
    f(0, 1, w(-1, -1, 1), w(1, -1, 1), w(1, 1, 1), w(-1, 1, 1)); f(0, -1, w(1, -1, -1), w(-1, -1, -1), w(-1, 1, -1), w(1, 1, -1));
    this.quad([w(-1, 1, 1), w(1, 1, 1), w(1, 1, -1), w(-1, 1, -1)], col); this.quad([w(-1, -1, -1), w(1, -1, -1), w(1, -1, 1), w(-1, -1, 1)], col, [.62, .62, .62, .62]); return this;
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
export const VC = new T.MeshBasicMaterial({ vertexColors: true });
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const noise = (g, w, h, a, n) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${a * Math.random()})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } };
const TEX = {
  tile: [2.4, (g, w, h) => { g.fillStyle = '#c9c1ae'; g.fillRect(0, 0, w, h); noise(g, w, h, .22, 1500); g.strokeStyle = '#a79f8c'; g.lineWidth = 2; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2); g.strokeRect(0, 0, w, h); }],
  check: [2.4, (g, w, h) => { g.fillStyle = '#e3d8c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c98f5a'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); noise(g, w, h, .1, 700); }],
  stone: [3, (g, w, h) => { g.fillStyle = '#a8a294'; g.fillRect(0, 0, w, h); noise(g, w, h, .2, 1300); g.strokeStyle = '#8a8477'; g.lineWidth = 2; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.strokeRect(j * w / 2 + (i % 2) * 30, i * h / 3, w / 2, h / 3); }],
  grass: [5, (g, w, h) => { g.fillStyle = '#6fa04a'; g.fillRect(0, 0, w, h); noise(g, w, h, .22, 2600); }],
  court: [4, (g, w, h) => { g.fillStyle = '#2f72b5'; g.fillRect(0, 0, w, h); noise(g, w, h, .12, 1800); }],
  step: [2, (g, w, h) => { g.fillStyle = '#bdb8ac'; g.fillRect(0, 0, w, h); noise(g, w, h, .15, 800); g.strokeStyle = '#97917f'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }],
  wood: [3, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(30,48%,${56 + (i * 5 % 9)}%)`; g.fillRect(0, i * h / 8, w, h / 8); g.fillStyle = '#7d5227'; g.fillRect(0, i * h / 8, w, 1); g.fillRect((i * 53) % w, i * h / 8, 1, h / 8); } noise(g, w, h, .07, 500); }]
};
export function buildWorld(scene) {
  const chunks = {}, at = (x, z) => chunks[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)] ||= new Builder();
  for (const s of M.solids) {
    const b = at(s.x, s.z), add = (lo, hi, col, g = 0, ao = 1) => b.box(s.x, (lo + hi) / 2, s.z, s.hx + g, (hi - lo) / 2, s.hz + g, col, s.c, s.s, ao);
    if (s.band && s.y0 <= 0 && s.y1 > 1) { add(s.y0, 1.05, s.band, 0, .8); if (s.y1 > 1.2) add(1.05, s.y1, s.col); }
    else if (s.desk) { b.box(s.x, s.y1 - .04, s.z, s.hx, .04, s.hz, s.col, s.c, s.s); for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { const a = i * (s.hx - .06), d = j * (s.hz - .06); b.box(s.x + a * s.c - d * s.s, .34, s.z + a * s.s + d * s.c, .03, .34, .03, 0x55606b, s.c, s.s); } }
    else if (s.vend) { add(s.y0, s.y1, s.col, 0, .8); b.box(s.x - s.hx - .01, 1.25, s.z - .1, .01, .5, .42, 0x9fe3ff); }
    else add(s.y0, s.y1, s.col, 0, s.roof ? 1 : .72);
  }
  const X = M.X, Z = M.Z, D = Math.PI / 180;
  // Vigas de hormigón marcando el ritmo de los aleros
  for (let y = 200; y < 930; y += 19) { at(-50, y - 560).box(X(313) - .75, M.H - .13, Z(y), .75, .13, .09, 0xa8a294); if (y > 460) at(50, y - 560).box(X(1130) + .75, M.H - .13, Z(y), .75, .13, .09, 0xa8a294); if (y > 485 && y < 700) at(-10, y - 560).box(X(548), M.H - .13, Z(y), 1.8, .13, .09, 0xa8a294); }
  for (let a = -88; a < 0; a += 3.75) { const c = Math.cos(a * D), s = Math.sin(a * D); for (const [r, l] of [[204, 2.2], [306, .8]]) at(50, -50).box(X(725 + r * c), M.H - .13, Z(460 + r * s), l, .13, .09, 0xa8a294, c, s); }
  for (let x = 770; x < 980; x += 27) at(5, x < 9 ? 1 : -1).box(X(x), 5.75, Z(558), .14, .25, 9.9, 0x8d5a34);
  const alpha = [];
  for (const d of M.decor) { const b = at(d.x || 0, d.z || 0);
    if (d.k === 'tree') { for (const [ox, oy, oz, r, c] of [[0, 3.1, 0, 1.35, 0x568f3d], [.8, 2.7, .4, .95, 0x4b8236], [-.7, 2.8, -.5, 1, 0x63a047]]) b.box(d.x + ox, oy * d.s, d.z + oz, r * d.s, r * .75 * d.s, r * d.s, c, Math.cos(oy * 9), Math.sin(oy * 9), .75); }
    else if (d.k === 'pc') { const c = Math.cos(d.rot), s = Math.sin(d.rot); b.box(d.x, 1, d.z, .28, .2, .03, 0x23303a, c, s).box(d.x, 1, d.z + .035, .25, .17, .005, 0x5fc6ff, c, s).box(d.x, .78, d.z, .05, .05, .05, 0x23303a, c, s); }
    else if (d.k === 'board') b.box(d.x, 1.7, d.z, 1.5, .6, .03, 0x8a6a44).box(d.x, 1.7, d.z + .03, 1.42, .53, .015, 0x2d5a45).box(d.x, 1.72, d.z + .05, .8, .015, .004, 0xe8efe8).box(d.x - .3, 1.55, d.z + .05, .5, .015, .004, 0xe8efe8);
    else if (d.k === 'cliff') b.quad([[d.x0, -1.5, d.z], [d.x1, -1.5, d.z], [d.x1, 0, d.z], [d.x0, 0, d.z]], 0x9a9484);
    else if (d.k === 'water') b.box(d.x, d.y, d.z, 1.3, .01, 1.3, 0x58b8e6);
    else if (d.k === 'hoop') alpha.push(d); }
  const hg = new T.TorusGeometry(.3, .03, 4, 12), hm = new T.MeshBasicMaterial({ color: 0xff6a2a });
  for (const d of alpha) { const m = new T.Mesh(hg, hm); m.position.set(d.x, d.y, d.z); m.rotation.x = Math.PI / 2; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); }
  // Suelos
  const F = {}; const fq = (mat, v, sc) => { const f = F[mat] ||= { p: [], u: [], i: [] }, n = f.p.length / 3; for (const q of v) { f.p.push(...q); f.u.push(q[0] / sc, q[2] / sc); } f.i.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const rect = (x0, z0, x1, z1, y, mat) => fq(mat, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], TEX[mat][0]);
  for (const f of M.floors) {
    if (f.ring) { const [a, b] = f.ring; for (let k = 0; k < 12; k++) { const t0 = (-90 + k * 7.5) * D, t1 = t0 + 7.5 * D, P = (r, t) => [X(725 + r * Math.cos(t)), 0, Z(460 + r * Math.sin(t))]; fq(f.mat, [P(a, t0), P(a, t1), P(b, t1), P(b, t0)], TEX[f.mat][0]); } continue; }
    rect(f.x0, f.z0, f.x1, f.z1, f.y, f.mat);
    if (f.skirt) at(f.x0, f.z0).box((f.x0 + f.x1) / 2, f.y - .3, (f.z0 + f.z1) / 2, (f.x1 - f.x0) / 2, .295, (f.z1 - f.z0) / 2, 0xa39d8d);
  }
  const O = 90; rect(-O, -O, X(313), O, -.03, 'grass'); rect(X(1130), -O, O, O, -.03, 'grass'); rect(X(313), -O, X(1130), Z(190), -.03, 'grass'); rect(X(313), Z(930), X(1130), O, -.03, 'grass'); rect(X(725), Z(190), X(1130), Z(460), -.03, 'grass'); rect(X(313), Z(190), X(748), Z(705), -.03, 'stone');
  for (const k in F) { const f = F[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(f.u, 2)); g.setIndex(f.i); g.computeBoundingSphere();
    const t = new T.CanvasTexture(canvas(256, 256, TEX[k][1])); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = 'srgb'; const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, side: T.DoubleSide })); m.matrixAutoUpdate = false; scene.add(m); }
  // Líneas de las pistas
  const L = new Builder(), ln = (x0, z0, x1, z1, y) => L.quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], 0xffffff);
  const court = (x0, y0, x1, y1, y, w = .06) => { const a = X(x0), b = X(x1), c = Z(y0), d = Z(y1), mx = (a + b) / 2, mz = (c + d) / 2; for (const x of [a, b]) ln(x - w, c, x + w, d, y); for (const z of [c, mz, d]) ln(a, z - w, b, z + w, y);
    for (const [z, s] of [[c, 1], [d, -1]]) { const e = z + s * 5.4; ln(mx - 2.4, Math.min(z, e), mx - 2.4 + 2 * w, Math.max(z, e), y); ln(mx + 2.4 - 2 * w, Math.min(z, e), mx + 2.4, Math.max(z, e), y); ln(mx - 2.4, e - w, mx + 2.4, e + w, y); }
    for (let i = 0; i < 24; i++) { const t = i / 24 * 6.2832, u = t + .27, p = (r, q) => [mx + r * Math.cos(q), y, mz + r * Math.sin(q)]; L.quad([p(1.8 - w, u), p(1.8 + w, u), p(1.8 + w, t), p(1.8 - w, t)], 0xffffff); } };
  court(558, 714, 714, 921, .02); court(769, 750, 901, 921, M.LOW + .02); court(800, 490, 932, 627, .02);
  scene.add(new T.Mesh(L.geo(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
  for (const k in chunks) { const m = new T.Mesh(chunks[k].geo(), VC); m.matrixAutoUpdate = false; scene.add(m); }
  for (const s of M.signs) { const t = new T.CanvasTexture(canvas(512, 80, (g, w, h) => { g.fillStyle = '#1f3b4d'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 54px "Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.txt, w / 2, h / 2 + 3); })); t.colorSpace = 'srgb';
    const m = new T.Mesh(new T.PlaneGeometry(2.9, .45), new T.MeshBasicMaterial({ map: t })); m.position.set(s.x, s.y, s.z); m.rotation.y = s.rot; scene.add(m); }
}
// Zonas cerradas: suelo rojo y cortina en el borde
export function zoneMeshes(closed, soon) {
  const C = 1, N = 116, G = -58, key = (i, j) => M.regionAt(G + (i + .5) * C, G + (j + .5) * C), p = [[], []], inside = (i, j) => { const x = M.PX(G + (i + .5) * C), y = M.PY(G + (j + .5) * C); return x > 313 && x < 1130 && y > 160 && y < 930 && (x < 725 ? y > 190 : y > 460 || Math.hypot(x - 725, y - 460) < 300); };
  const map = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = inside(i, j) ? key(i, j) : ''; map.push(closed.has(k) ? 1 : soon.has(k) ? 2 : k ? 0 : 3); }
  const q = (a, ...v) => a.push(...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]);
  for (let j = 0; j < N; j++) { let run = -1, rk = 0; for (let i = 0; i <= N; i++) { const s = i < N ? map[j * N + i] : 0, x = G + i * C, z = G + j * C, y = M.groundAt(x + .5, z + .5), k = s === 1 || s === 2 ? s : 0;
      if (k) { const g = p[k - 1]; q(g, [x, y + .05, z + C], [x + C, y + .05, z + C], [x + C, y + .05, z], [x, y + .05, z]); }
      if (k === 1) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = map[(j + b) * N + i + a]; if (o === 0 || o === 2) { const g = p[0]; if (a) { const e = x + (a > 0 ? C : 0); q(g, [e, -1.5, z], [e, -1.5, z + C], [e, 3.3, z + C], [e, 3.3, z]); } else { const e = z + (b > 0 ? C : 0); q(g, [x, -1.5, e], [x + C, -1.5, e], [x + C, 3.3, e], [x, 3.3, e]); } } } } }
  return p.map((a, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: i ? 0xffb020 : 0xe02020, transparent: true, opacity: i ? .2 : .32, side: T.DoubleSide, depthWrite: false })); m.frustumCulled = false; return m; });
}
/* ---------- Armas, objetos y personajes ---------- */
const GUN = {
  mano: b => b, tizas: b => b.box(0, 0, 0, .05, .06, .2, 0x3d7a5a).box(0, .02, -.3, .025, .025, .12, 0xffffff).box(0, -.12, .1, .03, .08, .04, 0x2c5a42).box(0, .1, .05, .03, .05, .07, 0xf4e9a0),
  grapa: b => b.box(0, .05, 0, .045, .035, .27, 0xc93a3a).box(0, -.04, 0, .04, .02, .27, 0x3a4149).box(0, -.12, .15, .03, .08, .04, 0x3a4149), globo: b => b.box(0, .02, -.05, .12, .13, .12, 0x37a9f0).box(0, .17, -.05, .03, .03, .03, 0x1f7fc0),
  balon: b => b.box(0, 0, -.05, .15, .15, .15, 0xf08a2c).box(0, 0, -.05, .153, .012, .153, 0x5a2f10).box(0, 0, -.05, .012, .153, .153, 0x5a2f10), extin: b => b.box(0, -.05, 0, .08, .19, .08, 0xd62828).box(0, .17, 0, .04, .04, .04, 0x222222).box(0, .17, -.15, .025, .025, .12, 0x222222),
  tira: b => b.box(0, -.1, 0, .02, .13, .02, 0x7b5a3a).box(-.08, .1, 0, .015, .09, .015, 0x7b5a3a).box(.08, .1, 0, .015, .09, .015, 0x7b5a3a).box(0, .02, 0, .09, .015, .015, 0x7b5a3a).box(0, .15, .1, .02, .015, .1, 0xd8b070),
  bocata: b => b.box(0, .04, 0, .2, .04, .08, 0xd9a458).box(0, 0, 0, .19, .02, .09, 0xe05b4b).box(0, -.04, 0, .2, .03, .08, 0xc9924a), refresco: b => b.box(0, 0, 0, .06, .13, .06, 0x28b463).box(0, .135, 0, .045, .01, .045, 0xdfe6ea),
  mochila: b => b.box(0, 0, 0, .18, .2, .1, 0x4a62c8).box(0, -.05, .12, .12, .1, .03, 0x3a4ea6)
};
const gg = {}; export const itemGeo = k => gg[k] ||= GUN[k](new Builder()).geo();
export const COL = [0xe8483f, 0x3f8fe8, 0x4fc25a, 0xf2c230, 0xa95be0, 0xf0862e, 0x35c9c0, 0xf07ab8];
export function makeGuy(color) {
  const c = COL[color % 8], g = new T.Group(), mk = (b, y = 0, x = 0) => { const m = new T.Mesh(b.geo(), VC); m.position.set(x, y, 0); g.add(m); return m; }, sk = [0xf0c49c, 0xc98f62, 0x8a5a3c][color % 3], hair = [0x3a2a1c, 0x1d1a19, 0x9a6a30, 0x5a3820][color % 4];
  g.body = mk(new Builder().box(0, 1.05, 0, .26, .32, .15, c).box(0, 1.08, .24, .2, .24, .1, 0x33424d).box(0, .74, 0, .25, .05, .15, 0x2b3a55)); g.head = mk(new Builder().box(0, .15, 0, .17, .17, .17, sk).box(0, .3, .02, .18, .06, .18, hair).box(0, .2, .15, .18, .12, .05, hair).box(-.07, .16, -.172, .025, .03, .005, 0x1b1b1b).box(.07, .16, -.172, .025, .03, .005, 0x1b1b1b), 1.37);
  const leg = () => new Builder().box(0, -.32, 0, .1, .32, .11, 0x2b3a55).box(0, -.64, -.04, .1, .06, .16, 0xf2f2f2); g.l1 = mk(leg(), .7, -.13); g.l2 = mk(leg(), .7, .13);
  g.a1 = mk(new Builder().box(0, -.12, 0, .07, .14, .07, c).box(0, -.36, 0, .06, .12, .06, sk), 1.3, -.33); g.a2 = new T.Group(); g.a2.position.set(.33, 1.3, 0); g.a2.add(new T.Mesh(new Builder().box(0, -.12, 0, .07, .14, .07, c).box(0, -.36, 0, .06, .12, .06, sk).geo(), VC)); g.gun = new T.Mesh(itemGeo('tizas'), VC); g.gun.position.set(0, -.5, -.05); g.gun.rotation.x = -Math.PI / 2; g.a2.add(g.gun); g.add(g.a2); g.ph = 0; return g;
}
export function nameTag(txt, color) { const t = new T.CanvasTexture(canvas(256, 48, (g, w, h) => { g.font = 'bold 30px "Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#000b'; g.strokeText(txt, w / 2, 34); g.fillStyle = '#' + COL[color % 8].toString(16).padStart(6, '0'); g.fillText(txt, w / 2, 34); })); t.colorSpace = 'srgb'; const s = new T.Sprite(new T.SpriteMaterial({ map: t })); s.scale.set(1.7, .32, 1); s.position.y = 2.05; return s; }
