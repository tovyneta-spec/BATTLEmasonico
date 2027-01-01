// Simula portátiles distintos y comprueba qué resolución acaba eligiendo el juego
import { readFileSync } from 'node:fs'; import assert from 'node:assert';
const src = readFileSync(new URL('../public/nitidez.js', import.meta.url), 'utf8'), corte = src.indexOf('/* ---------- Cómo se amplía');
const { regula, arranque } = await import('data:text/javascript,' + encodeURIComponent(src.slice(0, corte).replace(/^import.*$/m, '')));
// cpu: ms fijos; pbr y rap: ms de gráfica a resolución completa; con sincronización vertical a 60 Hz
function juega(cpu, pbr, rap, q = 'auto', vs = false) { const r = { q, lite: false, s: arranque(q) }; let cambios = 0, ms, n = 0; for (let i = 0; i < 160; i++, n += 1500) { const g = Math.max(cpu, (r.lite || q === 'low' ? rap : pbr) * r.s ** 2 + 2); ms = vs ? Math.ceil(g / 16.67) * 16.67 : Math.max(16.7, g); const o = r.s; regula(r, ms, n); if (i > 80 && o !== r.s) cambios++; } return { s: +r.s.toFixed(2), lite: r.lite, fps: Math.round(1000 / ms), cambios }; }
const casos = { potente: juega(5, 10, 4), medio: juega(8, 24, 9), flojo: juega(10, 60, 22), muyFlojo: juega(12, 150, 55), soloProcesador: juega(38, 20, 8), soloProcesadorVsync: juega(38, 20, 8, 'auto', true), minimos: juega(10, 60, 30, 'low') };
console.table(casos); const c = casos;
assert(c.potente.s === 1 && !c.potente.lite); assert(c.medio.s >= .8); assert(c.flojo.s >= .9 && c.flojo.lite); assert(c.muyFlojo.s >= .6 && c.muyFlojo.fps >= 30); assert(c.soloProcesador.s >= .9 && c.soloProcesadorVsync.s >= .9, 'si el freno es el procesador no se emborrona'); for (const k in c) assert(c[k].cambios <= 8, k + ' no deja de cambiar');
console.log('OK resolucion'); process.exit();
