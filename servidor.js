// BATTLEmasonico: servidor de salas para la wifi de casa. Uso: node servidor.js
import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
import { WebSocketServer } from './lib/ws/wrapper.mjs';
import { Room, FREEZE } from './partida.js';
const PORT = +process.env.PORT || 3000, ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain', '.webp': 'image/webp', '.woff2': 'font/woff2' };
export function lan() {
  const r = []; for (const [n, l] of Object.entries(os.networkInterfaces())) for (const i of l) if (i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254'))
    r.push([(/virtual|vmware|vethernet|wsl|docker|tailscale|vpn/i.test(n) ? 5 : 0) + (i.address.startsWith('192.168.') ? 0 : 1), i.address]);
  return r.sort((a, b) => a[0] - b[0]).map(x => `http://${x[1]}:${PORT}`);
}
// Cada archivo se lee y se comprime una vez: por internet se nota mucho, y si no ha cambiado basta con un 304
const guardados = new Map(); async function archivo(f) {
  const e = await fs.promises.stat(f); if (!e.isFile()) throw 0; const marca = `"${e.size.toString(36)}-${Math.round(e.mtimeMs).toString(36)}"`, g = guardados.get(f); if (g && g.marca === marca) return g;
  const d = await fs.promises.readFile(f), n = { marca, d, gz: /\.(js|html|bin)$/.test(f) && await new Promise((ok, no) => zlib.gzip(d, (e, r) => e ? no(e) : ok(r))) }; if (n.gz && f.endsWith('.bin')) n.d = null; guardados.set(f, n); return n;
}
const srv = http.createServer((q, s) => {
  let u; try { u = decodeURIComponent(q.url.split('?')[0]); } catch { s.writeHead(400); return s.end(); }
  const f = path.normalize(path.join(ROOT, u === '/' ? 'index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { s.writeHead(403); return s.end(); }
  archivo(f).then(async a => {
    const c = { ETag: a.marca, 'Cache-Control': u.startsWith('/tex/') ? 'max-age=604800' : 'no-cache', Vary: 'Accept-Encoding' }; if (q.headers['if-none-match']?.includes(a.marca)) { s.writeHead(304, c); return s.end(); }
    const gz = a.gz && /\bgzip\b/.test(q.headers['accept-encoding'] || ''), d = gz ? a.gz : a.d || await fs.promises.readFile(f);
    s.writeHead(200, { ...c, 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': d.length, ...((gz || f.endsWith('.gz')) && { 'Content-Encoding': 'gzip' }) }); s.end(q.method === 'HEAD' ? undefined : d);
  }).catch(() => { if (!s.headersSent) s.writeHead(404); s.end('No existe'); });
});
const rooms = new Map(), wss = new WebSocketServer({ server: srv, maxPayload: 16384 });
const code = () => { let c; do c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random() * 24 | 0]).join(''); while (rooms.has(c)); return c; };
wss.on('connection', ws => {
  ws.on('error', () => {}); let room = null, me = null, adios = false; ws.alive = true; ws.on('pong', () => ws.alive = true);
  const send = m => ws.readyState === 1 && ws.send(JSON.stringify(m));
  ws.on('message', d => {
    let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'bye') { adios = true; ws.close(); } else if (m.t === 'join' && !room) {
      if (m.clave) { const r = rooms.get(String(m.code || '').toUpperCase()), x = r?.members.find(x => x.clave === m.clave); if (!x) return send({ t: 'err', m: 'La partida ya ha terminado', fin: 1 }); clearTimeout(x.espera); room = r; me = x; const v = x.ws; x.ws = ws; v?.terminate(); return r.vuelve(x, send); }
      const c = String(m.code || '').toUpperCase().slice(0, 4); room = rooms.get(c);
      if (m.code && !room) return send({ t: 'err', m: `No existe la sala ${c}` });
      if (!room) { if (rooms.size >= 20) return send({ t: 'err', m: 'Demasiadas salas abiertas' }); room = new Room(code()); room.lan = lan(); rooms.set(room.code, room); }
      me = room.join(String(m.name || '').replace(/[<>&"]/g, '').trim().slice(0, 14) || 'Jugador', send, m.color);
      if (!me) { room = null; send({ t: 'err', m: 'La sala está llena' }); } else me.ws = ws;
    } else if (m.t === 'ping') send({ t: 'pong', c: m.c });
    else if (room && me) room.message(me, m);
  });
  ws.on('close', () => { if (!room || !me || me.ws !== ws) return; const r = room, x = me, fuera = () => { r.leave(x); if (!r.humans().length) rooms.delete(r.code); }; if (!adios && r.state === 'play') { r.ausente(x); x.espera = setTimeout(fuera, 15000); } else fuera(); });
});
setInterval(() => { for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; c.ping(); } }, 8000);
let last = performance.now(), acc = 0;
setInterval(() => { const n = performance.now(); acc = Math.min(0.2, acc + (n - last) / 1000); last = n;
  while (acc >= 1 / 30) { acc -= 1 / 30; for (const r of rooms.values()) try { r.tick(); } catch (e) { console.error(e); } } }, 8);
for (const k of ['SIGTERM', 'SIGINT']) process.on(k, () => process.exit(0)); // en un contenedor, sin esto tarda en apagarse
srv.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `\n  El juego ya está abierto en otra ventana (puerto ${PORT} ocupado).\n` : e); process.exit(1); });
srv.listen(PORT, '0.0.0.0', () => { const l = lan();
  console.log(`\n  BATTLEmasonico en marcha. NO CIERRES ESTA VENTANA.\n\n  En este portátil:   http://localhost:${PORT}\n  En los demás:       ${l[0] || '(sin wifi)'}${l.length > 1 ? '\n  Si no va, prueba:   ' + l.slice(1).join('  ') : ''}\n`); });
