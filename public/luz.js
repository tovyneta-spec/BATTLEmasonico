// Luz del juego: sol, cielo, rejilla 3D de luz indirecta precalculada (tex/luz.bin.gz, la genera herramientas/luz.mjs), sombras y reflejos.
import * as T from './vendor/three.js';
// Rejilla: 35 cm en planta; en altura, capas cada 50 cm hasta el techo de la planta baja y cada metro por encima
export const G3 = { x: -56, z: -53, d: .35, nx: 372, nz: 292, ny: 23, y0: -2.28, k: 12, dy: 1, max: 2 }; // la luz se guarda como (L/max)^0,4 y se lee al cuadrado: abre las zonas oscuras sin tocar las claras
export const alturaCapa = i => i <= G3.k ? G3.y0 + i * .5 : G3.y0 + G3.k * .5 + (i - G3.k) * G3.dy;
const capaDe = y => { const c = G3.y0 + G3.k * .5; return y < c ? (y - G3.y0) / .5 : G3.k + (y - c) / G3.dy; };
// Radiancias en unidades del juego: una superficie blanca con luz 1 devuelve 1
// directa: parte de la fuerza que llega como luz directa en pantalla; la rejilla usa la fuerza entera y así las sombras conservan detalle
export const SOL = { pos: [38, 62, 46], color: 0xfff1dc, fuerza: 2.3, directa: .87 }, HORIZONTE = [.60, .74, .86];
export function cielo(x, y, z) { const t = Math.pow(Math.max(y, 0), .5), c = [.17, .35, .72]; return HORIZONTE.map((h, i) => (h + (c[i] - h) * t) * .95); }

export const UL = { tG: { value: null }, tH: { value: null }, tS: { value: null }, mS: { value: new T.Matrix4() }, uM: { value: new T.Vector3() }, cF: { value: null }, cD: { value: null }, tT: { value: null }, mT: { value: new T.Matrix4() }, uT: { value: 0 }, uC: { value: 0 }, uG: { value: 0 } };
export const VL = 'varying vec3 vW;\nvarying vec3 vN;\n', VL2 = '\nvec4 wL = modelMatrix * vec4(transformed, 1.); vW = wL.xyz; vN = mat3(modelMatrix) * normal;';
const f = n => Number.isInteger(n) ? n + '.' : '' + n;
export const FL = `varying vec3 vW;
varying vec3 vN;
uniform mediump sampler3D tG;
uniform mediump sampler3D tH;
uniform highp sampler2DShadow tS;
uniform highp mat4 mS;
uniform highp vec3 uM;
uniform mediump samplerCube cF;
uniform mediump samplerCube cD;
uniform highp sampler2DShadow tT;
uniform highp mat4 mT;
uniform float uT;
uniform float uC;
uniform float uG;
vec3 rejilla(vec3 p) { float y = p.y < ${f(alturaCapa(G3.k))} ? (p.y - ${f(G3.y0)}) * 2. : ${f(G3.k)} + (p.y - ${f(alturaCapa(G3.k))}) / ${f(G3.dy)}; return vec3((p.x - ${f(G3.x)}) / ${f(G3.nx * G3.d)}, (y + .5) / ${f(G3.ny)}, (p.z - ${f(G3.z)}) / ${f(G3.nz * G3.d)}); }
float sombra1(vec3 q) { return textureLod(tS, q, 0.); }
float sombra2(vec3 q) { vec2 p = vec2(.8, .5) / vec2(textureSize(tS, 0)); return .5 * (sombra1(q + vec3(p, 0.)) + sombra1(q - vec3(p, 0.))); }
vec3 enSombra(vec3 g) { return (mS * vec4(vW + g * .07, 1.)).xyz - vec3(0., 0., .0003); }
// Cuatro lecturas bastan a pleno sol o a plena sombra; en el borde, rejilla continua de nueve: penumbra estable de unos 25 cm
float penumbra(vec3 q) {
  vec2 px = 1. / vec2(textureSize(tS, 0)), r = clamp(uM.xy * .09, px, px * 1.6); float s = 0.;
  for (int i = 0; i < 2; i++) { vec2 o = r * vec2(1., i == 0 ? 1. : -1.); s += sombra1(q + vec3(o, 0.)) + sombra1(q - vec3(o, 0.)); } if (s < .001) return 0.; if (s > 3.999) return 1.;
  s += 2. * (sombra1(q + vec3(r.x, 0., 0.)) + sombra1(q - vec3(r.x, 0., 0.)) + sombra1(q + vec3(0., r.y, 0.)) + sombra1(q - vec3(0., r.y, 0.))) + 4. * sombra1(q); return s / 16.;
}
// Oclusión de contacto: qué muebles y bancos tapan la luz que cae de arriba
float contacto(vec3 p, vec3 n) {
  if (uT < .5 || p.y > 2.6 || n.y < .3) return 1.; vec3 q = (mT * vec4(p + n * .05, 1.)).xyz; if (q.x < .01 || q.y < .01 || q.x > .99 || q.y > .99) return 1.; float r = .0017, s = 0.;
  s += textureLod(tT, q + vec3(r, r * .4, 0.), 0.) + textureLod(tT, q + vec3(-r * .4, r, 0.), 0.) + textureLod(tT, q + vec3(-r, -r * .4, 0.), 0.) + textureLod(tT, q + vec3(r * .4, -r, 0.), 0.) + textureLod(tT, q + vec3(r * .3, r * .2, 0.), 0.);
  return mix(1., s * .2, .25 + .4 * max(n.y, 0.));
}
bool fuera(vec3 q) { return q.x < .002 || q.y < .002 || q.x > .998 || q.y > .998 || q.z > 1.; }
`;
// Etalonado: ACES y, encima, medios algo más limpios, sombras un punto frías y luces un punto cálidas. El tramado evita bandas en cielo y paredes
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMapping(color); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, .96 + .08 * smoothstep(.0, .3, l) * (1. - smoothstep(.5, 1., l)));
  c *= mix(vec3(.975, .995, 1.04), vec3(1.015, 1., .975), smoothstep(.02, .6, l)); c += .0035 * (1. - smoothstep(0., .12, l));
  return clamp(c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .004 * sqrt(l + .01), 0., 1.); }`);
const cubo = n => { const c = new T.WebGLCubeRenderTarget(n, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); return c; };
let sol, alfa = null, expo = 1.15;
export function luces(scene) {
  sol = new T.DirectionalLight(SOL.color, SOL.fuerza * SOL.directa * Math.PI); sol.position.set(...SOL.pos); sol.castShadow = true; const s = sol.shadow, c = s.camera; s.autoUpdate = false; s.needsUpdate = true; s.bias = 0;
  // El encuadre se ajusta al mapa jugable para aprovechar toda la resolución
  sol.updateMatrixWorld(); c.position.copy(sol.position); c.lookAt(0, 0, 0); c.updateMatrixWorld(); const v = new T.Vector3(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const x of [-60, 77]) for (const y of [-2.5, 16]) for (const z of [-54, 74]) { v.set(x, y, z).applyMatrix4(c.matrixWorldInverse); [v.x, v.y, v.z].forEach((q, i) => { lo[i] = Math.min(lo[i], q); hi[i] = Math.max(hi[i], q); }); }
  Object.assign(c, { left: lo[0], right: hi[0], bottom: lo[1], top: hi[1], near: -hi[2] - 5, far: -lo[2] + 5 }); c.updateProjectionMatrix(); UL.uM.value.set(1 / (c.right - c.left), 1 / (c.top - c.bottom), 1 / (c.far - c.near)); // un metro en unidades del mapa de sombras
  scene.add(sol, new T.AmbientLight(0xffffff, Math.PI)); scene.fog.color.setRGB(...HORIZONTE.map(h => h * .95), T.LinearSRGBColorSpace); scene.background = fondo();
}
// Cielo despejado con nubes altas suaves y resplandor alrededor del sol
function fondo() {
  const W = 1024, H = 512, d = new Uint16Array(W * H * 4), h = T.DataUtils.toHalfFloat, L = Math.hypot(...SOL.pos), s = SOL.pos.map(q => q / L), one = h(1);
  const R = new Float32Array(65536); let e = 7; for (let i = 0; i < 65536; i++) { e = e * 16807 % 2147483647; R[i] = e / 2147483647; }
  const no = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), r = (p, q) => R[(p & 255) + (q & 255) * 256]; return (r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - w) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * w; };
  for (let j = 0; j < H; j++) { const b = (j + .5) / H * Math.PI - Math.PI / 2, y = Math.sin(b), r = Math.cos(b); for (let i = 0; i < W; i++) { const a = ((i + .5) / W - .5) * 2 * Math.PI, x = Math.cos(a) * r, z = Math.sin(a) * r, c = cielo(x, y, z), g = Math.max(0, x * s[0] + y * s[1] + z * s[2]), gl = .10 * g ** 6 + .35 * g ** 48 + 30 * Math.max(0, (g - .9994) / .0006);
      if (y > .02) { const q = 1.6 / (y + .12), X = x * q + 9, Z = z * q * 1.7 + 5; let n = 0, k = .5; for (let o = 0; o < 5; o++) { n += k * no(X * 2 ** o, Z * 2 ** o + n * 1.5); k *= .5; } const m = Math.min(1, Math.max(0, (n - .47) * 3)) * Math.min(1, y * 4) * .55; for (let k = 0; k < 3; k++) c[k] += ([1.05, 1.04, 1.02][k] - c[k]) * m; }
      const o = (j * W + i) * 4; d[o] = h(Math.min(c[0] + gl, 60)); d[o + 1] = h(Math.min(c[1] + gl * .93, 60)); d[o + 2] = h(Math.min(c[2] + gl * .8, 60)); d[o + 3] = one; } }
  const t = new T.DataTexture(d, W, H, T.RGBAFormat, T.HalfFloatType); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.LinearSRGBColorSpace; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
// Sombras del sol: el mapa no se mueve, así que se dibujan una sola vez y después solo cuesta leerlas
export function sombras(R, scene, lado) {
  if (sol.shadow.map && sol.shadow.mapSize.x === lado) return; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; sol.shadow.mapSize.set(lado, lado); sol.shadow.needsUpdate = true;
  scene.onAfterRender = () => { if (!sol.shadow.map) return; UL.tS.value = sol.shadow.map.depthTexture; UL.mS.value.copy(sol.shadow.matrix); scene.onAfterRender = () => {}; };
}
// Mapa de alturas visto desde el techo, solo del mobiliario fijo. No es una luz: alimenta la oclusión de contacto. 2048 px en 16 bits
function cenital(R, scene) {
  const w = 135, y = 3.25, c = new T.OrthographicCamera(-w / 2, w / 2, w / 2, -w / 2, .01, 6); c.up.set(0, 0, -1); c.position.set(9, y, 10); c.lookAt(9, 0, 10); c.updateMatrixWorld();
  const d = new T.DepthTexture(2048, 2048, T.UnsignedShortType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; const t = new T.WebGLRenderTarget(2048, 2048, { depthTexture: d, format: T.RedFormat }), b = scene.background, m = new T.MeshBasicMaterial({ colorWrite: false, fog: false });
  scene.background = null; scene.overrideMaterial = m; R.setRenderTarget(t); R.clear(); R.render(scene, c); R.setRenderTarget(null); scene.overrideMaterial = null; scene.background = b;
  UL.mT.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5 - .003, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); UL.tT.value = d; UL.uT.value = 1;
}
export const repetirSombras = () => { sol.shadow.needsUpdate = true; };
let pedida = null; export const cargarLuz = v => pedida ||= (async () => {
  const r = await fetch(`tex/luz.bin.gz?v=${v}`); if (!r.ok) throw new Error('luz'); const d = new Uint8Array(await r.arrayBuffer()), n = G3.nx * G3.ny * G3.nz * 4; if (d.length !== n * 2) throw new Error('tamaño de luz');
  const t = a => { const x = new T.Data3DTexture(a, G3.nx, G3.ny, G3.nz); x.format = T.RGBAFormat; x.colorSpace = T.NoColorSpace; x.minFilter = x.magFilter = T.LinearFilter; x.unpackAlignment = 1; x.needsUpdate = true; return x; };
  alfa = new Uint8Array(n / 4); for (let i = 0; i < alfa.length; i++) alfa[i] = d[i * 4 + 3]; UL.tG.value = t(d.subarray(0, n)); UL.tH.value = t(d.subarray(n)); UL.uG.value = 1;
})();
// Reflejos: dos capturas del propio mapa, una al aire libre y otra de interior
export function reflejos(R, scene, ocultar) {
  const antes = ocultar.map(o => o.visible), tm = R.toneMapping, F = scene.fog; ocultar.forEach(o => o.visible = false); R.toneMapping = T.NoToneMapping; UL.uC.value = 0; UL.uT.value = 0; UL.tT.value = null; cenital(R, scene); const v = [];
  for (const [n, p] of [[256, [5, 3.2, 34]], [128, [-44.85, 1.7, 31.2]]]) { const c = cubo(n), k = new T.CubeCamera(.1, 200, c); k.position.set(...p); scene.add(k); k.update(R, scene); scene.remove(k); v.push(c.texture); }
  UL.cF.value = v[0]; UL.cD.value = v[1]; UL.uC.value = 1; R.toneMapping = tm; ocultar.forEach((o, i) => o.visible = antes[i]);
}
// Adaptación del ojo: dentro se abre un poco la exposición y fuera se cierra. Igual para todos los modos gráficos
export function exposicion(R, p, dt) {
  let q = 1; if (alfa) { const c = (v, n) => Math.min(n - 1, Math.max(0, Math.round(v))); q = Math.min(1, alfa[c((p.x - G3.x) / G3.d - .5, G3.nx) + G3.nx * (c(capaDe(p.y), G3.ny) + G3.ny * c((p.z - G3.z) / G3.d - .5, G3.nz))] / 255 / .3); }
  const m = 1.36 - .56 * q; expo += (m - expo) * Math.min(1, dt * 1.8); R.toneMappingExposure = expo;
}
// Sombra de contacto de los personajes: mismo disco de antes, con borde difuminado
export function difusa() { const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.min(1, Math.hypot(i % n - 31.5, (i / n | 0) - 31.5) / 31.5); d.fill(255 * (1 - r) ** 1.4, i * 4, i * 4 + 4); } const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }
