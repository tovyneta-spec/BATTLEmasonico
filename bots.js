// Navegación y cerebro de los bots
import { near, groundAt, regionAt, los, X, Z, REG, spawns, rooms, extraLoot } from './public/shared/map.js';
import { WEAP, EYE, STEP } from './public/shared/sim.js';
const C = 0.6, X0 = -56, Z0 = -54, NX = 228, NZ = 214, N = NX * NZ;
const ok = new Uint8Array(N), gh = new Float32Array(N), reg = new Array(N);
const cx = i => X0 + (i % NX + 0.5) * C, cz = i => Z0 + (Math.floor(i / NX) + 0.5) * C;
const cell = (x, z) => Math.max(0, Math.min(NZ - 1, Math.floor((z - Z0) / C))) * NX + Math.max(0, Math.min(NX - 1, Math.floor((x - X0) / C)));
export function free(x, z, r = 0.42) {
  const g = groundAt(x, z);
  for (const o of near(x, z)) {
    if (o.y1 <= g + STEP || o.y0 >= g + 1.7) continue;
    const a = x - o.x, b = z - o.z, u = Math.max(0, Math.abs(a * o.c + b * o.s) - o.hx), v = Math.max(0, Math.abs(-a * o.s + b * o.c) - o.hz);
    if (u * u + v * v < r * r) return false;
  }
  return true;
}
for (let i = 0; i < N; i++) { const x = cx(i), z = cz(i); ok[i] = free(x, z) ? 1 : 0; gh[i] = groundAt(x, z); reg[i] = regionAt(x, z); }
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function* nb(i) {
  const x = i % NX, z = (i / NX) | 0;
  for (const [a, b] of D8) {
    const u = x + a, v = z + b; if (u < 0 || v < 0 || u >= NX || v >= NZ) continue;
    const j = v * NX + u; if (!ok[j] || gh[j] > gh[i] + STEP) continue;
    if (a && b && (!ok[z * NX + u] || !ok[v * NX + x] || gh[z * NX + u] > gh[i] + STEP || gh[v * NX + x] > gh[i] + STEP)) continue;
    yield [j, a && b ? 1.414 : 1];
  }
}
// Zona alcanzable: solo se usan celdas conectadas con el jardín
const reach = new Uint8Array(N); let escaped = false;
{ const q = [cell(X(620), Z(585))]; reach[q[0]] = 1;
  while (q.length) { const i = q.pop(), x = i % NX, z = (i / NX) | 0; if (!x || !z || x === NX - 1 || z === NZ - 1) escaped = true; for (const [j] of nb(i)) if (!reach[j]) { reach[j] = 1; q.push(j); } } }
export const adj = {}; for (const k in REG) adj[k] = new Set();
const cells = {}; for (const k in REG) cells[k] = [];
for (let i = 0; i < N; i++) if (reach[i]) { cells[reg[i]].push(i); for (const [j] of nb(i)) if (reg[j] !== reg[i]) { adj[reg[i]].add(reg[j]); } }
for (let i = 0; i < N; i++) if (!reach[i]) ok[i] = 0;
export function snap(x, z) { // punto libre más cercano
  const i = cell(x, z); if (ok[i]) return [cx(i), cz(i)];
  let b = null, bd = 1e9; for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) { const j = i + dz * NX + dx; if (ok[j]) { const d = dx * dx + dz * dz; if (d < bd) { bd = d; b = j; } } }
  return b === null ? null : [cx(b), cz(b)];
}
export const randomIn = r => { const c = cells[r], i = c[(Math.random() * c.length) | 0]; return [cx(i), cz(i)]; };
// Buscador de caminos sin crear objetos: vecinos precalculados y montículo en arrays fijos
const NB = new Int32Array(N * 8).fill(-1); for (let i = 0; i < N; i++) if (ok[i]) { let k = i * 8; for (const [j, w] of nb(i)) if (ok[j]) NB[k++] = w > 1 ? j + N : j; }
const RK = Object.keys(REG), rg = Uint8Array.from(reg, r => RK.indexOf(r)), G = new Float32Array(N), from = new Int32Array(N), st = new Int32Array(N), HC = 1 << 18, hf = new Float32Array(HC), hi = new Int32Array(HC); let run = 0, hn = 0;
const push = (f, i) => { if (hn >= HC) return; let k = hn++; while (k) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hf[k] = hf[p]; hi[k] = hi[p]; k = p; } hf[k] = f; hi[k] = i; };
const pop = () => { const r = hi[0], f = hf[--hn], i = hi[hn]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hn) break; if (c + 1 < hn && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hf[k] = hf[c]; hi[k] = hi[c]; k = c; } hf[k] = f; hi[k] = i; return r; };
const pesos = bad => RK.map(r => bad && bad.has(r) ? 6 : 1), camino = i => { const r = []; for (let k = i; k !== -1; k = from[k]) r.push([cx(k), cz(k)]); return r.reverse(); };
export function path(x0, z0, x1, z1, bad) {
  const a0 = snap(x0, z0), b0 = snap(x1, z1); if (!a0 || !b0) return null;
  const a = cell(...a0), b = cell(...b0), bx = b % NX, bz = (b / NX) | 0, W = pesos(bad); run++; hn = 0;
  const h = i => { const u = Math.abs(i % NX - bx), v = Math.abs(((i / NX) | 0) - bz); return u > v ? u + .414 * v : v + .414 * u; };
  G[a] = 0; st[a] = run; from[a] = -1; push(h(a), a);
  while (hn) { const f = hf[0], i = pop(); if (i === b) return camino(b); if (f > G[i] + h(i) + .01) continue;
    for (let k = i * 8, e = k + 8; k < e && NB[k] >= 0; k++) { const d = NB[k] >= N, j = d ? NB[k] - N : NB[k], g = G[i] + (d ? 1.414 : 1) * W[rg[j]]; if (st[j] !== run || g < G[j] - 1e-4) { st[j] = run; G[j] = g; from[j] = i; push(g + h(j), j); } } }
  return null;
}
// Salida más corta hacia una zona que no esté cerrada ni a punto de cerrar, entrando unos 4 m en ella
export function salida(x, z, bad) {
  const a0 = snap(x, z); if (!a0) return null; const a = cell(...a0), B = RK.map(r => bad.has(r)); run++; hn = 0; G[a] = 0; st[a] = run; from[a] = -1; push(0, a); let fin = -1, tope = 1e9;
  while (hn) { const f = hf[0], i = pop(); if (f > tope) break; if (f > G[i] + .01) continue; if (!B[rg[i]]) { fin = i; if (tope > 1e8) tope = f + 7; }
    for (let k = i * 8, e = k + 8; k < e && NB[k] >= 0; k++) { const d = NB[k] >= N, j = d ? NB[k] - N : NB[k], g = G[i] + (d ? 1.414 : 1); if (st[j] !== run || g < G[j] - 1e-4) { st[j] = run; G[j] = g; from[j] = i; push(g, j); } } }
  return fin < 0 ? null : camino(fin);
}
export const nav = { check: () => ({ escaped, celdas: Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, v.length])), adj: Object.fromEntries(Object.entries(adj).map(([k, v]) => [k, [...v].join()])),
  salas: rooms.filter(r => { const s = snap(...r.c); return !s || Math.hypot(s[0] - r.c[0], s[1] - r.c[1]) > 3; }).length, spawnsMal: spawns.filter(s => !snap(...s)).length, lootMal: extraLoot.filter(s => !snap(...s)).length }) };

export const DIFF = { facil: { err: 0.11, react: 0.9, rate: 0.45 }, normal: { err: 0.06, react: 0.5, rate: 0.75 }, dificil: { err: 0.028, react: 0.25, rate: 1 } };
const RANGE = { mano: 0.5, tizas: 9, grapa: 13, globo: 9, balon: 9, extin: 3.5, tira: 22 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Decide la entrada de un bot. g = partida
export function think(b, g, dt) {
  const m = b.ai || (b.ai = { t: Math.random() * 0.2, path: null, k: 0, see: 0, str: 1, stuck: 0, lx: b.b.x, lz: b.b.z }), df = DIFF[g.diff] || DIFF.normal, me = b.b;
  const inp = b.inp; inp.j = 0; inp.fire = 0; if (b.down) { inp.mx = inp.mz = 0; m.path = null; m.tg = null; return; } m.t -= dt;
  const am = g.mate(b), caido = am && am.down, lejos = am ? Math.hypot(am.b.x - me.x, am.b.z - me.z) : 0;
  const now = regionAt(me.x, me.z), bad = g.bad();
  const best = b.w.reduce((a, w, i) => w && w.a > 0 ? (a < 0 ? i : a) : a, -1); if (best >= 0 && !(b.w[b.sel] && b.w[b.sel].a > 0)) b.sel = best;
  const wk = b.w[b.sel] && b.w[b.sel].a > 0 ? b.w[b.sel].k : 'mano';
  if (m.t <= 0) {
    m.t = 0.2; let tg = null, td = 34;
    for (const p of g.ps) { if (p.team === b.team || p.dead) continue; const d = Math.hypot(p.b.x - me.x, p.b.z - me.z) + (p.down ? 12 : 0); if (d >= td || g.noche && !p.luz && d > 20) continue; // de noche ven menos, salvo que lleves la linterna
      const a = Math.abs(wrap(Math.atan2(me.x - p.b.x, me.z - p.b.z) - inp.yaw)); if (a > 1.3 && d > 5 && b.hitBy !== p.id) continue;
      if (los(me.x, me.y + EYE, me.z, p.b.x, p.b.y + (p.down ? .5 : 1.2), p.b.z)) { tg = p; td = d; } }
    if (tg !== m.tg) { m.see = 0; m.tg = tg; } b.hitBy = 0;
    if (b.item && ((b.item === 'bocata' && b.hp < 55) || (b.item === 'mochila' && b.sh < 20) || (b.item === 'refresco' && (tg || bad.has(now))))) g.useItem(b);
    const danger = bad.has(now), arrived = !m.path || m.k >= m.path.length;
    if (danger && !(m.goal === 'run' && !arrived)) { // buscar la zona segura más cercana
      m.path = salida(me.x, me.z, bad); m.k = 0; m.goal = 'run';
    } else if (caido && !bad.has(regionAt(am.b.x, am.b.z))) { // levantar a la pareja
      if (m.goal !== 'mate' || arrived || (m.re = (m.re || 0) + 1) % 5 === 0) { m.goal = 'mate'; m.path = lejos > 1.2 ? path(me.x, me.z, am.b.x, am.b.z, bad) : null; m.k = 0; }
    } else if (am && !danger && lejos > 13 && wk !== 'mano' && (m.goal !== 'mate' || arrived)) { m.goal = 'mate'; m.path = path(me.x, me.z, am.b.x, am.b.z, bad); m.k = 0; // no separarse
    } else if (!danger && (arrived || (wk === 'mano' && m.goal !== 'loot'))) {
      const want = g.loot.filter(l => !bad.has(regionAt(l.x, l.z)) && (WEAP[l.k] ? !b.w[0] || !b.w[1] || b.w.some(w => w.k === l.k && w.a < WEAP[l.k].ammo * 2) : !b.item));
      want.sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z));
      const l = want[0]; let dest;
      if (l && (wk === 'mano' || Math.hypot(l.x - me.x, l.z - me.z) < 16)) { dest = [l.x, l.z]; m.goal = 'loot'; }
      else { m.goal = 'hunt'; const open = Object.keys(REG).filter(r => !bad.has(r)), o = g.ps.filter(p => p.team !== b.team && !p.dead && !bad.has(regionAt(p.b.x, p.b.z)));
        dest = o.length && Math.random() < 0.35 ? [o[(Math.random() * o.length) | 0].b].map(q => [q.x, q.z])[0] : open.length ? randomIn(open[(Math.random() * open.length) | 0]) : randomIn(g.last); }
      m.path = path(me.x, me.z, ...dest, bad); m.k = 0;
    }
    const mv = Math.hypot(me.x - m.lx, me.z - m.lz); m.lx = me.x; m.lz = me.z;
    if (mv < 0.12 && (inp.mx || inp.mz)) { if (++m.stuck > 3) { m.path = null; m.stuck = 0; m.str *= -1; inp.j = 1; } } else m.stuck = 0;
  }
  let wx = 0, wz = 0;
  if (m.path) { while (m.k < m.path.length && Math.hypot(m.path[m.k][0] - me.x, m.path[m.k][1] - me.z) < 0.5) m.k++;
    if (m.k < m.path.length) { wx = m.path[m.k][0] - me.x; wz = m.path[m.k][1] - me.z; } }
  const tg = m.tg && !m.tg.dead ? m.tg : null; let aimYaw = wx || wz ? Math.atan2(-wx, -wz) : inp.yaw, aimP = 0; inp.sp = 1;
  if (tg) {
    m.see += dt; const w = WEAP[wk], q = tg.b, d = Math.hypot(q.x - me.x, q.z - me.z), tf = w.v ? d / w.v : 0;
    const tx = q.x + q.vx * tf * 0.7, tz = q.z + q.vz * tf * 0.7, ty = q.y + (tg.down ? .35 : 1.05) + (w.g || 0) * tf * tf / 2;
    if (Math.random() < dt * 5) { m.ex = (Math.random() + Math.random() - 1) * df.err * 1.6; m.ey = (Math.random() - 0.5) * df.err; }
    aimYaw = Math.atan2(me.x - tx, me.z - tz) + (m.ex || 0); aimP = Math.atan2(ty - me.y - EYE, d) + (m.ey || 0);
    if (m.see > df.react && d < (w.melee ? 1.9 : wk === 'extin' ? 6 : 40) && Math.abs(wrap(aimYaw - inp.yaw)) < 0.25 && Math.random() < df.rate) inp.fire = 1;
    if (m.goal !== 'run' && !(caido && lejos < 12) && !(wk === 'mano' && m.goal === 'loot' && d > 4)) { // pelear: acercarse o esquivar de lado
      if (Math.random() < dt * 0.8) m.str *= -1; const ux = (q.x - me.x) / d, uz = (q.z - me.z) / d, f = d > RANGE[wk] * 1.25 ? 1 : d < RANGE[wk] * 0.6 ? -0.7 : 0;
      wx = ux * f - uz * m.str * 0.8; wz = uz * f + ux * m.str * 0.8; inp.sp = 0; if (Math.random() < dt * 0.25) inp.j = 1; m.path = null; }
  }
  const dy = wrap(aimYaw - inp.yaw); inp.yaw += Math.max(-7 * dt, Math.min(7 * dt, dy)); inp.pitch += (aimP - inp.pitch) * Math.min(1, dt * 10);
  inp.ay = inp.yaw; inp.ap = inp.pitch;
  const L = Math.hypot(wx, wz); if (L > 0.01) { wx /= L; wz /= L; const s = Math.sin(inp.yaw), c = Math.cos(inp.yaw); inp.mx = wx * c - wz * s; inp.mz = -wx * s - wz * c; } else inp.mx = inp.mz = 0;
}
