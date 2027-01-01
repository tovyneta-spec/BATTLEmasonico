// Menú: ajustes, pestañas, fichas de armas, colores y estadísticas. No sabe nada de la partida ni del 3D.
import { WEAP, ITEMS, GUNS } from './shared/sim.js';
export const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), esc = s => String(s).replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`);
const DEF = { view: 'fp', sens: 1, fov: 78, q: 'auto', res: 'auto', vol: .6, voice: true, net: true };
export const cfg = { ...DEF, name: '', noche: false, color: Math.random() * 8 | 0, st: { n: 0, w: 0, k: 0, d: 0 } }; try { Object.assign(cfg, JSON.parse(localStorage.bm || '{}')); } catch {}
export const save = () => { try { localStorage.bm = JSON.stringify(cfg); } catch {} };
const toastE = $('#toast'); let tt; export function toast(m, ms = 4000) { toastE.textContent = m; toastE.classList.remove('h'); clearTimeout(tt); tt = setTimeout(() => toastE.classList.add('h'), ms); }
if (!$('#name').value) $('#name').value = cfg.name; $('#name').oninput = () => { cfg.name = $('#name').value.trim(); save(); }; // si ya se ha escrito algo mientras cargaba, se respeta
// --- Ajustes
const TXT = { sens: v => v.toFixed(2).replace('.', ','), fov: v => v + '°', vol: v => Math.round(v * 100) + ' %' }; let avisar = () => {};
function pinta(k) { const e = $('#s-' + k); e.type === 'checkbox' ? e.checked = cfg[k] : e.value = cfg[k]; if (TXT[k]) e.closest('label').querySelector('b').textContent = TXT[k](cfg[k]); }
const cambia = (k, v) => { cfg[k] = v; if (k === 'q') cfg.lite = false; pinta(k); save(); avisar(k); };
export function ajustes(f) { avisar = f; for (const k in DEF) { const e = $('#s-' + k); pinta(k); e.oninput = () => cambia(k, e.type === 'checkbox' ? e.checked : e.type === 'range' ? +e.value : e.value); } $('#s-def').onclick = () => { for (const k in DEF) if (cfg[k] !== DEF[k]) cambia(k, DEF[k]); toast('Ajustes restablecidos'); }; }
export const ponAjustes = enMenu => $(enMenu ? '#t-ajustes' : '#setaqui').append($('#setbox')); // el mismo bloque sirve para la pestaña y para la pausa
// --- Pestañas
export let pestana = 'jugar'; const T = [...$$('nav button')];
export function pestanas(f) { const ir = t => { pestana = t; for (const b of T) { const s = b.dataset.t === t; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; $('#t-' + b.dataset.t).classList.toggle('h', !s); } f(t); }; T.forEach((b, i) => { b.onclick = () => ir(b.dataset.t); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const o = T[(i + d + T.length) % T.length]; o.focus(); o.click(); } }; }); ir('jugar'); }
for (const b of $$('.fs')) b.onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => toast('Este navegador no deja poner pantalla completa')); };
document.addEventListener('fullscreenchange', () => $$('.fs').forEach(b => b.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'));
// --- Armas: las barras salen de los números del juego
export let arma = 'tizas'; const alc = w => Math.min(80, w.g ? Math.min(w.v * w.life, w.v * w.v / w.g) : w.v * w.life), DESC = { tizas: 'Ráfaga rápida de tizas. Fácil de usar.', grapa: 'Precisa a media distancia.', globo: 'Explota y salpica a 3 metros.', balon: 'Rebota en las paredes y empuja.', extin: 'Solo de cerca, pero frena.', tira: 'Larga distancia, con mira.' };
export function armas(f) {
  const b = (n, v) => `<span>${n}</span><i style="--v:${Math.round(Math.max(.05, Math.min(1, v)) * 100)}%"></i>`;
  $('#arm').innerHTML = GUNS.map(k => { const w = WEAP[k]; return `<button data-k="${k}" aria-pressed="${k === arma}"><img src="img/${k}.webp" alt=""><span><h3>${w.n}</h3><small>${DESC[k]}</small><span class="st">${b('Daño', w.dmg / 58) + b('Cadencia', Math.sqrt(1 / w.cd / 14)) + b('Alcance', alc(w) / 80)}</span></span></button>`; }).join('');
  $('#obj').innerHTML = Object.entries(ITEMS).map(([k, i]) => `<div><img src="img/${k}.webp" alt=""><span><b>${i.n}</b>${i.tip}</span></div>`).join('');
  $$('#arm button').forEach(e => e.onclick = () => { arma = e.dataset.k; $$('#arm button').forEach(x => x.setAttribute('aria-pressed', x === e)); f(arma); });
}
// --- Colores: `usados` son los de los demás en la sala
const NOM = ['Rojo', 'Azul', 'Verde', 'Amarillo', 'Morado', 'Naranja', 'Turquesa', 'Rosa'];
export function colores(donde, hex, mio, usados, f) { const d = $(donde); d.innerHTML = NOM.map((n, i) => `<button role="radio" aria-checked="${i === mio}" aria-label="${n}" title="${n}${usados.includes(i) ? ' (cogido)' : ''}" style="background:${hex(i)}" ${usados.includes(i) ? 'disabled' : ''}></button>`).join(''); [...d.children].forEach((b, i) => b.onclick = () => f(i)); }
// --- Estadísticas, guardadas en este navegador
export function cuenta(r, gana) { const s = cfg.st; s.n++; s.k += r.kills; s.d += r.dmg; if (gana) s.w++; save(); numeros(); }
export function numeros() { const s = cfg.st; $('#nums').innerHTML = [['Partidas', s.n], ['Victorias', s.w], ['Eliminados', s.k], ['Daño', Math.round(s.d)]].map(([n, v]) => `<div><b>${v.toLocaleString('es-ES')}</b><span>${n}</span></div>`).join(''); }
numeros();
