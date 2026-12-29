// BATTLEmasonico: servidor de salas para la wifi de casa. Uso: node servidor.js
import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { WebSocketServer } from './lib/ws/wrapper.mjs';
import { Room, FREEZE } from './partida.js';
const PORT = +process.env.PORT || 3000, ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain', '.webp': 'image/webp' };
export function lan() {
  const r = []; for (const [n, l] of Object.entries(os.networkInterfaces())) for (const i of l) if (i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254'))
    r.push([(/virtual|vmware|vethernet|wsl|docker|tailscale|vpn/i.test(n) ? 5 : 0) + (i.address.startsWith('192.168.') ? 0 : 1), i.address]);
  return r.sort((a, b) => a[0] - b[0]).map(x => `http://${x[1]}:${PORT}`);
}
const srv = http.createServer((q, s) => {
  let u; try { u = decodeURIComponent(q.url.split('?')[0]); } catch { s.writeHead(400); return s.end(); }
  const f = path.normalize(path.join(ROOT, u === '/' ? 'index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { s.writeHead(403); return s.end(); }
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end('No existe'); } s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', ...(f.endsWith('.gz') && { 'Content-Encoding': 'gzip' }), 'Cache-Control': u.startsWith('/tex/') ? 'max-age=604800' : 'no-cache' }); s.end(d); });
});
const rooms = new Map(), wss = new WebSocketServer({ server: srv, maxPayload: 16384 });
const code = () => { let c; do c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random() * 24 | 0]).join(''); while (rooms.has(c)); return c; };
wss.on('connection', ws => {
  ws.on('error', () => {}); let room = null, me = null; ws.alive = true; ws.on('pong', () => ws.alive = true);
  const send = m => ws.readyState === 1 && ws.send(JSON.stringify(m));
  ws.on('message', d => {
    let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !room) {
      const c = String(m.code || '').toUpperCase().slice(0, 4); room = rooms.get(c);
      if (m.code && !room) return send({ t: 'err', m: `No existe la sala ${c}` });
      if (!room) { if (rooms.size >= 20) return send({ t: 'err', m: 'Demasiadas salas abiertas' }); room = new Room(code()); room.lan = lan(); rooms.set(room.code, room); }
      me = room.join(String(m.name || '').replace(/[<>&"]/g, '').trim().slice(0, 14) || 'Jugador', send);
      if (!me) { room = null; send({ t: 'err', m: 'La sala está llena' }); }
    } else if (m.t === 'ping') send({ t: 'pong', c: m.c });
    else if (room && me) room.message(me, m);
  });
  ws.on('close', () => { if (room && me) { room.leave(me); if (!room.humans().length) rooms.delete(room.code); } });
});
setInterval(() => { for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; c.ping(); } }, 8000);
let last = performance.now(), acc = 0;
setInterval(() => { const n = performance.now(); acc = Math.min(0.2, acc + (n - last) / 1000); last = n;
  while (acc >= 1 / 30) { acc -= 1 / 30; for (const r of rooms.values()) try { r.tick(); } catch (e) { console.error(e); } } }, 8);
srv.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `\n  El juego ya está abierto en otra ventana (puerto ${PORT} ocupado).\n` : e); process.exit(1); });
srv.listen(PORT, '0.0.0.0', () => { const l = lan();
  console.log(`\n  BATTLEmasonico en marcha. NO CIERRES ESTA VENTANA.\n\n  En este portátil:   http://localhost:${PORT}\n  En los demás:       ${l[0] || '(sin wifi)'}${l.length > 1 ? '\n  Si no va, prueba:   ' + l.slice(1).join('  ') : ''}\n`); });
