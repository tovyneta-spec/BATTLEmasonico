// Resolución: a cuántos píxeles se dibuja el 3D y cómo se amplía hasta los de la pantalla.
import * as T from './vendor/three.js';
/* ---------- Cuánto baja ---------- */
// `r`: { s: escala por lado, 1 = todos los píxeles de la pantalla; q: gráficos; lite: modo rápido }. Se llama con la media de cada segundo y medio y devuelve 'lite' si toca pasar al modo rápido.
export const suelo = r => r.cpu ? .45 : r.q === 'low' ? .55 : r.q === 'high' ? .75 : r.lite ? .6 : .8;
export const arranque = (q, lite) => q === 'low' ? .75 : q === 'high' ? 1 : .9;
export function regula(r, ms, n) {
  const min = suelo(r), s0 = r.s, tope = r.s > .8 ? 25 : r.s > .7 ? 29 : 34; // se aceptan menos fps antes que una imagen muy borrosa
  if (ms <= tope) {
    r.lento = 0; r.ini = null;
    if (ms < 17.5 && r.s < 1 && (r.s + .05 <= (r.techo ?? 1) + .001 || n - r.techoT > 45000)) { if (r.s + .05 > r.techo) r.techo = 1; r.s = Math.min(1, r.s + .05); }
    return;
  }
  // Antes de emborronar por debajo del 80 % se quitan los materiales caros
  if (r.q === 'auto' && !r.lite && (r.s <= min + .001 || ms > 40) && (r.lento = (r.lento || 0) + (ms > 40 ? 2 : 1)) > 2) { r.lite = true; r.s = .9; r.lento = 0; r.techo = 1; r.ini = null; return 'lite'; }
  if (r.q === 'auto' && !r.lite && r.s <= min + .001 || n < (r.veto || 0)) return;
  if (r.s > min + .001) { r.ini ||= { s: r.s, ms }; r.techo = Math.max(min, r.s - .05); r.techoT = n; r.s = Math.max(min, r.s - .1); }
  else if (r.ini && ms > r.ini.ms * .93) { r.s = r.ini.s; r.ini = null; r.veto = n + 3e5; } // bajar no ha servido: el freno no son los píxeles, así que se devuelve la nitidez
  if (Math.abs(r.s - s0) < .001) r.s = s0;
}
/* ---------- Cómo se amplía ---------- */
// El 3D se dibuja en una esquina del lienzo, se copia y se amplía con un filtro bicúbico que perfila los bordes, en vez del estirado borroso del navegador
const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), esc = new T.Scene(), U = { tI: { value: null }, uT: { value: new T.Vector2() }, uR: { value: new T.Vector2() } }; let W = 1, H = 1, tex = null, directo = false; export const sinAmpliar = () => directo = true; // sin gráfica, ampliar cuesta más que lo que mejora: lo estira el navegador
const mat = new T.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false });
mat.onBeforeCompile = s => {
  Object.assign(s.uniforms, U); s.vertexShader = 'varying vec2 vP; void main() { vP = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  s.fragmentShader = `uniform sampler2D tI; uniform vec2 uT, uR; varying vec2 vP;
vec3 L(vec2 p) { return texture2D(tI, clamp(p, vec2(.5), uR - .5) / uT).rgb; }
void main() {
  vec2 p = vP * uR, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, m = c + w2 / w, a = c - 1., b = c + 2.;
  vec3 n = L(vec2(m.x, a.y)), o = L(vec2(a.x, m.y)), k = L(m), e = L(vec2(b.x, m.y)), s = L(vec2(m.x, b.y));
  vec4 q = vec4(w.x * w0.y, w0.x * w.y, w3.x * w.y, w.x * w3.y); float z = w.x * w.y;
  vec3 r = (n * q.x + o * q.y + k * z + e * q.z + s * q.w) / (q.x + q.y + z + q.z + q.w);
  vec3 A = L(p + vec2(-.5, -.5)), B = L(p + vec2(.5, -.5)), C = L(p + vec2(-.5, .5)), D = L(p + vec2(.5, .5));
  vec3 mn = min(k, min(min(A, B), min(C, D))), mx = max(k, max(max(A, B), max(C, D)));
  r += (r - (A + B + C + D) * .25) * .9; vec3 g = (mx - mn) * .12;
  gl_FragColor = vec4(clamp(r, max(mn - g, 0.), min(mx + g, 1.)), 1.);
}`;
};
esc.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat)); esc.children[0].frustumCulled = false;
// El lienzo tiene los píxeles reales de la pantalla, con un máximo para monitores muy grandes
export function medida(R, w, h, dpr, max) { const k = Math.min(dpr, Math.sqrt(max / (w * h))); W = Math.max(1, Math.round(w * k)); H = Math.max(1, Math.round(h * k)); R.setPixelRatio(1); R.setSize(W, H, false); tex?.dispose(); tex = null; }
export const pixeles = s => [Math.round(W * s), Math.round(H * s)];
export function dibuja(R, scene, c, s) {
  const [w, h] = pixeles(s); if (directo) { const e = R.domElement; if (e.width !== w || e.height !== h) R.setSize(w, h, false); return R.render(scene, c); } R.setViewport(0, 0, w, h); R.render(scene, c); if (w >= W) return;
  if (!tex) { tex = new T.CanvasTexture({ width: W, height: H }); tex.isFramebufferTexture = true; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true; U.tI.value = tex; U.uT.value.set(W, H); }
  U.uR.value.set(w, h); R.copyFramebufferToTexture(tex); R.setViewport(0, 0, W, H); const a = R.autoClear; R.autoClear = false; R.render(esc, cam); R.autoClear = a;
}
// Sin gráfica (aceleración apagada en el navegador) todo va lento y borroso, y se arregla con un ajuste
export function sinGrafica() { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const e = g.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|basic render|software/i.test([g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER), g.getExtension('WEBGL_lose_context')?.loseContext()][0] || ''); }
