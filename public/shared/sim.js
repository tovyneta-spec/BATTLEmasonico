import { near, groundAt, raycast } from './map.js';
export const DT = 1 / 60, TICK = 30, R = 0.35, TALL = 1.7, EYE = 1.52, STEP = 0.45;
export const WEAP = {
  mano:  { n: 'Colleja', melee: 1, dmg: 22, cd: 0.45, range: 2.1, ammo: Infinity },
  tizas: { n: 'Lanzatizas', dmg: 8, cd: 0.11, v: 45, g: 0, spread: 0.03, ammo: 60, life: 1.2, auto: 1, col: 0xffffff, tip: 'Rápido y ligero' },
  grapa: { n: 'Grapadora', dmg: 17, cd: 0.25, v: 60, g: 0, spread: 0.01, ammo: 26, life: 1.2, auto: 1, col: 0xc9d2dc, tip: 'Precisa a media distancia' },
  globo: { n: 'Globos de agua', dmg: 48, cd: 0.85, v: 18, g: 14, spread: 0, ammo: 7, life: 3, splash: 3, col: 0x37a9f0, tip: 'Explota y salpica' },
  balon: { n: 'Balón', dmg: 50, cd: 1, v: 24, g: 12, spread: 0, ammo: 6, life: 2.6, bounce: 4, col: 0xf08a2c, tip: 'Rebota en las paredes' },
  extin: { n: 'Extintor', dmg: 6, cd: 0.07, v: 16, g: 0, spread: 0.13, ammo: 80, life: 0.4, auto: 1, slow: 1, col: 0xf4fbff, tip: 'Frena de cerca' },
  tira:  { n: 'Tirachinas', dmg: 58, cd: 1.25, v: 80, g: 4, spread: 0, ammo: 9, life: 2, zoom: 1, col: 0x7b5a3a, tip: 'Larga distancia, clic derecho apunta' }
};
export const GUNS = ['tizas', 'grapa', 'globo', 'balon', 'extin', 'tira'];
export const ITEMS = { bocata: { n: 'Bocadillo', tip: '+50 de vida' }, refresco: { n: 'Refresco', tip: 'Corres más 7 s' }, mochila: { n: 'Mochila', tip: '+50 de escudo' } };

export function newBody(x, z) { return { x, y: groundAt(x, z), z, vx: 0, vy: 0, vz: 0, g: 1, slow: 0, fast: 0 }; }
// Un paso de movimiento. Lo ejecutan igual el servidor y el navegador (predicción).
export function move(p, i, dt = DT) {
  const sp = (i.sp && i.mz > 0 ? 6.9 : 5.1) * (p.slow > 0 ? 0.55 : 1) * (p.fast > 0 ? 1.35 : 1);
  if (p.slow > 0) p.slow -= dt; if (p.fast > 0) p.fast -= dt;
  let l = Math.hypot(i.mx, i.mz); l = l > 1 ? l : 1;
  const s = Math.sin(i.yaw), c = Math.cos(i.yaw), wx = (i.mx * c - i.mz * s) / l * sp, wz = (-i.mx * s - i.mz * c) / l * sp;
  const k = 1 - Math.exp(-(p.g ? 13 : 3) * dt); p.vx += (wx - p.vx) * k; p.vz += (wz - p.vz) * k;
  if (i.j && p.g) { p.vy = 5.6; p.g = 0; }
  p.vy -= 16 * dt;
  const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
  if (groundAt(nx, p.z) <= p.y + STEP) p.x = nx; else p.vx = 0;
  if (groundAt(p.x, nz) <= p.y + STEP) p.z = nz; else p.vz = 0;
  for (let it = 0; it < 2; it++) for (const o of near(p.x, p.z)) {
    if (o.y1 <= p.y + STEP || o.y0 >= p.y + TALL) continue;
    const rx = p.x - o.x, rz = p.z - o.z, lx = rx * o.c + rz * o.s, lz = -rx * o.s + rz * o.c;
    const qx = Math.max(-o.hx, Math.min(o.hx, lx)), qz = Math.max(-o.hz, Math.min(o.hz, lz));
    let dx = lx - qx, dz = lz - qz, d = Math.hypot(dx, dz);
    if (d >= R) continue;
    if (d < 1e-6) { const ex = o.hx - Math.abs(lx), ez = o.hz - Math.abs(lz); if (ex < ez) { dx = Math.sign(lx) || 1; dz = 0; d = -ex; } else { dx = 0; dz = Math.sign(lz) || 1; d = -ez; } }
    else { dx /= d; dz /= d; }
    const m = R - d, ox = dx * o.c - dz * o.s, oz = dx * o.s + dz * o.c;
    p.x += ox * m; p.z += oz * m;
    const vn = p.vx * ox + p.vz * oz; if (vn < 0) { p.vx -= vn * ox; p.vz -= vn * oz; }
  }
  let g = groundAt(p.x, p.z);
  for (const o of near(p.x, p.z)) if (o.y1 <= p.y + STEP && o.y1 > g) {
    const rx = p.x - o.x, rz = p.z - o.z;
    if (Math.abs(rx * o.c + rz * o.s) < o.hx + 0.2 && Math.abs(-rx * o.s + rz * o.c) < o.hz + 0.2) g = o.y1;
  }
  p.y += p.vy * dt;
  if (p.y <= g || (p.g && p.vy <= 0 && p.y - g < STEP)) {
    if (g > p.y + 0.15) { p.vx *= 0.6; p.vz *= 0.6; }
    p.y = g; p.vy = 0; p.g = 1;
  } else p.g = 0;
}
// Avanza un proyectil. Devuelve 'fin' si choca o caduca
export function stepShot(b, dt) {
  const w = WEAP[b.w]; b.t += dt; if (b.t > w.life) return 'fin';
  b.vy -= w.g * dt; let left = dt;
  for (let n = 0; n < 3 && left > 0; n++) {
    const v = Math.hypot(b.vx, b.vy, b.vz), L = v * left; if (L < 1e-5) return null;
    const h = raycast(b.x, b.y, b.z, b.vx / v, b.vy / v, b.vz / v, L), t = h ? h.t / v : left;
    const e = h ? Math.max(0, t - 0.0005) : t; b.x += b.vx * e; b.y += b.vy * e; b.z += b.vz * e;
    if (!h) return null;
    if (!w.bounce || b.n++ >= w.bounce) { b.hx = h.nx; b.hy = h.ny; b.hz = h.nz; return 'fin'; }
    const d = 2 * (b.vx * h.nx + b.vy * h.ny + b.vz * h.nz);
    b.vx = (b.vx - d * h.nx) * 0.78; b.vy = (b.vy - d * h.ny) * 0.78; b.vz = (b.vz - d * h.nz) * 0.78;
    b.x += h.nx * 0.02; b.y += h.ny * 0.02; b.z += h.nz * 0.02; left -= t;
  }
  return null;
}
export const dirOf = (yaw, pitch) => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
