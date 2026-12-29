// Simula partidas completas solo con bots y comprueba que el mapa y las reglas funcionan
import { nav } from '../bots.js'; import { Room } from '../partida.js';
const c = nav.check(); if (c.escaped || c.salas || c.spawnsMal || c.lootMal) throw new Error('Mapa roto: ' + JSON.stringify(c));
const N = 12; let tot = 0, worst = 0; const by = {}, len = [];
for (let i = 0; i < N; i++) { const r = new Room('TEST'); let end = null, sent = 0; const m = r.join('Obs', x => { if (x.t === 'end') end = x; if (x.t === 's') for (const e of x.e || []) if (e[0] === 'k') by[e[3]] = (by[e[3]] || 0) + 1; }); r.diff = ['facil', 'normal', 'dificil'][i % 3]; r.start(); const me = r.ps[0]; me.bot = true;
  let t = 0; while (!end && t < 30 * 400) { const a = performance.now(); r.tick(); const d = performance.now() - a; tot += d; worst = Math.max(worst, d); t++; for (const p of r.ps) if (!Number.isFinite(p.b.x)) throw new Error('NaN'); }
  if (!end) throw new Error('La partida no termina'); len.push(Math.round(r.time)); }
console.log('OK', { duraciones: len, bajas: by, msPorTick: +(tot / len.reduce((a, b) => a + b * 30, 0)).toFixed(2), peorTick: +worst.toFixed(1) });
