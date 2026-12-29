"""Genera las texturas PBR del juego (no hace falta para jugar).
Uso: pip install numpy pillow && python3 herramientas/texturas.py [carpeta de vistas previas]
Salida en public/tex: a.bin (BC3: alfa = luminosidad, verde = rugosidad, rojo y azul = matiz; así la luminosidad conserva 8 bits y no salen manchas), n.bin (BC5: normales) y a.webp, r.webp, n.webp para equipos sin compresión.
El color se guarda como variación alrededor de un gris medio: el tono de cada superficie lo pone el mapa. La oclusión va multiplicada en el color."""
import sys, io, os
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
from PIL import Image
G, N = 1024, 512
rng = np.random.default_rng(7)
fy, fx = np.meshgrid(np.fft.fftfreq(G) * G, np.fft.fftfreq(G) * G, indexing='ij')
yy, xx = np.meshgrid((np.arange(G) + .5) / G, (np.arange(G) + .5) / G, indexing='ij')

def norm(a): a = a - a.min(); return a / a.max()
def noise(beta=1.6, lo=1, hi=400, ax=1, ay=1):
    """Ruido fractal periódico de media 0 y desviación 1; ax < ay alarga la forma a lo largo de X"""
    f = np.hypot(fx * ay, fy * ax); amp = np.where((f >= lo) & (f <= hi), np.maximum(f, 1e-3) ** -beta, 0); amp[0, 0] = 0
    r = np.fft.ifft2(np.fft.fft2(rng.standard_normal((G, G))) * amp).real; return r / r.std()
def blur(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s / G) ** 2 * (fx ** 2 + fy ** 2))).real
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def spots(n, r0, r1, soft=.5):
    """Manchas redondas repetibles"""
    o = np.zeros((G, G))
    for x, y, r in zip(rng.random(n) * G, rng.random(n) * G, r0 + (r1 - r0) * rng.random(n) ** 3):
        k = int(r) + 2; iy, ix = np.arange(int(y) - k, int(y) + k + 1), np.arange(int(x) - k, int(x) + k + 1)
        d = np.hypot(ix[None] + .5 - x, iy[:, None] + .5 - y) / r; sub = np.ix_(iy % G, ix % G); o[sub] = np.maximum(o[sub], 1 - ss(1 - soft, 1, d))
    return o
def cells(n):
    """Voronoi repetible: distancia al punto, distancia al borde e índice"""
    P = rng.random((n, 2)) * G; d1 = np.full((G, G), 9e3); d2 = d1.copy(); idx = np.zeros((G, G), int); k = int(3.2 * G / np.sqrt(n)) + 2
    for i, (x, y) in enumerate(P):
        iy, ix = np.arange(int(y) - k, int(y) + k + 1), np.arange(int(x) - k, int(x) + k + 1); s = np.ix_(iy % G, ix % G); d = np.hypot(ix[None] + .5 - x, iy[:, None] + .5 - y)
        a, b = d1[s], d2[s]; m = d < a; d2[s] = np.where(m, a, np.minimum(b, d)); d1[s] = np.where(m, d, a); w = idx[s]; w[m] = i; idx[s] = w
    d1, d2 = d1 / G, np.minimum(d2, d1 + G / np.sqrt(n)) / G
    q = np.sqrt(n); return d1 * q, (d2 - d1) * q, idx
def lines(n, L, w, wob=.3):
    """Rayas y arañazos finos"""
    o = np.zeros((G, G))
    for _ in range(n):
        x, y, a, k = *rng.random(2) * G, rng.random() * 6.283, int(L * (.3 + rng.random())); s = np.arange(k); a = a + np.cumsum(rng.standard_normal(k)) * wob / 60
        px, py = (x + np.cumsum(np.cos(a))).astype(int) % G, (y + np.cumsum(np.sin(a))).astype(int) % G; o[py, px] = np.maximum(o[py, px], np.sin(np.pi * s / k) * (.4 + .6 * rng.random()))
    return np.clip(blur(o, w) * w * 2.5, 0, 1)
def gray(v): return np.repeat(np.asarray(v)[..., None], 3, 2) * np.ones((G, G, 1))
def tint(c, t, *rgb): return c * (1 + t[..., None] * (np.array(rgb) - 1))
def grid(nx, ny, w, off=0):
    """Juntas rectas: 1 en la junta"""
    r = np.floor(yy * ny); x = (xx * nx + off * r) % 1; y = yy * ny % 1; ex, ey = np.minimum(x, 1 - x) / nx, np.minimum(y, 1 - y) / ny
    return 1 - ss(w * .45, w, np.minimum(ex, ey)), (np.floor(xx * nx + off * r) % nx + nx * r).astype(int)

M = {}  # nombre: (color, altura en px, rugosidad)
def layer(f): M[f.__name__] = f; return f
def make(k):
    global rng
    rng = np.random.default_rng([ord(x) for x in k]); c, h, r = M[k]()
    ao = np.clip(1 + np.minimum(h - blur(h, 9), 0) * .035, .5, 1); c = np.clip(c, .02, None) * ao[..., None]; c = c / c.mean() * .214  # gris medio lineal
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; n = np.dstack([-dx, -dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    c, n, r = half(c), half(n), half(np.clip(r, .04, 1)); ma, mn = [], []
    while True:
        ln = np.linalg.norm(n, axis=2); rr = np.clip(np.sqrt(r ** 2 + np.clip(1 - ln, 0, 1) * .55), .04, 1)  # las normales que se pierden al reducir pasan a rugosidad
        a8 = np.dstack([lin2s(np.clip(c, 0, 1)), rr]); n8 = n / ln[..., None] * .5 + .5; ma.append((a8 * 255 + .5).astype(np.uint8)); mn.append((n8 * 255 + .5).astype(np.uint8))
        if len(c) == 1: return ma, mn
        c, n, r = half(c), half(n), half(r)
lin2s = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
half = lambda a: (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4

@layer
def paint():  # pintura esmaltada: rodillo fino, zonas más gastadas, roces y algún desconchón
    h = noise(.7, 40, 160) * .18 + noise(1.6, 2, 12) * .25; s = lines(60, 160, .9); g = noise(1.6, 1, 30); d = spots(14, 1.5, 6, .3); gas = ss(.7, 2, noise(1.4, 2, 40))
    return gray(1 + g * .03 - gas * .045 - s * .08 - d * .28), h - s * .5 - d * 2, .46 + g * .05 + gas * .16 + s * .18 + d * .3
@layer
def concrete():  # hormigón visto con la huella del encofrado de tablas (12 tablas por paño)
    n = 12; r = np.floor(yy * n).astype(int); v = yy * n % 1; e = np.minimum(v, 1 - v); t = rng.standard_normal(n)[r]; o = rng.standard_normal(n)[r]
    grain = noise(1.1, 6, 480, .12, 1) * .5 + noise(1.3, 3, 200, .25, 1) * .5; xs = rng.random(n)[r]; dx = np.abs(xx - xs); end = 1 - ss(.0008, .0028, np.minimum(dx, 1 - dx))
    seam = (1 - ss(.0, .05, e)) * (.55 + .45 * ss(-1, 1, noise(1.5, 2, 30))); pits = spots(300, 1.2, 5, .6) + spots(34, 5, 10, .7) * .8; big = noise(1.9, 2, 12); fine = noise(.7, 60, 500); drip = np.clip(noise(1.4, 3, 90, 1, .1), 0, 3)
    lech = ss(.5, 1.8, noise(1.5, 3, 60, .5, 1)); fin = np.where(v < .5, 1, 0) * seam  # lechada más clara y lisa; rebaba en un lado de cada junta
    c = gray(1 + t * .06 + big * .035 + grain * .04 + fine * .03 + lech * .06 - seam * .15 - end * .16 - pits * .34 - drip * .045 + fin * .06); c = tint(c, np.clip(big, 0, 2) * .3, 1.02, 1, .97)
    return c, o * 1.1 + grain * .95 + fine * .25 - seam * 3 + fin * 4 - end * 2.5 - pits * 5 + big * .5, .86 + big * .03 - grain * .03 - lech * .14 + pits * .08
@layer
def plaster():  # pared pintada con rodillo, con parches repasados
    h = noise(.5, 30, 130) * .5 + noise(.4, 130, 420) * .2; g = noise(1.7, 2, 14); s = lines(20, 120, 1); d = spots(20, 2, 6); par = ss(.6, 1.2, noise(1.9, 2, 10))
    return gray(1 + g * .02 + par * .022 + noise(.6, 60, 400) * .014 - s * .05 - d * .06), h + g * .7 + par * .6 - d * 1.4, .80 + g * .03 - par * .07
@layer
def wood():  # chapa barnizada: veta alargada a lo largo de X, anillos finos de ancho irregular y algún nudo
    w = noise(2.1, 1, 8, .16, 1) * .016 + noise(1.6, 2, 30, .1, 1) * .0025; k = np.zeros((G, G))
    for x, y, a in ((.23, .31, .016), (.71, .77, .012)): dx = (xx - x + .5) % 1 - .5; dy = (yy - y + .5) % 1 - .5; q = np.exp(-(dx / .075) ** 2 - (dy / .028) ** 2); w = w + a * np.sign(dy) * q; k = np.maximum(k, np.exp(-(dx / .017) ** 2 - (dy / .009) ** 2))
    y = yy + w; ring = y * 17 + .9 * np.sin(2 * np.pi * y * 2) + .5 * np.sin(2 * np.pi * y * 5 + 1); g = ring % 1; g = np.where(g < .86, (g / .86) ** 2.2, (1 - g) / .14)
    am = .55 + .45 * ss(-1, 1, noise(1.6, 1, 9, .3, 1)); fib = noise(.8, 30, 500, .03, 1); pore = np.clip(noise(.45, 70, 500, .045, 1) - 1.05, 0, 2); b = noise(1.8, 1, 6, .4, 1); roce = lines(16, 130, .9, .1)
    c = gray(1.05 - g * am * .20 + fib * .045 - pore * .13 + b * .05 - k * .42 + roce * .05); c = tint(c, np.clip(g * am + k, 0, 1), .99, .93, .85); return c, fib * .2 - pore * .9 - g * am * .25, .40 + pore * .14 + b * .035 + g * am * .07 + roce * .15
@layer
def steel():  # acero inoxidable cepillado, con velo de uso
    f = noise(.35, 8, 500, .012, 1); g = noise(1.7, 1, 16); s = lines(40, 200, .8, .1); velo = ss(.4, 1.8, noise(1.6, 2, 24)); return gray(1 + f * .045 + g * .02 + s * .05 - velo * .03), f * .16 + s * .3, .33 + f * .05 + g * .03 + velo * .1 + s * .1
@layer
def leaf():  # seto: hojas superpuestas
    h = np.full((G, G), -9.); c = np.ones((G, G, 3)) * .24; mata = noise(1.9, 3, 9)  # las hojas se agrupan en matas claras y oscuras
    for i in range(2500):
        x, y, a, L = *rng.random(2) * G, rng.random() * 6.283, 21 + rng.random() * 17; W = L * .46; k = int(L) + 2; iy, ix = np.arange(int(y) - k, int(y) + k + 1), np.arange(int(x) - k, int(x) + k + 1)
        u = (ix[None] - x) * np.cos(a) + (iy[:, None] - y) * np.sin(a); v = -(ix[None] - x) * np.sin(a) + (iy[:, None] - y) * np.cos(a); wd = W * np.sqrt(np.clip(1 - (u / L) ** 2, 0, 1)) * (1 - .25 * u / L)
        z = i / 2500 * 9 + u / L * 2 * rng.standard_normal() + (1 - np.abs(v) / np.maximum(wd, .1)) * 2.2 - 2.2 * (np.abs(v) < 1.1); sub = np.ix_(iy % G, ix % G); m = (np.abs(v) < wd) & (z > h[sub]); b = .55 + .6 * i / 2500 + .12 * rng.standard_normal() + .13 * mata[int(y) % G, int(x) % G]
        col = np.array([1 + .25 * rng.random(), 1.03, .78 + .3 * rng.random()]) * max(b, .3); cc = c[sub]; cc[m] = col * (1 - .22 * (np.abs(v) < 1.1)[m][:, None]); c[sub] = cc; hh = h[sub]; hh[m] = z[m]; h[sub] = hh
    h = np.maximum(h, -3); c = c * .9 + .1 * c.mean(); return c, blur(h, 1.1) * 1.4 + mata * 4, .62 - .1 * ss(0, 9, h)
@layer
def trunk():  # corteza en placas alargadas con grietas profundas
    r = noise(1.2, 3, 300, 1, .16); f = noise(.8, 40, 500, 1, .35); cr = 1 - ss(-1, -.15, r); g = noise(1.8, 1, 8); pl = ss(.2, 1.4, r); q = noise(1.1, 4, 60, 1, .4)
    c = tint(gray(1 + r * .10 + f * .07 - cr * .42 + g * .06 + pl * .12 + q * .05), np.clip(g, 0, 2) * .4, .95, 1, .95); return tint(c, cr, 1.06, .96, .88), r * 3.6 + f * .8 - cr * 4 + pl * 1.2, .92 - pl * .1
@layer
def glass():  # vidrio con ondulación y polvo muy leves
    s = np.clip(noise(1.5, 1, 30), 0, 3); return gray(1 + s * .03), noise(2.6, 1, 5) * .7, .035 + s * .035 + lines(14, 180, 1.5) * .08
@layer
def teja():  # teja árabe: 10 canales por 6 hiladas
    nx, ny = 10, 6; r = np.floor(yy * ny).astype(int); u = xx * nx % 1; v = yy * ny % 1; k = np.floor(xx * nx).astype(int); cov = u < .62; p = np.where(cov, u / .62, (u - .62) / .38); prof = np.sin(np.pi * p)
    q = rng.standard_normal((ny, nx, 3))[r, k]; h = np.where(cov, 7 + 26 * prof, 7 - 12 * prof) + (1 - v) * 11 + q[..., 0] * 1.5; lip = 1 - ss(0, .09, v); l2 = noise(1.4, 3, 200); lich = .7 * ss(1.2, 2, noise(1.3, 4, 300)); g = noise(1.9, 1, 6)
    c = gray((1 + q[..., 1] * .13 + l2 * .06 + g * .07) * np.where(cov, .78 + .3 * prof, .5 - .18 * prof) * (1 - .3 * ss(.86, 1, v))); c = tint(c, np.clip(q[..., 2], 0, 2) * .5, 1.12, 1.02, .85); c = c * (1 - .55 * lich[..., None]) + .55 * lich[..., None] * np.array([.8, 1.0, 1.05])
    return c, blur(h + l2 * .6, 1.2) * .8, .84 + l2 * .03 + lich * .08
@layer
def terrazzo():  # suelo continuo pulido
    d, e, i = cells(2600); b = rng.random(2600)[i]; chip = (b > .62) * ss(.08, .25, e); g = noise(1.7, 1, 12); j, _ = grid(1, 1, .0028); fine = noise(.5, 80, 500); s = lines(50, 200, .9)
    return gray(1 + chip * (rng.random(2600)[i] - .55) * .34 + g * .025 + fine * .025 - j * .3 - s * .035), -j * 3 + fine * .06 - s * .2, .33 + g * .05 + (1 - chip) * .05 + s * .15 + j * .4
@layer
def baldosa():  # cuadrado de hormigón, todos del mismo color
    j, _ = grid(1, 1, .0065); g = noise(1.5, 3, 60); f = noise(.7, 40, 500); p = spots(300, 1, 3.5); d, e, i = cells(3000); ar = (rng.random(3000)[i] - .5) * ss(.05, .3, e); lx = np.minimum(np.minimum(xx, 1 - xx), np.minimum(yy, 1 - yy)); bor = 1 - ss(0, .035, lx)
    return gray(1 + g * .028 + f * .035 + ar * .11 - j * .40 - bor * .05 - p * .2), g * .35 + f * .35 - j * 6 - bor * 1.6 - p * 2.6, .70 + g * .03 + ar * .06 + j * .2 + p * .1
@layer
def losa():  # losas de piedra al tresbolillo
    j, i = grid(2, 3, .005, .5); t = rng.standard_normal(6)[i]; g = noise(1.5, 2, 60); f = noise(.6, 60, 500); ch = spots(200, 2, 9, .8); return tint(gray(1 + t * .07 + g * .08 + f * .06 - j * .45 - ch * .12), np.clip(t, 0, 2) * .4, 1.03, 1, .95), t * .8 + g * 1.3 + f * .6 - j * 7 - ch * 2, .87 + g * .04
@layer
def sand():  # tierra compactada del patio: grano fino, chinas sueltas y ondulación pisada
    a = noise(1.4, 4, 120); f = noise(.35, 90, 510); p1 = spots(1500, 1.5, 5, .7); p2 = spots(110, 4, 10, .7); d, e, i = cells(900); q = rng.random(900)[i]; on = noise(2, 3, 14)
    c = gray(1 + a * .055 + f * .075 + on * .03 + p1 * (q - .55) * .38 + p2 * (q - .4) * .5); return tint(c, np.clip(p1 + p2, 0, 1), 1, .985, .965), a * 1.1 + f * .5 + on * 2.4 + p1 * 1.8 + p2 * 5, .94 - p2 * .14 - p1 * .05
@layer
def mulch():  # corteza triturada
    h = np.zeros((G, G)); c = np.ones((G, G, 3)) * .3
    for i in range(1900):
        x, y, a = *rng.random(2) * G, rng.random() * 6.283; L, W = 16 + rng.random() * 30, 6 + rng.random() * 9; k = int(L) + 3; iy, ix = np.arange(int(y) - k, int(y) + k + 1), np.arange(int(x) - k, int(x) + k + 1)
        u = (ix[None] - x) * np.cos(a) + (iy[:, None] - y) * np.sin(a); v = -(ix[None] - x) * np.sin(a) + (iy[:, None] - y) * np.cos(a); m = np.maximum(np.abs(u) / L, np.abs(v) / W) + .16 * np.sin(u * .5 + i) * .5 < .95
        z = i / 1900 * 16 + u / L * 3 * rng.standard_normal() + 2.5; col = np.array([1.06, .98 - .1 * rng.random(), .95 - .15 * rng.random()]) * (.74 + .36 * i / 1900 + .11 * rng.standard_normal()); sub = np.ix_(iy % G, ix % G)
        cc = c[sub]; cc[m] = np.maximum(col, .2) * (1 + .13 * np.sin(v * 1.7 + i))[m][:, None]; c[sub] = cc; hh = h[sub]; hh[m] = (z * np.ones_like(u))[m]; h[sub] = hh
    c = c * .86 + .14 * c.mean(); return c, blur(h, 1.4) * .85, .93 + 0 * h
@layer
def court():  # resina acrílica sobre asfalto: árido fino que asoma, sin grietas
    d, e, i = cells(9000); q = rng.random(9000)[i]; ag = ss(.75, .15, d) * (.35 + .65 * q); f = noise(.4, 90, 500); g = noise(1.7, 2, 14); s = lines(22, 240, 1.6); w = ss(1.1, 2.2, noise(1.3, 3, 60))
    return gray(1 + (ag - .4) * .07 + g * .025 + f * .03 - s * .05 + w * .05 * q), ag * 1.5 + f * .3, .78 + g * .04 - ag * .07 - w * .06
@layer
def vinyl():  # suelo deportivo del pabellón
    g = noise(1.8, 1, 12); s = lines(90, 260, 1.3, .8); f = noise(.4, 100, 500); return gray(1 + g * .02 + f * .018 - s * .1), f * .12 + g * .25, .27 + g * .04 + s * .3
@layer
def slab():  # losa clara de terraza y peldaños
    j, i = grid(2, 2, .004); t = rng.standard_normal(4)[i]; g = noise(1.6, 1, 50); f = noise(.5, 60, 500); p = spots(420, 1, 4); return gray(1 + t * .035 + g * .05 + f * .04 - j * .34 - p * .2), t * .4 + g * .6 + f * .45 - j * 5 - p * 2.5, .8 + g * .04
@layer
def cloth():  # tela
    n = 64; a, b = np.sin(2 * np.pi * n * xx), np.sin(2 * np.pi * n * yy); w = np.where((np.floor(xx * n) + np.floor(yy * n)) % 2 > 0, np.abs(a), np.abs(b)); g = noise(1.7, 1, 12); return gray(.93 + w * .12 + g * .03), w * 2 + g * 1.5, .92 - w * .05
@layer
def grano():  # microdetalle mineral para verse de cerca (hormigón, piedra, tierra, pintura)
    f = noise(.55, 24, 500); m = noise(1.2, 6, 120); p = spots(420, 1.5, 7, .6); d, e, i = cells(1600); q = (rng.random(1600)[i] - .5) * ss(.05, .35, e); return gray(1 + f * .06 + m * .05 + q * .14 - p * .28), f * .8 + m * .9 + q * 2 - p * 4.5, .8 + 0 * f
@layer
def fibra():  # microdetalle de fibra a lo largo de X (madera y metal cepillado)
    f = noise(.6, 16, 500, .03, 1); p = np.clip(noise(.5, 40, 400, .04, 1) - 1, 0, 2); return gray(1 + f * .07 - p * .2), f * .55 - p * 2, .5 + 0 * f

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'tex'); os.makedirs(out, exist_ok=True); prev = sys.argv[1] if len(sys.argv) > 1 else None
    from multiprocessing import Pool
    with Pool() as P: Q = P.map(make, M, 1)
    A, Nn = [q[0] for q in Q], [q[1] for q in Q]
    s2l = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
    def pack(a):
        c = s2l(a[..., :3] / 255); g = np.maximum(c[..., 1], 1e-3); q = lambda k: (lambda d: np.clip((1 + np.sign(d) * np.maximum(np.abs(d) - .05, 0)) * 132, 0, 255))(c[..., k] / g - 1)  # los grises quedan neutros: BC3 solo tiene 5 bits de matiz
        return np.dstack([q(0), a[..., 3], q(2), np.sqrt(g) * 255]).round().astype(np.uint8)
    def bc(img, mode, fmt):
        s = img.shape[0]; p = max(4, s); img = np.tile(img, (p // s, p // s, 1)); b = io.BytesIO(); Image.fromarray(img, mode).save(b, 'DDS', pixel_format=fmt); return b.getvalue()[-(p * p):]
    for f, S, mode, fmt in (('a', A, 'RGBA', 'DXT5'), ('n', Nn, 'RGB', 'BC5')):  # por nivel y, dentro, por capa
        with open(f'{out}/{f}.bin', 'wb') as o:
            for l in range(len(S[0])):
                for s in S: o.write(bc(pack(s[l]) if f == 'a' else s[l], mode, fmt))
    Image.fromarray(np.vstack([m[0][..., :3] for m in A])).save(f'{out}/a.webp', quality=86, method=6); Image.fromarray(np.vstack([m[0][..., 3] for m in A])).save(f'{out}/r.webp', quality=80, method=6); Image.fromarray(np.vstack([m[0] for m in Nn])).save(f'{out}/n.webp', quality=88, method=6)
    print(list(M))
    if prev:
        L = np.array([.5, -.55, .67]); W = Image.new('RGB', (6 * 400, 4 * 400))
        for i, k in enumerate(M): n = Nn[i][0] / 127.5 - 1; d = np.clip(n @ L, 0, 1)[..., None] / .67; im = np.clip(A[i][0][..., :3] * d, 0, 255).astype(np.uint8); W.paste(Image.fromarray(im).resize((396, 396)), (i % 6 * 400, i // 6 * 400))
        W.save(prev + '/tex.png')
