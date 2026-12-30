// Fallos de jugabilidad ya corregidos, para que no vuelvan: clics cortos, red cortada, compensación de retardo, colleja, cambio de arma y noche
import assert from 'assert'; import { Room } from '../partida.js'; import { salida, path } from '../bots.js'; import { newBody, TICK } from '../public/shared/sim.js'; import { X, Z, regionAt } from '../public/shared/map.js';
const nada = () => {}, sala = (n, o = {}) => { const r = new Room('T'), M = Array.from({ length: n }, (_, i) => r.join('J' + i, nada)); r.message(M[0], { t: 'opt', bots: false, max: n, ...o }); r.message(M[0], { t: 'start' }); r.loot = []; r.time = 1; r.ps.forEach((p, i) => p.b = newBody(X(590 + i * 30), Z(735))); return [r, r.ps, M]; };
const mira = (a, b) => Math.atan2(a.b.x - b.b.x, a.b.z - b.b.z);
{ // un clic más corto que un tic del servidor también dispara, y solo una vez
  const [r, [a, b], M] = sala(2); a.w[0] = { k: 'tira', a: 9 }; const y = mira(a, b); r.message(M[0], { t: 'i', q: [[1, 0, 0, y, 4, y, 0], [2, 0, 0, y, 0, y, 0]] }); r.tick(); assert.equal(a.w[0].a, 8, 'clic perdido'); for (let i = 0; i < 60; i++) r.tick(); assert.equal(a.w[0].a, 8); }
{ // si dejan de llegar órdenes, deja de disparar
  const [r, [a], M] = sala(2); a.w[0] = { k: 'tizas', a: 60 }; r.message(M[0], { t: 'i', q: [[1, 0, 0, 0, 4, 0, 0]] }); for (let i = 0; i < 60; i++) r.tick(); assert(a.w[0].a > 54, 'sigue disparando solo: ' + a.w[0].a); }
{ // compensación: se acierta donde se veía al rival, hasta un cuarto de segundo atrás
  for (const [ret, da] of [[.2, true], [0, false]]) { const [r, [a, b]] = sala(2); a.b = newBody(X(590), Z(735)); a.w[0] = { k: 'tira', a: 9 }; b.b = newBody(X(620), Z(735)); for (let i = 0; i < 8; i++) r.tick(); const y = mira(a, b); for (let i = 0; i < 6; i++) { b.b.z += .3; r.tick(); } a.ve = r.time - ret; Object.assign(a.inp, { ay: y, ap: -.03, fire: 1 }); a.mudo = 0; r.tick(); a.inp.fire = 0; b.hist.length; for (let i = 0; i < 5; i++) r.tick(); assert.equal(b.hp < 100, da, `retardo ${ret}: vida ${b.hp}`); } }
{ // la colleja da al más cercano, no al primero de la lista
  const [r, [a, b, c]] = sala(3); b.b = newBody(a.b.x + 1.9, a.b.z); c.b = newBody(a.b.x + .9, a.b.z); for (let i = 0; i < 10; i++) r.tick(); Object.assign(a.inp, { ay: mira(a, c), ap: 0 }); a.tiro = 1; r.tick(); assert.equal(b.hp, 100); assert(c.hp < 100); }
{ // sin munición pasa a la otra arma
  const [r, [a]] = sala(2); a.w = [{ k: 'tira', a: 1 }, { k: 'grapa', a: 5 }]; a.tiro = 1; r.tick(); assert.equal(a.sel, 1); }
{ // se corta la wifi: el personaje aguanta y al volver sigue siendo el mismo
  const [r, [a], M] = sala(2); a.hp = 70; a.ack = 500; r.ausente(M[0]); for (let i = 0; i < 90; i++) r.tick(); assert(!a.dead); const v = []; r.vuelve(M[0], m => v.push(m)); assert.deepEqual(v.map(m => m.t), ['hi', 'lobby', 'start']); assert.equal(v[0].id, a.id); r.message(M[0], { t: 'i', q: [[1, 0, 1, 0, 0, 0, 0]] }); r.tick(); assert.equal(a.ack, 1); assert.equal(a.hp, 70); }
{ // noche: la elige el líder, y la linterna solo funciona de noche
  const [r, [a, b], M] = sala(2, { noche: true }); assert(r.noche && r.startMsg().noche); r.message(M[1], { t: 'luz', on: true }); assert(b.luz); const s = []; M[0].send = m => s.push(m); r.tick(); assert.equal(s[0].p.find(p => p[0] === b.id)[7] & 4, 4); const [d, [c], N] = sala(2); d.message(N[0], { t: 'luz', on: true }); assert(!c.luz); d.message(N[1], { t: 'opt', noche: true }); assert(!d.noche); }
{ // caminos: la salida acaba siempre fuera de las zonas cerradas
  const bad = new Set(['EST', 'AZU', 'SUR', 'PE']); for (const p of [[1240, 700], [1080, 800], [700, 1050], [850, 820]]) { const c = salida(X(p[0]), Z(p[1]), bad); assert(c && !bad.has(regionAt(...c.at(-1))), 'salida desde ' + p); for (let i = 1; i < c.length; i++) assert(Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]) < .9); } assert(path(X(330), Z(262), X(1240), Z(940)).length > 100); }
console.log('OK fluidez');
