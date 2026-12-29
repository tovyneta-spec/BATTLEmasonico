// Construye la escena: todo el edificio va en unas pocas mallas para que dibujarlo cueste poco
import * as T from './vendor/three.js'; import * as M from './shared/map.js';
const tc = new T.Color(); const lin = h => { tc.setHex(h); return [tc.r, tc.g, tc.b]; };
export class Builder {
  constructor() { this.p = []; this.c = []; this.i = []; }
  // Pared con cada cara a su manera. Tipos: 0 exterior (hormigón), 1 sala (blanco y viga de hormigón), 2 pasillo (madera con banco y luz)
  wall(s, front, back, door) {
    const cuts = { 0: [], 1: [2.75], 2: [.45, 2.05, 2.15] }, tone = (k, y) => door ? (k ? s.band || s.col : 0xe3b92a) : !k ? 0xb0a898 : k === 1 ? (y > 2.75 ? 0xb0a898 : 0xe9e5dc) : y < .45 ? 0x8f5526 : y < 2.05 ? 0xcf8a43 : y < 2.15 ? 0xffe9b0 : 0xeeebe3;
    const w = (a, y, d) => [s.x + a * s.hx * s.c - d * s.hz * s.s, y, s.z + a * s.hx * s.s + d * s.hz * s.c];
    for (const d of [1, -1]) { const k = d > 0 ? front : back, ys = [s.y0, ...cuts[k].filter(y => y > s.y0 + .01 && y < s.y1 - .01), s.y1], L = .8 + .12 * Math.abs(s.s) + (d > 0 ? .06 : 0);
      for (let i = 0; i < ys.length - 1; i++) { const lo = ys[i], hi = ys[i + 1], e = lo < .1 ? .82 : 1; this.quad(d > 0 ? [w(-1, lo, 1), w(1, lo, 1), w(1, hi, 1), w(-1, hi, 1)] : [w(1, lo, -1), w(-1, lo, -1), w(-1, hi, -1), w(1, hi, -1)], tone(k, (lo + hi) / 2), [L * e, L * e, L, L]); }
      if (k === 2 && s.y0 < .1 && !door) for (let a = -s.hx + .45; a < s.hx - .3; a += .9) { const o = d * (s.hz + .012); this.box(s.x + a * s.c - o * s.s, Math.min(s.y1, 2.05) / 2, s.z + a * s.s + o * s.c, .025, Math.min(s.y1, 2.05) / 2, .012, 0x9a5f2a, s.c, s.s); }
      if (!k && s.y0 <= 0 && s.y1 >= 3.3 && s.hx > 1.5) { const n = Math.floor(s.hx * 2 / 2.7); for (let i = 0; i < n; i++) { const a = (i + .5 - n / 2) * 2.7, o = d * (s.hz + .02), q = (y, hy, c, hx, e = 0) => this.box(s.x + a * s.c - (o + d * e) * s.s, y, s.z + a * s.s + (o + d * e) * s.c, hx, hy, .02, c, s.c, s.s); q(1.75, .78, 0xf0efeb, 1); q(1.75, .72, i % 3 ? 0xdcdbd5 : 0x4a5c69, .93, .03); } } }
    const e = (...v) => this.quad(v, door ? 0xe3b92a : 0xc4bcab, [.72, .72, .78, .78]);
    e(w(1, s.y0, 1), w(1, s.y0, -1), w(1, s.y1, -1), w(1, s.y1, 1)); e(w(-1, s.y0, -1), w(-1, s.y0, 1), w(-1, s.y1, 1), w(-1, s.y1, -1)); e(w(-1, s.y1, 1), w(1, s.y1, 1), w(1, s.y1, -1), w(-1, s.y1, -1)); e(w(-1, s.y0, -1), w(1, s.y0, -1), w(1, s.y0, 1), w(-1, s.y0, 1));
  }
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
const teja = (g, w, h, k) => { for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { const q = k * (.86 + Math.random() * .28), x = i * w / 10, y = j * h / 6; g.fillStyle = `rgb(${182 * q},${108 * q},${76 * q})`; g.fillRect(x, y, w / 10 + 1, h / 6 + 1); g.fillStyle = 'rgba(50,20,10,.42)'; g.fillRect(x, y, w / 34, h / 6 + 1); g.fillStyle = 'rgba(40,15,8,.25)'; g.fillRect(x, y, w / 10, 3); } };
const TEX = {
  tile: [5, (g, w, h) => { g.fillStyle = '#bdbbb4'; g.fillRect(0, 0, w, h); noise(g, w, h, .06, 1500); g.strokeStyle = 'rgba(90,90,85,.25)'; g.strokeRect(0, 0, w, h); }],
  bark: [3, (g, w, h) => { g.fillStyle = '#80584b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = ['#94695a', '#6a453a', '#a27a68', '#5b6b35'][Math.random() < .06 ? 3 : i % 3]; g.fillRect(Math.random() * w, Math.random() * h, 4, 3); } }],
  gym: [4, (g, w, h) => { g.fillStyle = '#48a7d6'; g.fillRect(0, 0, w, h); noise(g, w, h, .05, 900); }],
  courtB: [8, (g, w, h) => { g.fillStyle = '#8fabc2'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f76b3'; g.fillRect(w * .15, h * .15, w * .7, h * .7); noise(g, w, h, .08, 1200); }],
  check: [2.4, (g, w, h) => { g.fillStyle = '#e3d8c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c98f5a'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); noise(g, w, h, .1, 700); }],
  stone: [3, (g, w, h) => { g.fillStyle = '#85837d'; g.fillRect(0, 0, w, h); noise(g, w, h, .2, 1300); g.strokeStyle = '#5f5d58'; g.lineWidth = 2; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.strokeRect(j * w / 2 + (i % 2) * 30, i * h / 3, w / 2, h / 3); }],
  grass: [5, (g, w, h) => { g.fillStyle = '#6fa04a'; g.fillRect(0, 0, w, h); noise(g, w, h, .22, 2600); }],
  sand: [6, (g, w, h) => { g.fillStyle = '#d3c19c'; g.fillRect(0, 0, w, h); noise(g, w, h, .16, 2600); }],
  slab: [2.4, (g, w, h) => { g.fillStyle = '#d9d5cb'; g.fillRect(0, 0, w, h); noise(g, w, h, .1, 900); g.strokeStyle = '#bdb8ac'; g.lineWidth = 2; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2); }],
  asph: [6, (g, w, h) => { g.fillStyle = '#c9c7c1'; g.fillRect(0, 0, w, h); noise(g, w, h, .14, 1800); }],
  rail: [1, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#dcc02f'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 40, w, 40); for (let i = 0; i < 8; i++) g.fillRect(i * w / 8, 0, 7, h); }],
  teja: [2, (g, w, h) => teja(g, w, h, 1)], tejaS: [2, (g, w, h) => teja(g, w, h, .82)],
  court: [4, (g, w, h) => { g.fillStyle = '#4dbba9'; g.fillRect(0, 0, w, h); noise(g, w, h, .12, 1800); }],
  step: [2, (g, w, h) => { g.fillStyle = '#bdb8ac'; g.fillRect(0, 0, w, h); noise(g, w, h, .15, 800); g.strokeStyle = '#97917f'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }],
  wood: [3, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(30,48%,${56 + (i * 5 % 9)}%)`; g.fillRect(0, i * h / 8, w, h / 8); g.fillStyle = '#7d5227'; g.fillRect(0, i * h / 8, w, 1); g.fillRect((i * 53) % w, i * h / 8, 1, h / 8); } noise(g, w, h, .07, 500); }]
};
const covers = M.solids.filter(s => s.roof && !s.gal), inside = (x, z) => covers.some(s => { const a = x - s.x, b = z - s.z; return Math.abs(a * s.c + b * s.s) < s.hx - s.m - .05 && Math.abs(-a * s.s + b * s.c) < s.hz - s.m - .05; });
const side = (x, z) => { if (!inside(x, z)) return 0; const p = M.PX(x), q = M.PY(z); if (p > 748 && p < 985 && q > 482 && q < 635) return 1; const h = Math.hypot(p - 725, q - 460); if (p > 725 && q < 460 && h > 222) return 1; return M.rooms.some(r => r.type !== 'radial' && p > r.x0 && p < r.x1 && q > r.y0 && q < r.y1) ? 1 : 2; };
export function buildWorld(scene) {
  const chunks = {}, at = (x, z) => chunks[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)] ||= new Builder();
  for (const s of M.solids) { if (s.hide) continue;
    const b = at(s.x, s.z), add = (lo, hi, col, g = 0, ao = 1) => b.box(s.x, (lo + hi) / 2, s.z, s.hx + g, (hi - lo) / 2, s.hz + g, col, s.c, s.s, ao);
    if (s.wall) b.wall(s, side(s.x - s.s * .7, s.z + s.c * .7), side(s.x + s.s * .7, s.z - s.c * .7), s.y0 > 2.6);
    else if (s.desk) { if (s.hx === .6) { const f = (y, o, hy, hz) => b.box(s.x - o * s.s, y, s.z + o * s.c, .2, hy, hz, 0xc8642a, s.c, s.s); f(.45, .62, .02, .2); f(.72, .82, .14, .02); b.box(s.x - .62 * s.s, .22, s.z + .62 * s.c, .16, .22, .015, 0x55606b, s.c, s.s); } b.box(s.x, s.y1 - .04, s.z, s.hx, .04, s.hz, s.col, s.c, s.s); for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { const a = i * (s.hx - .06), d = j * (s.hz - .06); b.box(s.x + a * s.c - d * s.s, .34, s.z + a * s.s + d * s.c, .03, .34, .03, 0x55606b, s.c, s.s); } }
    else if (s.vend) { add(s.y0, s.y1, s.col, 0, .8); b.box(s.x - s.hx - .01, 1.25, s.z - .1, .01, .5, .42, 0x9fe3ff); }
    else add(s.y0, s.y1, s.col, 0, s.roof ? 1 : .72);
  }
  const X = M.X, Z = M.Z, D = Math.PI / 180;
  // Vigas de hormigón marcando el ritmo de los aleros
  for (let y = 200; y < 930; y += 19) { at(-50, y - 560).box(X(313) - .75, M.H - .13, Z(y), .75, .13, .09, 0xa8a294); if (y > 460) at(50, y - 560).box(X(1130) + .75, M.H - .13, Z(y), .75, .13, .09, 0xa8a294); if (y > 485 && y < 700) at(-10, y - 560).box(X(548), M.H - .13, Z(y), 1.8, .13, .09, 0xa8a294); }
  for (let a = -88; a < 0; a += 3.75) { const c = Math.cos(a * D), s = Math.sin(a * D); for (const [r, l] of [[204, 2.2], [306, .8]]) at(50, -50).box(X(725 + r * c), M.H - .13, Z(460 + r * s), l, .13, .09, 0xa8a294, c, s); }
  const pabRail = []; { const b = at(5, -1), C = 0x8a8375, x0 = X(748), x1 = X(985), z0 = Z(482), z1 = Z(635), mz = (z0 + z1) / 2, n = 7, w = (x1 - x0) / n; b.box((x0 + x1) / 2, 5.7, mz, (x1 - x0) / 2, .3, .16, C); // nervios en rombo
    for (let i = 0; i < n; i++) for (const [a, e] of [[i, i + .5], [i + 1, i + .5]]) for (const q of [z0, z1]) { const ax = x0 + a * w, bx = x0 + e * w, L = Math.hypot(bx - ax, mz - q); b.box((ax + bx) / 2, 5.8, (q + mz) / 2, L / 2, .2, .1, C, (bx - ax) / L, (mz - q) / L); }
    for (const [z, s] of [[z0, 1], [z1, -1]]) { b.box((x0 + x1) / 2, 3.35, z + s * .75, (x1 - x0) / 2 - .15, .1, .62, 0xa39c8d); pabRail.push([x0 + .15, z + s * 1.34, x1 - .15, z + s * 1.34, 3.5]); b.box((x0 + x1) / 2, 3.35, z + s * 1.4, (x1 - x0) / 2 - .15, .11, .03, 0xe3b92a); for (let k = 0; k <= n; k++) b.box(x0 + .3 + k * (w - .09), 3, z + s * .35, .16, 3, .22, C); } }
  for (const s of M.solids) if (s.hx === .2 && s.hz === .2 && s.y1 === M.H) at(s.x, s.z).box(s.x, 3.05, s.z, .42, .35, .3, 0xb0a898, s.c, s.s).box(s.x, 2.55, s.z, .3, .2, .25, 0xa9a294, s.c, s.s);
  { const b = at(5, -1), x0 = X(748), x1 = X(985); for (const [z, s] of [[Z(482), 1], [Z(635), -1]]) { for (const d of [s, -s]) b.box((x0 + x1) / 2, 5.05, z + d * .15, (x1 - x0) / 2 - .4, .45, .02, 0x34434e);
      for (const x of [775, 845, 885, 955]) { for (let i = 0; i < 9; i++) b.box(X(x), .35 + i * .26, z + s * .24, 1.1, .02, .025, 0xc58f52); for (const e of [-1.1, 0, 1.1]) b.box(X(x) + e, 1.35, z + s * .2, .035, 1.2, .05, 0xb27c42); [0xc93038, 0x27418c, 0xc93038, 0x1d1f24].forEach((c, i) => b.box(X(x) - 1.05 + i * .7, 2.8, z + s * .17, .28, .36, .015, c)); } } }
  const cypress = (b, x, z, h) => { b.box(x, h * .45, z, .55, h * .4, .55, 0x35522c, .9, .43, .7).box(x, h * .9, z, .3, h * .1, .3, 0x3d5c32, .6, .8, .8); };
  const YE = 0xe3c33a, CO = 0xa39c8d, rail = (b, x0, z0, x1, z1, y) => { railQ(x0, z0, x1, z0, y); railQ(x1, z0, x1, z1, y); railQ(x1, z1, x0, z1, y); railQ(x0, z1, x0, z0, y); }, railQ = (ax, az, bx, bz, y) => { const L = Math.hypot(bx - ax, bz - az) / 1.2; fq('rail', [[ax, y - .1, az], [bx, y - .1, bz], [bx, y + 1.05, bz], [ax, y + 1.05, az]], 1, [[0, 0], [L, 0], [L, 1], [0, 1]]); };
  // Tejado de teja a cuatro aguas
  const hip = (x0, z0, x1, z1, y, h) => { { const b = at((x0 + x1) / 2, (z0 + z1) / 2), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; b.box(cx, y - .06, z0, (x1 - x0) / 2, .07, .05, YE).box(cx, y - .06, z1, (x1 - x0) / 2, .07, .05, YE).box(x0, y - .06, cz, .05, .07, (z1 - z0) / 2, YE).box(x1, y - .06, cz, .05, .07, (z1 - z0) / 2, YE); } const w = x1 - x0, d = z1 - z0, i = Math.min(w, d) / 2, a = w > d ? [x0 + i, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z0 + i], b = w > d ? [x1 - i, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z1 - i], A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], E = [x0, y, z1]; const S = Math.hypot(i, h) / 2, f = (m, p, q, r, s) => { const ax = p[0] !== q[0] ? 0 : 2, u = v => v[ax] / 2; fq(m, [p, q, r, s], 1, [[u(p), 0], [u(q), 0], [u(r), S], [u(s), S]]); };
    if (w > d) { f('teja', E, C, b, a); f('tejaS', B, A, a, b); f('teja', C, B, b, b); f('tejaS', A, E, a, a); } else { f('teja', C, B, a, b); f('tejaS', A, E, b, a); f('teja', E, C, b, b); f('tejaS', B, A, a, a); } fq('tejaS', [A, B, C, E], 2); };
  const upperFloors = () => { const F0 = M.H + .3;
    for (const [x0, y0, x1, y1, n, k] of M.upper) { const a = X(x0) - .9, b = X(x1) + .9, c = Z(y0) - .9, d = Z(y1) + .9, bl = at((a + b) / 2, (c + d) / 2);
      for (let i = 0; i < n; i++) { const y = F0 + i * M.FH; if (i) bl.box((a + b) / 2, y - .12, (c + d) / 2, (b - a) / 2, .14, (d - c) / 2, CO); rail(bl, a, c, b, d, y); const ix = X(x0) + M.IN - .62, iX = X(x1) - M.IN + .62, iz = Z(y0) + M.IN - .62, iZ = Z(y1) - M.IN + .62;
        for (let x = ix + 1.6; x < iX - 1; x += 3) for (const z of [iz, iZ]) bl.box(x, y + 1.4, z, 1.05, .65, .03, Math.round(x) % 3 ? 0x3f5160 : 0xe4e3dd); for (let z = iz + 1.6; z < iZ - 1; z += 3) for (const x of [ix, iX]) bl.box(x, y + 1.4, z, .03, .65, 1.05, Math.round(z) % 3 ? 0x3f5160 : 0xe4e3dd); for (let z = c + 1.5; z < d - 1; z += 3) for (const x of [a + .75, b - .75]) bl.box(x, y + M.FH - .4, z, .8, .2, .13, CO); for (let x = a + 1.5; x < b - 1; x += 3) for (const z of [c + .75, d - .75]) bl.box(x, y + M.FH - .4, z, .13, .2, .8, CO); }
      const y = F0 + n * M.FH, s = (d - c) / k; for (let i = 0; i < k; i++) hip(a - .5, c + i * s - (i ? 0 : .5), b + .5, c + (i + 1) * s + (i === k - 1 ? .5 : 0), y + (i % 2) * .35, Math.min(b - a, s) * .19); }
    // Pabellón, comedor con lucernario y chimenea, y galerías del jardín
    hip(X(748) - 1, Z(482) - 1, X(985) + 1, Z(635) + 1, 6.3, 3.4); hip(X(603) - 1.2, Z(275) - 1.2, X(725) + 1.2, Z(450) + 1.2, F0 + .02, 1.1);
    const cb = at(-5, -30), x0 = X(620), x1 = X(708), z0 = Z(298), z1 = Z(428); cb.box((x0 + x1) / 2, F0 + 1, (z0 + z1) / 2, (x1 - x0) / 2 - .8, 1.1, (z1 - z0) / 2 - .8, 0x5c6f7c); for (let z = z0; z <= z1; z += (z1 - z0) / 6) cb.box((x0 + x1) / 2, F0 + 1, z, (x1 - x0) / 2 + .5, .95, .1, CO); hip(x0 - .4, z0 - .4, x1 + .4, z1 + .4, F0 + 2, 2.3); cb.box((x0 + x1) / 2 + .6, F0 + 4.2, Z(345), .5, 1.1, .9, CO);
    hip(X(535), Z(562), X(562) + 1, Z(705) + 1, F0, .7); hip(X(562), Z(678) - 1, X(748), Z(705) + 1, F0, .7);
    // Ala radial: planta alta y tejado en abanico
    const q = (r, t, y) => [X(725 + r * Math.cos(t)), y, Z(460 + r * Math.sin(t))]; for (let k = 0; k < 6; k++) { const t0 = (-90 + k * 15) * D, t1 = t0 + 15 * D, b = at(20, -30), y = F0 + M.FH, tm = (t0 + t1) / 2; for (const r of [214, 306]) { const u = q(r, t0, 0), v = q(r, t1, 0); railQ(u[0], u[2], v[0], v[2], F0); }
      for (const r of [233.2, 290.8]) for (const o of [-4, 4]) { const w = q(r, tm + o * D, 0); b.box(w[0], F0 + 1.4, w[2], .05, .65, 1.4, 0x3f5160, Math.cos(tm), Math.sin(tm)); }
      fq(k % 2 ? 'teja' : 'tejaS', [q(212, t1, y), q(212, t0, y), q(262, t0, y + 2.1), q(262, t1, y + 2.1)], 1, [[0, 0], [3.7, 0], [4, 3.4], [0, 3.4]]); fq(k % 2 ? 'tejaS' : 'teja', [q(312, t0, y), q(312, t1, y), q(262, t1, y + 2.1), q(262, t0, y + 2.1)], 1, [[0, 0], [5.3, 0], [4.4, 3.4], [0, 3.4]]); }
    for (const [t, m] of [[-90, 'teja'], [0, 'tejaS']]) { const y = F0 + M.FH, a = t * D; fq(m, [q(212, a, y), q(312, a, y), q(262, a, y + 2.1), q(262, a, y + 2.1)], 1, [[0, 0], [6, 0], [3, 2], [3, 2]]); }
    // Alrededores: gimnasio nuevo con lucernarios, pistas exteriores, plátanos y cipreses
    const g = at(-40, 60); g.box(X(405), 3.4, Z(1120), 15, 3.4, 17, 0xd6d6d2).box(X(405), 2.2, Z(1120) - 17.02, 13.5, 1.7, .05, 0x2c3338); for (let i = -3; i < 3; i++) g.box(X(405) + 2.4 + i * 4.8, 7.1, Z(1120), 1.8, .45, 14, 0xf0f1f0); railQ(X(1330), Z(300), X(1330), Z(930), .1); railQ(X(560), Z(1150), X(780), Z(1150), .1); for (const [x, y] of [[1170, 400], [1170, 560], [1170, 720], [600, 970], [740, 970]]) g.box(X(x), 1.6, Z(y), .12, 1.6, .12, 0x2d6fb5).box(X(x), 3.3, Z(y), .06, .5, .8, 0xf4f4f4); rect(X(560), Z(960), X(780), Z(1150), .0, 'courtB'); rect(X(1165), Z(300), X(1330), Z(930), .0, 'courtB');
    for (const [x, y, s] of [[1150, 330, 2], [1150, 450, 1.8], [1155, 600, 2], [1155, 760, 1.9], [1150, 880, 2], [275, 260, 1.7], [255, 400, 1.9], [280, 700, 1.7], [250, 830, 1.9], [420, 150, 1.6], [640, 140, 1.8], [980, 200, 1.9], [1080, 330, 1.8], [800, 990, 1.7], [900, 975, 1.8], [560, 960, 1.6]]) { const b = at(X(x), Z(y)); b.box(X(x), 1.4 * s, Z(y), .22, 1.4 * s, .22, 0x8b7c66); crown(b, X(x), Z(y), s, x % 4 < 2); }
    for (const [x, y, h] of [[290, 480, 11], [285, 510, 12], [292, 540, 10], [288, 200, 9], [1060, 390, 9], [700, 150, 10]]) cypress(at(X(x), Z(y)), X(x), Z(y), h); };
  const crown = (b, x, z, s, fall) => { for (const [ox, oy, oz, r, c] of [[0, 3.1, 0, 1.35, 0x568f3d], [.8, 2.7, .4, .95, 0x4b8236], [-.7, 2.8, -.5, 1, 0x63a047]]) b.box(x + ox * s, oy * s, z + oz * s, r * s, r * .75 * s, r * s, fall ? [0xb99a35, 0xa98a30, 0xc9ab45][oy * 10 % 3 | 0] : c, Math.cos(oy * 9), Math.sin(oy * 9), .75); };
  const alpha = [];
  for (const d of M.decor) { const b = at(d.x || 0, d.z || 0);
    if (d.k === 'tree') crown(b, d.x, d.z, d.s);
    else if (d.k === 'pc') { const c = Math.cos(d.rot), s = Math.sin(d.rot); b.box(d.x, 1, d.z, .28, .2, .03, 0x23303a, c, s).box(d.x, 1, d.z + .035, .25, .17, .005, 0x5fc6ff, c, s).box(d.x, .78, d.z, .05, .05, .05, 0x23303a, c, s); }
    else if (d.k === 'arb') { for (const [a, l] of [[.4, .5], [2.3, .42], [3.9, .55], [5.4, .38]]) for (let i = 0; i < 5; i++) b.box(d.x + Math.cos(a) * (.1 + l * i * .38) * d.s, (.25 + i * .5) * d.s, d.z + Math.sin(a) * (.1 + l * i * .38) * d.s, .15 - i * .01, .34 * d.s, .11 - i * .01, 0x7d4636, Math.cos(a), Math.sin(a)); for (const [ox, oy, oz, q, c] of [[0, 3.2, 0, 1.25, 0x2f5a2b], [1, 2.9, .6, .85, 0x3a6a31], [-1, 2.95, .4, .9, 0x356330], [.1, 2.85, -1.1, .85, 0x40733a]]) b.box(d.x + ox * d.s, oy * d.s, d.z + oz * d.s, q * d.s, q * .6 * d.s, q * d.s, c, Math.cos(oy * 7), Math.sin(oy * 7), .7); }
    else if (d.k === 'rug') { b.box(d.x, .012, d.z, 1.1, .012, 1.1, 0x9a3f7a, .92, .38); b.box(d.x, .014, d.z, 1.1, .012, 1.1, 0x9a3f7a, .38, .92); }
    else if (d.k === 'micro') b.box(d.x, .93, d.z, .12, .03, .16, 0x1d1f22).box(d.x, 1.1, d.z + .1, .04, .17, .04, 0xe9e6d3).box(d.x, 1.27, d.z, .05, .05, .13, 0xe9e6d3).box(d.x, 1.14, d.z - .04, .035, .08, .035, 0x1d1f22);
    else if (d.k === 'easel') b.box(d.x - .32, .85, d.z, .03, .85, .03, 0xb98450).box(d.x + .32, .85, d.z, .03, .85, .03, 0xb98450).box(d.x, 1.3, d.z + .06, .42, .52, .02, 0xeef2ea).box(d.x - .08, 1.35, d.z + .085, .2, .22, .004, 0x8fc0b0).box(d.x + .1, 1.2, d.z + .088, .14, .16, .004, 0xd9a08a).box(d.x, .75, d.z + .06, .42, .03, .06, 0xb98450);
    else if (d.k === 'periodic') { const E = 'H,,,,,,,,,,,,,,,,,He,Li,Be,,,,,,,,,,,B,C,N,O,F,Ne,Na,Mg,,,,,,,,,,,Al,Si,P,S,Cl,Ar,K,Ca,Sc,Ti,V,Cr,Mn,Fe,Co,Ni,Cu,Zn,Ga,Ge,As,Se,Br,Kr,Rb,Sr,Y,Zr,Nb,Mo,Tc,Ru,Rh,Pd,Ag,Cd,In,Sn,Sb,Te,I,Xe,Cs,Ba,La,Hf,Ta,W,Re,Os,Ir,Pt,Au,Hg,Tl,Pb,Bi,Po,At,Rn'.split(','); const t = new T.CanvasTexture(canvas(1024, 440, (g, w, h) => { g.fillStyle = '#dcb48a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2a1c'; g.font = 'bold 34px "Trebuchet MS"'; g.textAlign = 'center'; g.fillText('Tabla Periódica de los Elementos', w / 2, 62); E.forEach((e, i) => { if (!e) return; const x = 14 + i % 18 * 55.6, y = 84 + Math.floor(i / 18) * 57; g.fillStyle = ['#8cc4d6', '#a9d3c0', '#7fb0cf'][i % 3]; g.fillRect(x, y, 48, 49); g.fillStyle = '#1c2a33'; g.font = 'bold 22px "Trebuchet MS"'; g.fillText(e, x + 24, y + 33); }); })); t.colorSpace = 'srgb'; const m = new T.Mesh(new T.PlaneGeometry(4.6, 1.98), new T.MeshBasicMaterial({ map: t })); m.position.set(d.x, 1.5, d.z); m.rotation.y = Math.PI / 2; scene.add(m); }
    else if (d.k === 'board') b.box(d.x, 1.7, d.z, 1.5, .6, .03, 0x8a6a44).box(d.x, 1.7, d.z + .03, 1.42, .53, .015, 0x2d5a45).box(d.x, 1.72, d.z + .05, .8, .015, .004, 0xe8efe8).box(d.x - .3, 1.55, d.z + .05, .5, .015, .004, 0xe8efe8);
    else if (d.k === 'cliff') b.quad([[d.x0, M.LOW, d.z], [d.x1, M.LOW, d.z], [d.x1, 0, d.z], [d.x0, 0, d.z]], 0x9a9484);
    else if (d.k === 'cyp') cypress(b, d.x, d.z, d.h);
    else if (d.k === 'hoop') alpha.push(d); }
  const hg = new T.TorusGeometry(.3, .03, 4, 12), hm = new T.MeshBasicMaterial({ color: 0xff6a2a });
  for (const d of alpha) { const m = new T.Mesh(hg, hm); m.position.set(d.x, d.y, d.z); m.rotation.x = Math.PI / 2; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); }
  // Suelos
  const F = {}; const fq = (mat, v, sc, uv) => { const f = F[mat] ||= { p: [], u: [], i: [] }, n = f.p.length / 3; v.forEach((q, j) => { f.p.push(...q); uv ? f.u.push(...uv[j]) : f.u.push(q[0] / sc, q[2] / sc); }); f.i.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const rect = (x0, z0, x1, z1, y, mat) => fq(mat, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], TEX[mat][0]);
  for (const f of M.floors) {
    if (f.ring) { const [a, b] = f.ring; for (let k = 0; k < 12; k++) { const t0 = (-90 + k * 7.5) * D, t1 = t0 + 7.5 * D, P = (r, t) => [X(725 + r * Math.cos(t)), 0, Z(460 + r * Math.sin(t))]; fq(f.mat, [P(a, t0), P(a, t1), P(b, t1), P(b, t0)], TEX[f.mat][0]); } continue; }
    rect(f.x0, f.z0, f.x1, f.z1, f.y, f.mat);
    if (f.skirt) at(f.x0, f.z0).box((f.x0 + f.x1) / 2, f.y - .3, (f.z0 + f.z1) / 2, (f.x1 - f.x0) / 2, .295, (f.z1 - f.z0) / 2, 0xa39d8d);
  }
  const O = 110; rect(-O, -O, X(313), O, -.03, 'sand'); rect(X(1130), -O, O, O, -.03, 'sand'); rect(X(313), -O, X(1130), Z(190), -.03, 'sand'); rect(X(313), Z(930), X(1130), O, -.03, 'sand'); rect(X(725), Z(190), X(1130), Z(460), -.03, 'sand'); rect(X(313), Z(190), X(748), Z(705), -.03, 'slab');
  upperFloors(); for (const a of pabRail) railQ(...a);
  for (const k in F) { const f = F[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(f.u, 2)); g.setIndex(f.i); g.computeBoundingSphere();
    const t = new T.CanvasTexture(canvas(256, 256, TEX[k][1])); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = 'srgb'; const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, alphaTest: k === 'rail' ? .4 : 0 })); m.matrixAutoUpdate = false; scene.add(m); }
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
      if (k === 1) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = map[(j + b) * N + i + a]; if (o === 0 || o === 2) { const g = p[0]; if (a) { const e = x + (a > 0 ? C : 0); q(g, [e, M.LOW, z], [e, M.LOW, z + C], [e, 3.3, z + C], [e, 3.3, z]); } else { const e = z + (b > 0 ? C : 0); q(g, [x, M.LOW, e], [x + C, M.LOW, e], [x + C, 3.3, e], [x, 3.3, e]); } } } } }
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
