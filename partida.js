// Una sala: vestíbulo, partida, zona, botín, disparos y resultados. El servidor decide todo.
import { spawns, rooms as salas, extraLoot, groundAt, regionAt, los, REG } from './public/shared/map.js';
import { WEAP, GUNS, ITEMS, TICK, EYE, newBody, move, stepShot, dirOf, DT } from './public/shared/sim.js';
import { think, snap, adj, DIFF } from './bots.js';
export const FREEZE = 4;
const SANGRA = 20, LEVANTA = 3, CERCA = 1.9; // parejas: segundos tumbado, segundos para levantar y distancia
const PH = [[60, 3], [90, 3], [120, 2], [150, 2], [180, 2], [215, 1]], WARN = 20; // [segundo de cierre, zonas]
const BOTS = ['Tiza', 'Pupitre', 'Mochilo', 'Recreo', 'Chuleta', 'Compás', 'Bedel', 'Típex'];
const pick = a => a[Math.random() * a.length | 0], num = (v, a, b) => (v = +v, v !== v ? 0 : Math.max(a, Math.min(b, v)));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const conn = open => { const s = new Set(open), q = [open[0]]; s.delete(open[0]); while (q.length) { const k = q.pop(); for (const j of [...s]) if (adj[k].has(j) && adj[j].has(k) || (adj[k].has(j) && s.has(j))) { s.delete(j); q.push(j); } } return !s.size; };

export class Room {
  constructor(code) { this.code = code; this.state = 'lobby'; this.max = 8; this.bots = true; this.diff = 'normal'; this.mode = 'solo'; this.noche = false; this.members = []; this.ps = []; this.nid = 1; this.lan = []; }
  humans() { return this.members; }
  join(name, send, pref) {
    if (this.members.length >= 8) return null;
    const used = new Set(this.members.map(m => m.color)); let color = 0; while (used.has(color)) color++; if (Number.isInteger(pref) && pref >= 0 && pref < 8 && !used.has(pref)) color = pref;
    while (this.members.some(m => m.name === name)) name = name.slice(0, 12) + (Math.random() * 9 + 1 | 0);
    const m = { id: this.nid++, name, color, send, wins: 0, team: -1, clave: Math.random().toString(36).slice(2) }; this.members.push(m); this.fit();
    send({ t: 'hi', id: m.id, code: this.code, clave: m.clave }); this.lobby(); if (this.state === 'play') send(this.startMsg()); return m;
  }
  // Quien pierde la wifi un momento vuelve a su sitio: el personaje sigue ahí, quieto, hasta que regresa o se agota el tiempo
  ausente(m) { m.send = () => {}; const p = this.ps.find(p => p.id === m.id); if (p) { p.q = []; p.inp.fire = p.inp.mx = p.inp.mz = 0; } }
  vuelve(m, send) { m.send = send; const p = this.ps.find(p => p.id === m.id); if (p) { p.ack = 0; p.q = []; p.tell = null; } send({ t: 'hi', id: m.id, code: this.code, clave: m.clave }); this.lobby(); if (this.state === 'play') send(this.startMsg()); }
  leave(m) { this.members = this.members.filter(x => x !== m); const p = this.ps.find(p => p.id === m.id); if (p && !p.dead && this.state === 'play') this.kill(p, null, 'se ha ido'); if (p) p.send = null; this.lobby(); }
  // En parejas el máximo es par y cada jugador tiene un hueco válido; se intenta no dejar a nadie solo
  fit() {
    this.max = Math.max(this.max, this.members.length, 2); if (this.mode !== 'duo') return; this.max = Math.max(4, Math.min(8, this.max + this.max % 2)); const n = this.max / 2, c = Array(n).fill(0);
    for (const m of this.members) if (m.team >= 0 && m.team < n && c[m.team] < 2) c[m.team]++; else m.team = -1;
    for (const m of this.members) if (m.team < 0) { let k = c.indexOf(1); if (k < 0) k = c.indexOf(0); m.team = k; c[k]++; }
  }
  all(m) { for (const h of this.members) h.send(m); }
  lobby() { this.all({ t: 'lobby', code: this.code, state: this.state, max: this.max, bots: this.bots, diff: this.diff, mode: this.mode, noche: this.noche, lead: this.members[0]?.id, lan: this.lan, ps: this.members.map(m => ({ id: m.id, name: m.name, color: m.color, wins: m.wins, team: m.team })) }); }
  message(m, d) {
    const lead = this.members[0] === m;
    if (d.t === 'opt' && lead && this.state !== 'play') {
      if (d.max) this.max = Math.round(Math.max(Math.max(2, this.members.length), num(d.max, 2, 8))); if (typeof d.bots === 'boolean') this.bots = d.bots; if (Object.hasOwn(DIFF, d.diff)) this.diff = d.diff; if (typeof d.noche === 'boolean') this.noche = d.noche; if (d.mode === 'solo' || d.mode === 'duo') this.mode = d.mode; this.fit(); this.lobby();
    } else if (d.t === 'start' && lead && this.state !== 'play') { if (this.members.length < 2 && !this.bots) return m.send({ t: 'err', m: 'Hace falta otro jugador o activar los bots' }); if (this.mode === 'duo' && !this.bots && new Set(this.members.map(m => m.team)).size < 2) return m.send({ t: 'err', m: 'Hacen falta dos parejas o activar los bots' }); this.start(); }
    else if (d.t === 'back' && lead && this.state === 'end') { this.state = 'lobby'; this.ps = []; this.lobby(); }
    else if (d.t === 'color' && this.state !== 'play' && Number.isInteger(d.c) && d.c >= 0 && d.c < 8 && !this.members.some(x => x.color === d.c)) { m.color = d.c; this.lobby(); }
    else if (d.t === 'team' && this.mode === 'duo' && this.state !== 'play' && Number.isInteger(d.i) && d.i >= 0 && d.i < this.max / 2 && this.members.filter(x => x !== m && x.team === d.i).length < 2) { m.team = d.i; this.lobby(); }
    const p = this.ps.find(p => p.id === m.id); if (!p || p.dead || this.state !== 'play' || p.down && d.t !== 'i') return;
    if (d.t === 'i' && Array.isArray(d.q)) { if (Number.isFinite(d.r)) p.ve = d.r; for (const q of d.q.slice(0, 20)) if (Array.isArray(q)) p.q.push(q); if (p.q.length > 40) p.q.splice(0, p.q.length - 40); }
    else if (d.t === 'sel') { if (d.i === 0 || d.i === 1) p.sel = d.i; else if (d.i === 2) p.sel = 2; }
    else if (d.t === 'luz') p.luz = !!d.on && this.noche; else if (d.t === 'use') this.useItem(p); else if (d.t === 'e') this.grab(p, true); else if (d.t === 'drop') this.dropSel(p);
  }
  start() {
    this.state = 'play'; this.time = -FREEZE; this.n = 0; this.ps = []; this.loot = []; this.shots = []; this.sid = 1; this.lid = 1; this.closed = new Set(); this.soon = new Set(); this.ph = 0; this.ev = []; this.fit(); this.duo = this.mode === 'duo';
    const list = this.members.map(m => ({ id: m.id, name: m.name, color: m.color, send: m.send, bot: false, team: m.team }));
    if (this.bots) { const names = shuffle(BOTS), used = new Set(list.map(l => l.color)); for (let i = 0; list.length < this.max; i++) { let c = 0; while (used.has(c)) c++; used.add(c); list.push({ id: 1000 + i, name: '🤖 ' + names[i], color: c, bot: true, team: -1 }); } }
    if (this.duo) { const n = t => list.filter(l => l.team === t).length; for (const l of list) if (l.team < 0) { l.team = 0; while (n(l.team) > 2) l.team++; } } else list.forEach((l, i) => l.team = i); // sin parejas, cada uno es su equipo
    const pts = shuffle(spawns), sal = new Set();
    list.forEach(l => { const s = pts[l.team], [x, z] = sal.has(l.team) ? snap(s[0] + 1.4, s[1] + .6) || snap(...s) : snap(...s); sal.add(l.team); this.ps.push({ ...l, down: false, rev: 0, b: newBody(x, z), inp: { mx: 0, mz: 0, yaw: Math.atan2(x, z), pitch: 0, ay: 0, ap: 0, j: 0, sp: 0, fire: 0 }, hp: 100, sh: 0, w: [null, null], sel: 0, item: null, cd: 0, q: [], ack: 0, bud: 0, kills: 0, dmg: 0, hist: [], dead: false, place: 0 }); });
    // Botín: cada sala tiene algo, y el pabellón y el jardín son los más ricos
    const P = [...extraLoot]; for (const r of salas) for (const l of r.loot) P.push(l);
    let gi = 0; const guns = shuffle(GUNS);
    for (const p of shuffle(P)) { const s = snap(...p); if (!s) continue; const good = ['PAB', 'JAR'].includes(regionAt(...s)); if (Math.random() < (good ? 0.72 : 0.6)) { this.addLoot(guns[gi++ % 6], s[0], s[1]); if (Math.random() < 0.3) this.addLoot(pick(Object.keys(ITEMS)), s[0] + 0.5, s[1] + 0.4); } else this.addLoot(pick(Object.keys(ITEMS)), s[0], s[1]); }
    // Orden de cierre: siempre queda un conjunto de zonas conectado
    const keep = pick(['JAR', 'JAR', 'JAR', 'PAB', 'COM', 'PAT', 'PO']); let open = Object.keys(REG); this.order = []; this.last = keep;
    while (open.length > 1) { const c = shuffle(open).find(r => r !== keep && conn(open.filter(x => x !== r))) || open.find(r => r !== keep); this.order.push(c); open = open.filter(r => r !== c); } this.order.push(keep);
    this.lobby(); this.all(this.startMsg());
  }
  startMsg() { return { t: 'start', duo: this.duo, noche: this.noche, ps: this.ps.map(p => ({ id: p.id, name: p.name, color: p.color, dead: p.dead, team: p.team })), loot: this.loot, closed: [...this.closed], soon: [...this.soon], time: this.time, state: this.state }; }
  addLoot(k, x, z, a, y) { const l = { id: this.lid++, k, x: r2(x), y: r2(y ?? groundAt(x, z)), z: r2(z) }; if (WEAP[k]) l.a = a ?? WEAP[k].ammo; this.loot.push(l); this.ev.push(['l', l]); return l; }
  rmLoot(l) { this.loot = this.loot.filter(x => x !== l); this.ev.push(['r', l.id]); }
  bad() { return new Set([...this.closed, ...this.soon]); }
  dropSel(p) { const w = p.w[p.sel]; if (!w) return; p.w[p.sel] = null; if (w.a > 0) { const l = this.addLoot(w.k, p.b.x, p.b.z, w.a, p.b.y); l.no = [p.id, this.time + 2]; } }
  grab(p, press) {
    let best = null, bd = 1.7; for (const l of this.loot) { if (Math.abs(l.y - p.b.y) > 1.2) continue; const d = Math.hypot(l.x - p.b.x, l.z - p.b.z); if (l.no && l.no[0] === p.id && this.time < l.no[1] && !press) continue;
      if (ITEMS[l.k] && p.item && !press) continue; const h = WEAP[l.k] && p.w.find(w => w && w.k === l.k); if (h && h.a >= WEAP[l.k].ammo * 2) continue; if (d < bd) { bd = d; best = l; } }
    if (!best) return; const l = best;
    if (ITEMS[l.k]) { if (p.item) { const o = p.item; p.item = null; const n = this.addLoot(o, p.b.x, p.b.z, 0, p.b.y); n.no = [p.id, this.time + 2]; } p.item = l.k; this.rmLoot(l); this.tell(p, ['g', l.k]); return; }
    const same = p.w.find(w => w && w.k === l.k), full = WEAP[l.k].ammo * 2;
    if (same) { if (same.a >= full) return; same.a = Math.min(full, same.a + l.a); this.rmLoot(l); this.tell(p, ['g', l.k]); return; }
    let s = p.w.findIndex(w => !w || w.a <= 0);
    if (s < 0) { if (!press) return; s = p.sel < 2 ? p.sel : 0; const sel = p.sel; p.sel = s; this.dropSel(p); p.sel = sel; }
    const first = !p.w.some(w => w && w.a > 0); p.w[s] = { k: l.k, a: l.a }; if (first || press) p.sel = s; this.rmLoot(l); this.tell(p, ['g', l.k]);
  }
  tell(p, e) { (p.tell || (p.tell = [])).push(e); }
  useItem(p) {
    if (!p.item || this.time < 0) return; if (p.item === 'bocata') { if (p.hp >= 100) return this.tell(p, ['n', 'Ya tienes toda la vida']); p.hp = Math.min(100, p.hp + 50); } else if (p.item === 'mochila') { if (p.sh >= 50) return this.tell(p, ['n', 'Ya tienes el escudo completo']); p.sh = 50; } else p.b.fast = 7;
    this.ev.push(['u', p.id, p.item]); p.item = null;
  }
  mate(p) { return this.ps.find(q => q !== p && q.team === p.team && !q.dead); }
  teams() { return new Set(this.ps.filter(q => !q.dead).map(q => q.team)).size; }
  fall(p, by, w) { p.down = true; p.hp = 100; p.sh = 0; p.rev = 0; p.downBy = by && by !== p ? by : null; p.downW = w; p.b.fast = 0; this.ev.push(['d', p.id, p.downBy ? by.id : 0, w]); }
  downTick(p, dt) { // se desangra, salvo mientras su pareja está al lado
    const q = this.mate(p); p.b.slow = .4;
    if (q && !q.down && Math.hypot(q.b.x - p.b.x, q.b.z - p.b.z) < CERCA && Math.abs(q.b.y - p.b.y) < 1.2) { p.rev += dt / LEVANTA; if (p.rev >= 1) { p.down = false; p.rev = 0; p.hp = 40; p.b.slow = 0; this.ev.push(['v', p.id, q.id]); } }
    else { p.rev = 0; p.hp -= 100 / SANGRA * dt; if (p.hp <= 0) this.kill(p, p.downBy, p.downW); }
  }
  hurt(p, d, by, w, x, z, cab) {
    if (p.dead || this.time < 0) return; d = Math.round(d); if (d <= 0) return; let left = d; if (p.sh > 0 && w !== 'zona') { const s = Math.min(p.sh, left); p.sh -= s; left -= s; } p.hp -= left;
    const q = p.hp <= 0 && !p.down && this.mate(p), cae = q && !q.down;
    if (by && by !== p) { by.dmg += d; p.hitBy = by.id; this.tell(by, ['h', d, p.id, cae ? 2 : p.hp <= 0 ? 1 : 0, cab ? 1 : 0]); } this.tell(p, ['o', d, r2(x ?? p.b.x), r2(z ?? p.b.z), w]);
    if (cae) this.fall(p, by, w); else if (p.hp <= 0) p.down && p.downBy ? this.kill(p, p.downBy, p.downW) : this.kill(p, by, w); // la baja es de quien lo tumbó
  }
  kill(p, by, w) {
    if (p.dead) return; p.dead = true; p.down = false; p.hp = 0; const q0 = this.mate(p), alive = this.teams(); if (!q0) for (const q of this.ps) if (q.team === p.team) q.place = alive + 1; p.by = by && by !== p ? by.id : 0; if (by && by !== p) by.kills++;
    for (const g of p.w) if (g && g.a > 0) this.addLoot(g.k, p.b.x + Math.random() - 0.5, p.b.z + Math.random() - 0.5, g.a, p.b.y); if (p.item) this.addLoot(p.item, p.b.x, p.b.z, 0, p.b.y);
    this.ev.push(['k', p.id, p.by, w, alive]); if (q0 && q0.down) this.kill(q0, q0.downBy, q0.downW); // sin nadie que levante, fuera los dos
  }
  // Dónde veía este jugador a los demás al disparar: lo que tarda la red más la espera de la animación, con un tope de un cuarto de segundo
  atraso(p) { return p.bot ? 0 : Number.isFinite(p.ve) ? Math.round(num(this.time - p.ve, 0, .25) * TICK) : 3; }
  antes(q, n) { return n ? q.hist[Math.max(0, q.hist.length - n - 1)] || q.b : q.b; }
  shoot(p) {
    const g = p.sel < 2 ? p.w[p.sel] : null, k = g && g.a > 0 ? g.k : 'mano', w = WEAP[k]; p.cd = Math.max(p.cd, -1 / TICK) + w.cd; const o = [p.b.x, p.b.y + EYE, p.b.z], d = dirOf(p.inp.ay, p.inp.ap);
    const lag = this.atraso(p);
    if (w.melee) { this.ev.push(['m', p.id]); const cerca = this.ps.filter(q => q.team !== p.team && !q.dead).map(q => { const h = this.antes(q, lag); return [q, h.x - p.b.x, h.y - p.b.y, h.z - p.b.z]; }).sort((a, b) => Math.hypot(a[1], a[3]) - Math.hypot(b[1], b[3])); for (const [q, dx, dy, dz] of cerca) { const L = Math.hypot(dx, dz); if (L < w.range && Math.abs(dy) < 1.3 && (L < 0.7 || (dx * d[0] + dz * d[2]) / L > 0.5) && los(...o, q.b.x, q.b.y + 1.2, q.b.z)) { this.hurt(q, w.dmg, p, k, p.b.x, p.b.z); if (L > 0.01) { q.b.vx += dx / L * 5; q.b.vz += dz / L * 5; } break; } } return; }
    g.a--; if (g.a <= 0) { const o = p.w[1 - p.sel]; if (o && o.a > 0) p.sel = 1 - p.sel; } // sin munición, pasa a la otra arma
    const s = w.spread, v = [d[0] + (Math.random() - 0.5) * 2 * s, d[1] + (Math.random() - 0.5) * 2 * s + (w.g > 10 ? 0.12 : 0), d[2] + (Math.random() - 0.5) * 2 * s];
    const b = { id: this.sid++, w: k, by: p, x: o[0], y: o[1] - 0.06, z: o[2], vx: v[0] * w.v, vy: v[1] * w.v, vz: v[2] * w.v, t: 0, n: 0, lag }; this.shots.push(b);
    this.ev.push(['s', b.id, k, p.id, r2(b.x), r2(b.y), r2(b.z), r2(b.vx), r2(b.vy), r2(b.vz)]);
  }
  shotTick(b) {
    const w = WEAP[b.w], x0 = b.x, y0 = b.y, z0 = b.z, end = stepShot(b, 1 / TICK); let hit = null, ht = 2, hy = 0, dx = b.x - x0, dy = b.y - y0, dz = b.z - z0; const dd = dx * dx + dz * dz, rad = b.w === 'balon' ? 0.62 : b.w === 'extin' ? 0.6 : 0.45;
    for (const q of this.ps) { if (q.dead || q.team === b.by.team) continue; const h = this.antes(q, b.lag); const t = dd > 1e-9 ? Math.max(0, Math.min(1, ((h.x - x0) * dx + (h.z - z0) * dz) / dd)) : 0;
      if (Math.hypot(x0 + dx * t - h.x, z0 + dz * t - h.z) > rad) continue; const y = y0 + dy * t - h.y; if (y < -0.1 || y > (q.down ? 0.9 : 1.85)) continue; if (t < ht) { ht = t; hit = q; hy = y; } }
    if (hit) { b.x = x0 + dx * ht; b.y = y0 + dy * ht; b.z = z0 + dz * ht; }
    if (!hit && !end) return false;
    if (w.splash) { for (const q of this.ps) { if (q.dead || q !== b.by && q.team === b.by.team) continue; const d = Math.hypot(q.b.x - b.x, q.b.y + 0.9 - b.y, q.b.z - b.z); if (q === hit) this.hurt(q, w.dmg, b.by, b.w, x0, z0); else if (d < w.splash && los(b.x + (b.hx || 0) * 0.1, b.y + 0.1, b.z + (b.hz || 0) * 0.1, q.b.x, q.b.y + 1, q.b.z)) this.hurt(q, w.dmg * (1 - d / w.splash) * (q === b.by ? 0.5 : 0.9), b.by, b.w, b.x, b.z); } }
    else if (hit) { if (w.slow) hit.b.slow = Math.max(hit.b.slow, 0.7); const sp = Math.hypot(b.vx, b.vz) || 1; if (b.w === 'balon') { hit.b.vx += b.vx / sp * 7; hit.b.vz += b.vz / sp * 7; } const cab = hy > 1.35 && !w.slow && !hit.down; this.hurt(hit, w.dmg * (cab ? 1.5 : 1), b.by, b.w, x0, z0, cab); }
    this.ev.push(['x', b.id, r2(b.x), r2(b.y), r2(b.z), hit ? hit.id : 0]); return true;
  }
  input(p) { // aplica la cola de pasos del jugador con un presupuesto que impide ir más rápido
    p.bud = Math.min(16, p.bud + 2.04); p.mudo = p.q.length ? 0 : (p.mudo || 0) + 1; if (p.mudo > 8) p.inp.fire = 0; // pestaña oculta o red cortada: no se queda disparando
    while (p.q.length && p.bud >= 1) { const q = p.q.shift(), i = p.inp; p.bud--; if (!(q[0] > p.ack)) continue; p.ack = q[0]; i.mx = num(q[1], -1, 1); i.mz = num(q[2], -1, 1); i.yaw = num(q[3], -1e4, 1e4); i.j = q[4] & 1; i.sp = q[4] & 2; i.fire = q[4] & 4; if (i.fire) p.tiro = 1; // un clic corto cuenta aunque ya se haya soltado
      i.ay = num(q[5], -1e4, 1e4); i.ap = num(q[6], -1.56, 1.56); i.pitch = i.ap; if (this.time >= 0) move(p.b, i); }
  }
  tick() {
    if (this.state !== 'play') return; const dt = 1 / TICK; this.time += dt; this.n++;
    for (const p of this.ps) { if (p.dead) continue;
      if (p.bot) { if (this.time >= 0) { think(p, this, dt); move(p.b, p.inp); p.inp.j = 0; move(p.b, p.inp); } } else this.input(p);
      p.hist.push({ x: p.b.x, y: p.b.y, z: p.b.z }); if (p.hist.length > 12) p.hist.shift(); p.cd -= dt; if (this.time < 0) continue; if (p.down) { this.downTick(p, dt); continue; }
      if ((p.inp.fire || p.tiro) && p.cd <= 0) this.shoot(p); p.tiro = 0; if (this.n % 4 === 0) this.grab(p, false); }
    this.shots = this.shots.filter(b => !this.shotTick(b));
    // Zona: avisa 20 s antes y cierra
    const f = PH[this.ph]; if (f) { if (!this.soon.size && this.time >= f[0] - WARN) { const i = this.closed.size; this.soon = new Set(this.order.slice(i, i + f[1])); this.ev.push(['z', [...this.closed], [...this.soon], f[0]]); }
      if (this.time >= f[0]) { this.soon.forEach(r => this.closed.add(r)); this.soon = new Set(); this.ph++; this.ev.push(['z', [...this.closed], [], 0]); } }
    if (this.n % TICK === 0 && this.time > 0) for (const p of shuffle(this.ps)) if (!p.dead && this.teams() > 1 && this.closed.has(regionAt(p.b.x, p.b.z))) this.hurt(p, 4 + this.ph * 2, null, 'zona');
    const alive = this.ps.filter(p => !p.dead);
    const humansIn = this.ps.some(p => !p.bot && !p.dead);
    if (this.teams() <= 1) { const w = alive[0], win = w ? this.ps.filter(p => p.team === w.team) : this.ps.filter(p => p.place === 1); /* si caen a la vez, gana quien cayó el último */ for (const p of win) { p.place = 1; const m = this.members.find(m => m.id === p.id); if (m) m.wins++; } this.snap(); this.state = 'end'; this.lobby();
      this.all({ t: 'end', win: win.map(p => p.id), duo: this.duo, tab: [...this.ps].sort((a, b) => a.place - b.place || a.team - b.team || b.kills - a.kills).map(p => ({ team: p.team, id: p.id, name: p.name, place: p.place, kills: p.kills, dmg: p.dmg })) }); return; }
    this.snap();
  }
  eco(p) { const q = this.ps.find(q => q !== p && q.team === p.team); return q ? [q.id, Math.ceil(q.hp), q.sh, q.dead ? 2 : q.down ? 1 : 0, r2(q.rev)] : null; }
  snap() {
    const ps = this.ps.filter(p => !p.dead).map(p => { const g = p.sel < 2 ? p.w[p.sel] : null; return [p.id, r2(p.b.x), r2(p.b.y), r2(p.b.z), r3(p.inp.yaw), r2(p.inp.ap), g && g.a > 0 && !p.down ? g.k : 'mano', (p.b.slow > 0 ? 1 : 0) | (p.down ? 2 : 0) | (p.luz ? 4 : 0)]; });
    const base = { t: 's', n: this.n, c: Math.round(this.time * 1e4) / 1e4, p: ps }; if (this.ev.length) base.e = this.ev; const str = base; this.ev = [];
    for (const m of this.members) { const p = this.ps.find(p => p.id === m.id); if (!p) { m.send(str); continue; }
      m.send({ ...str, a: p.ack, me: { ...p.b, hp: Math.ceil(p.hp), sh: p.sh, w: p.w, sel: p.sel, item: p.item, ...(this.duo && { dn: p.down ? 1 : 0, rv: r2(p.rev), mt: this.eco(p) }) }, ...(p.tell ? { y: p.tell } : {}) }); p.tell = null; }
  }
}
