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
def paint():  # pintura con piel de naranja, roces y desconchones mínimos
    h = noise(.6, 40, 160) * .22 + noise(1.6, 2, 12) * .25; s = lines(70, 160, .9); g = noise(1.5, 1, 40)
    return gray(1 + g * .025 - s * .1), h - s * .7, .5 + g * .06 + s * .22
@layer
def concrete():  # hormigón visto con la huella del encofrado de tablas (12 tablas por paño)
    n = 12; r = np.floor(yy * n).astype(int); v = yy * n % 1; e = np.minimum(v, 1 - v); t = rng.standard_normal(n)[r]; o = rng.standard_normal(n)[r]
    grain = noise(1.1, 6, 480, .12, 1) * .5 + noise(1.3, 3, 200, .25, 1) * .5; end = np.zeros((G, G)); xs = rng.random(n)[r]; dx = np.abs(xx - xs); end = 1 - ss(.0008, .0028, np.minimum(dx, 1 - dx))
    seam = (1 - ss(.0, .05, e)) * (.6 + .4 * ss(-1, 1, noise(1.5, 2, 30))); pits = spots(520, 1.2, 7, .6); big = noise(2, 1, 9); fine = noise(.7, 60, 500); drip = np.clip(noise(1.4, 2, 90, 1, .1), 0, 3)
    c = gray(1 + t * .05 + big * .06 + grain * .035 + fine * .035 - seam * .16 - end * .18 - pits * .32 - drip * .035); c = tint(c, np.clip(big, 0, 2) * .3, 1.02, 1, .97)
    return c, o * .8 + grain * .9 + fine * .35 - seam * 3 - end * 2.5 - pits * 5 + big * .6, .86 + big * .03 - grain * .02 + pits * .08
@layer
def plaster():  # pared pintada con rodillo
    h = noise(.5, 30, 130) * .55 + noise(.4, 130, 420) * .25; g = noise(1.8, 1, 14); s = lines(26, 120, 1); d = spots(26, 2, 7)
    return gray(1 + g * .02 + noise(.6, 60, 400) * .012 - s * .06 - d * .05), h + g * .8 - d * 1.4, .8 + g * .035
@layer
def wood():  # chapa barnizada, veta a lo largo de X
    w = noise(1.8, 1, 10, .35, 1) * .035; ring = (yy + w) * 9 + noise(1.9, 1, 14, .2, 1) * .35; g = ring % 1; g = np.where(g < .82, g / .82, (1 - g) / .18)
    pore = np.clip(noise(.5, 60, 500, .05, 1) - .9, 0, 2); fib = noise(.9, 20, 500, .04, 1); b = noise(1.8, 1, 6)
    c = gray(1.06 - g * .2 + fib * .05 - pore * .14 + b * .06); c = tint(c, g, .98, .92, .84); return c, fib * .28 - pore * 1.1 - g * .3, .42 + pore * .16 + b * .03 + fib * .015
@layer
def steel():  # acero inoxidable cepillado
    f = noise(.35, 8, 500, .015, 1); g = noise(1.7, 1, 20); s = lines(60, 220, .8, .1); return gray(1 + f * .035 + g * .03 + s * .06), f * .22 + s * .4, .34 + f * .05 + g * .05 + s * .12
@layer
def leaf():  # seto: hojas superpuestas
    h = np.full((G, G), -9.); c = np.ones((G, G, 3)) * .22
    for i in range(3400):
        x, y, a, L = *rng.random(2) * G, rng.random() * 6.283, 17 + rng.random() * 15; W = L * .46; k = int(L) + 2; iy, ix = np.arange(int(y) - k, int(y) + k + 1), np.arange(int(x) - k, int(x) + k + 1)
        u = (ix[None] - x) * np.cos(a) + (iy[:, None] - y) * np.sin(a); v = -(ix[None] - x) * np.sin(a) + (iy[:, None] - y) * np.cos(a); wd = W * np.sqrt(np.clip(1 - (u / L) ** 2, 0, 1)) * (1 - .25 * u / L)
        z = i / 3400 * 9 + u / L * 2 * rng.standard_normal() + (1 - np.abs(v) / np.maximum(wd, .1)) * 2.2 - 2.2 * (np.abs(v) < 1.1); sub = np.ix_(iy % G, ix % G); m = (np.abs(v) < wd) & (z > h[sub]); b = .55 + .6 * i / 3400 + .18 * rng.standard_normal()
        col = np.array([1 + .25 * rng.random(), 1.03, .78 + .3 * rng.random()]) * max(b, .3); cc = c[sub]; cc[m] = col * (1 - .22 * (np.abs(v) < 1.1)[m][:, None]); c[sub] = cc; hh = h[sub]; hh[m] = z[m]; h[sub] = hh
    h = np.maximum(h, -3); return c, blur(h, .8) * 1.5, .62 - .1 * ss(0, 9, h)
@layer
def trunk():  # corteza de árbol
    d1, e, i = cells(150); r = noise(1.2, 3, 300, 1, .18); f = noise(.8, 40, 500, 1, .4); cr = 1 - ss(-.9, -.1, r); g = noise(1.8, 1, 8)
    return tint(gray(1 + r * .12 + f * .06 - cr * .35 + g * .08), np.clip(g, 0, 2) * .4, .95, 1, .95), r * 4 + f * .8 - cr * 3, .93 - r * .02
@layer
def glass():  # vidrio con ondulación y huellas muy leves
    s = np.clip(noise(1.5, 1, 30), 0, 3); return gray(1 + s * .03), noise(2.6, 1, 6) * 1.2, .07 + s * .05 + lines(20, 200, 1.5) * .1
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
    j, _ = grid(1, 1, .0075); g = noise(1.8, 1, 10); f = noise(.7, 40, 500); p = spots(260, 1, 4); return gray(1 + g * .055 + f * .045 - j * .42 - p * .25), g * .5 + f * .4 - j * 6 - p * 3, .72 + g * .05 + j * .2 + p * .1
@layer
def losa():  # losas de piedra al tresbolillo
    j, i = grid(2, 3, .005, .5); t = rng.standard_normal(6)[i]; g = noise(1.5, 2, 60); f = noise(.6, 60, 500); ch = spots(200, 2, 9, .8); return tint(gray(1 + t * .07 + g * .08 + f * .06 - j * .45 - ch * .12), np.clip(t, 0, 2) * .4, 1.03, 1, .95), t * .8 + g * 1.3 + f * .6 - j * 7 - ch * 2, .87 + g * .04
@layer
def sand():  # tierra del patio con chinas
    a = noise(1.3, 3, 300); f = noise(.3, 100, 510); st = spots(900, 2, 11, .8); d, e, i = cells(700); g = noise(2, 1, 6); return tint(gray(1 + a * .07 + f * .09 + g * .05 + st * (rng.random(700)[i] - .45) * .6), st, 1, .98, .96), a * 1.6 + f * .6 + st * 5, .95 - st * .1
@layer
def mulch():  # corteza triturada
    h = np.zeros((G, G)); c = np.ones((G, G, 3)) * .3
    for i in range(1900):
        x, y, a = *rng.random(2) * G, rng.random() * 6.283; L, W = 16 + rng.random() * 30, 6 + rng.random() * 9; k = int(L) + 3; iy, ix = np.arange(int(y) - k, int(y) + k + 1), np.arange(int(x) - k, int(x) + k + 1)
        u = (ix[None] - x) * np.cos(a) + (iy[:, None] - y) * np.sin(a); v = -(ix[None] - x) * np.sin(a) + (iy[:, None] - y) * np.cos(a); m = np.maximum(np.abs(u) / L, np.abs(v) / W) + .16 * np.sin(u * .5 + i) * .5 < .95
        z = i / 1900 * 16 + u / L * 3 * rng.standard_normal() + 2.5; col = np.array([1.06, .98 - .1 * rng.random(), .95 - .15 * rng.random()]) * (.62 + .5 * i / 1900 + .16 * rng.standard_normal()); sub = np.ix_(iy % G, ix % G)
        cc = c[sub]; cc[m] = np.maximum(col, .2) * (1 + .13 * np.sin(v * 1.7 + i))[m][:, None]; c[sub] = cc; hh = h[sub]; hh[m] = (z * np.ones_like(u))[m]; h[sub] = hh
    return c, blur(h, 1), .93 + 0 * h
@layer
def court():  # resina acrílica sobre asfalto
    d, e, i = cells(5200); ag = ss(0, .5, e); g = noise(1.7, 1, 14); s = lines(45, 260, 1.6); w = ss(.9, 2, noise(1.3, 3, 60)); return gray(1 + (ag - .5) * .09 + g * .045 + noise(.4, 90, 500) * .04 - s * .09 + w * .05), ag * 1.5 + noise(.4, 90, 500) * .3, .76 + g * .05 - s * .1
@layer
def vinyl():  # suelo deportivo del pabellón
    g = noise(1.8, 1, 12); s = lines(90, 260, 1.3, .8); f = noise(.4, 100, 500); return gray(1 + g * .02 + f * .018 - s * .1), f * .12 + g * .25, .27 + g * .04 + s * .3
@layer
def slab():  # losa clara de terraza y peldaños
    j, i = grid(2, 2, .004); t = rng.standard_normal(4)[i]; g = noise(1.6, 1, 50); f = noise(.5, 60, 500); p = spots(420, 1, 4); return gray(1 + t * .035 + g * .05 + f * .04 - j * .34 - p * .2), t * .4 + g * .6 + f * .45 - j * 5 - p * 2.5, .8 + g * .04
@layer
def cloth():  # tela
    n = 64; a, b = np.sin(2 * np.pi * n * xx), np.sin(2 * np.pi * n * yy); w = np.where((np.floor(xx * n) + np.floor(yy * n)) % 2 > 0, np.abs(a), np.abs(b)); g = noise(1.7, 1, 12); return gray(.93 + w * .12 + g * .03), w * 2 + g * 1.5, .92 - w * .05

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
        L = np.array([.5, -.55, .67]); W = Image.new('RGB', (6 * 400, 3 * 400))
        for i, k in enumerate(M): n = Nn[i][0] / 127.5 - 1; d = np.clip(n @ L, 0, 1)[..., None] / .67; im = np.clip(A[i][0][..., :3] * d, 0, 255).astype(np.uint8); W.paste(Image.fromarray(im).resize((396, 396)), (i % 6 * 400, i // 6 * 400))
        W.save(prev + '/tex.png')
