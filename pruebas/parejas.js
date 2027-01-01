// Modo parejas: equipos, fuego amigo, tumbar, levantar, eliminar y partidas completas de bots
import assert from 'assert'; import { Room } from '../partida.js'; import { newBody } from '../public/shared/sim.js'; import { X, Z } from '../public/shared/map.js';
const nada = () => {}, sala = n => { const r = new Room('T'), M = Array.from({ length: n }, (_, i) => r.join('J' + i, nada)); r.message(M[0], { t: 'opt', mode: 'duo' }); return [r, M]; }, eq = r => r.members.map(m => m.team).join('');
{ // reparto y cambio de equipo
  let [r, M] = sala(3); assert.equal(eq(r), '001'); r.message(M[2], { t: 'team', i: 0 }); assert.equal(eq(r), '001', 'equipo lleno'); r.message(M[1], { t: 'team', i: 3 }); assert.equal(eq(r), '031');
  r.message(M[1], { t: 'team', i: 9 }); r.message(M[1], { t: 'team', i: 'x' }); assert.equal(eq(r), '031'); r.message(M[0], { t: 'opt', max: 4 }); assert.equal(r.max, 4); assert(r.members.every(m => m.team < 2), 'nadie fuera de rango: ' + eq(r));
  r.message(M[0], { t: 'opt', max: 5 }); assert.equal(r.max, 6, 'máximo par'); r.message(M[1], { t: 'opt', mode: 'solo' }); assert.equal(r.mode, 'duo', 'solo cambia el líder');
  for (let i = 0; i < 5; i++) r.join('K' + i, nada); assert.equal(r.max, 8); assert.deepEqual([0, 1, 2, 3].map(t => r.members.filter(m => m.team === t).length), [2, 2, 2, 2]);
  let err; [r, M] = sala(1); M[0].send = m => m.t === 'err' && (err = m.m); M.push(r.join('B', nada)); r.message(M[0], { t: 'opt', bots: false }); r.message(M[0], { t: 'start' }); assert.equal(r.state, 'lobby'); assert.match(err, /dos parejas/);
}
const cancha = () => { // cuatro personas en la pista: 0 y 1 contra 2 y 3
  const [r, M] = sala(4); r.message(M[0], { t: 'opt', bots: false, max: 4 }); r.message(M[0], { t: 'start' }); assert.equal(r.state, 'play'); r.loot = []; r.time = 1; r.ps.forEach((p, i) => { p.b = newBody(X(590 + i * 30), Z(735)); }); return [r, r.ps, M]; }, pasa = (r, s) => { for (let i = 0; i < s * 30; i++) r.tick(); };
{ const [r, [a, b, c]] = cancha(); assert(Math.hypot(a.b.x - b.b.x, a.b.z - b.b.z) < 9);
  // sin fuego amigo: la tiza atraviesa a la pareja y da al rival que hay detrás
  a.w[0] = { k: 'grapa', a: 50 }; const y = Math.atan2(a.b.x - c.b.x, a.b.z - c.b.z); Object.assign(a.inp, { yaw: y, ay: y, ap: -.04, fire: 1 }); pasa(r, 2); a.inp.fire = 0; assert.equal(b.hp, 100, 'fuego amigo'); assert(c.hp < 100 || c.down, 'no llega al rival'); }
{ const [r, [a, b, c]] = cancha(); a.w[0] = { k: 'globo', a: 5 }; b.b = newBody(a.b.x + .5, a.b.z); Object.assign(a.inp, { ay: 0, ap: -1.5, fire: 1 }); pasa(r, .2); a.inp.fire = 0; pasa(r, 1); assert.equal(b.hp, 100, 'salpica a la pareja'); assert(a.hp < 100, 'el globo propio sí te salpica'); }
{ // tumbar y levantar
  const [r, [a, b, c, d]] = cancha(); b.b = newBody(X(590), Z(790)); r.hurt(a, 150, c, 'tira'); assert(a.down && !a.dead); assert.equal(c.kills, 0); assert.equal(r.teams(), 2); a.w[0] = { k: 'tizas', a: 9 }; a.inp.fire = 1; pasa(r, 2); assert.equal(a.w[0].a, 9, 'tumbado no dispara'); assert(a.hp < 91 && a.hp > 88, 'se desangra: ' + a.hp);
  b.b = newBody(a.b.x + 1, a.b.z); a.inp.fire = 0; pasa(r, 2); assert(a.down); pasa(r, 1.2); assert(!a.down && a.hp === 40, 'levantado');
  // si no lo levantan, a los 20 s cae, y la baja es de quien lo tumbó
  b.b = newBody(X(590), Z(790)); r.hurt(a, 99, c, 'tira'); pasa(r, 21); assert(a.dead); assert.equal(c.kills, 1); assert.equal(a.place, 0, 'aún no tiene puesto: su pareja sigue');
  // rematar al tumbado: sin pareja en pie no hay tumbado, y cae el equipo
  let fin = null; r.members[0].send = m => m.t === 'end' && (fin = m); r.hurt(b, 200, d, 'balon'); assert(b.dead); assert.deepEqual([a.place, b.place], [2, 2]); r.tick(); assert.equal(r.state, 'end'); assert.deepEqual(fin.win.sort(), [c.id, d.id].sort()); assert.deepEqual(r.members.map(m => m.wins), [0, 0, 1, 1]); }
{ // si cae el que podía levantar, caen los dos
  const [r, [a, b, c, d]] = cancha(); b.b = newBody(X(590), Z(790)); r.hurt(a, 150, c, 'tira'); r.hurt(b, 150, d, 'grapa'); assert(a.dead && b.dead); assert.equal(c.kills, 1); assert.equal(d.kills, 1); }
{ // si la pareja se va de la sala, el tumbado no se queda colgado
  const [r, [a, b, c], M] = cancha(); r.hurt(a, 150, c, 'tira'); r.leave(M[1]); assert(a.dead && b.dead); r.tick(); assert.equal(r.state, 'end'); }
{ // los últimos caen en el mismo instante: gana quien cayó el último
  const [r, [a, b, c, d]] = cancha(); let fin = null; r.members[0].send = m => m.t === 'end' && (fin = m); for (const p of [a, b, c, d]) r.hurt(p, 200, null, 'globo'); r.tick(); assert.equal(r.state, 'end'); assert.deepEqual(fin.win.sort(), [c.id, d.id].sort()); }
{ // revancha en todos contra todos sin restos del modo parejas
  const [r, , M] = cancha(); r.state = 'end'; r.message(M[0], { t: 'opt', mode: 'solo' }); r.message(M[0], { t: 'start' }); assert.equal(new Set(r.ps.map(p => p.team)).size, 4); r.time = 1; r.hurt(r.ps[0], 150, r.ps[1], 'tira'); assert(r.ps[0].dead); }
const len = []; let tumb = 0, lev = 0, peor = 0, tot = 0, n = 0; for (let i = 0; i < 12; i++) { const r = new Room('T'); let end = null; const o = r.join('Obs', x => { if (x.t === 'end') end = x; for (const e of x.e || []) { if (e[0] === 'd') tumb++; if (e[0] === 'v') lev++; } }); r.diff = ['facil', 'normal', 'dificil'][i % 3]; r.message(o, { t: 'opt', mode: 'duo', max: [8, 6, 4][i >> 2] }); r.start(); r.ps[0].bot = true;
  assert.equal(r.ps.length, r.max); for (let t = 0; t < r.max / 2; t++) assert.equal(r.ps.filter(p => p.team === t).length, 2);
  for (let t = 0; !end && t < 12000; t++) { const a = performance.now(); r.tick(); const d = performance.now() - a; tot += d; n++; peor = Math.max(peor, d); } assert(end, 'no termina'); assert.equal(end.win.length, 2); assert(r.ps.every(p => p.place >= 1 && p.place <= r.max / 2)); len.push(Math.round(r.time)); }
assert(lev > 0, 'los bots nunca levantan'); console.log('OK parejas', { duraciones: len.join(), tumbados: tumb, levantados: lev, msPorTick: +(tot / n).toFixed(2), peorTick: +peor.toFixed(1) });
