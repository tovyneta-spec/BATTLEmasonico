// Materiales PBR del juego. Todas las superficies viven en dos "texture arrays" (color+rugosidad y normales),
// así el nivel entero se dibuja con un solo material y pocas llamadas. La geometría no cambia: solo se añaden UV, normales y tipo de material.
import * as T from './vendor/three.js';
export const CAPAS = ['paint', 'concrete', 'plaster', 'wood', 'steel', 'leaf', 'trunk', 'glass', 'teja', 'terrazzo', 'baldosa', 'losa', 'sand', 'mulch', 'court', 'vinyl', 'slab', 'cloth'];
const L = Object.fromEntries(CAPAS.map((k, i) => [k, i])), LUZ = 200;
// Metros que cubre cada textura (512 px)
const M_ = { paint: 1.5, concrete: 2.4, plaster: 1.6, wood: 1.5, steel: 1, leaf: 1.1, trunk: .8, glass: 3, slab: 2.4, cloth: .3 };
// Color de una pieza → de qué está hecha. Lo que no aparece es pintura.
const HECHO = {}; for (const [k, s] of Object.entries({
  concrete: 'a9a294 a8a294 b0a898 a39c8d 9c9586 8a8375 c4bcab b3ac9d aaa394 a39d8d 9a9484 d6cfc1 d6d6d2',
  plaster: 'e9e5dc eeebe3 4f8f6b 3f86a8 6b62b0 d98a3a c4574d b5552f c79a2c 2d5a45',
  wood: '8f5526 cf8a43 9a5f2a c89b63 b98450 c58f52 b27c42 8a6a44 9a8a72 b98a55 c08a4c c9a578 9a5b34 5a3a24 9a6a3c 7b5a3a d8b070',
  steel: 'b9c1c6 dfe5e8 e6ebee 7f888d 959ea3 cdd4d8 aeb7bd 5a6066 3a4149', slab: 'cfcac0 d3cfc6', glass: '3f5160 34434e 4a5c69 2c3338 5c6f7c cfdde3',
  leaf: '4f8a3e 3f6b34 5d9440 568f3d 4b8236 63a047 35522c 3d5c32 2f5a2b 3a6a31 356330 40733a b99a35 a98a30 c9ab45', trunk: '7a5638 7a4334 7d4636 8b7c66',
  cloth: 'c9443c 9a3f7a c93038 27418c 1d1f24 e8483f 3f8fe8 4fc25a a95be0 f0862e 35c9c0 f07ab8 f2c230 2b3a55 33424d 3a2a1c 1d1a19 9a6a30 5a3820 4a62c8 3a4ea6', luz: 'ffe9b0 5fc6ff'
})) for (const h of s.split(' ')) HECHO[parseInt(h, 16)] = k;
// Suelos y tejados: [metros por repetición, textura, tono]
export const SUELO = { tile: [2.5, 'terrazzo', 0xbdbbb4], bark: [1.5, 'mulch', 0x80584b], gym: [2, 'vinyl', 0x48a7d6], blue: [2, 'court', 0x8fabc2], navy: [2, 'court', 0x4a80ba], conc: [1.6, 'baldosa', 0xaaa59a], stone: [3, 'losa', 0x85837d], sand: [3, 'sand', 0xd3c19c], slab: [2.4, 'slab', 0xd9d5cb], court: [2, 'court', 0x4dbba9], step: [2, 'slab', 0xbdb8ac], teja: [1, 'teja', 0xb66c4c], tejaS: [1, 'teja', 0xa35f42] };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// Datos de material de una cara (4 vértices): normal, UV en metros sin estirar, capa y si le da el sol
export function face(o, v, col, sol, uv, mat) {
  let e1 = sub(v[1], v[0]), e2 = sub(v[3], v[0]); if (Math.hypot(...e1) < 1e-6) e1 = sub(v[2], v[3]); if (Math.hypot(...e2) < 1e-6) e2 = sub(v[2], v[1]); const n = unit(cross(e1, e2)), c = [0, 1, 2].map(i => (v[0][i] + v[1][i] + v[2][i] + v[3][i]) / 4);
  const k = mat || HECHO[col] || 'paint', luz = k === 'luz', capa = L[luz ? 'paint' : k], m = 1 / (M_[k] || 1); let a = unit(e1), b = unit(cross(n, a)); if ((k === 'wood' || k === 'steel') && Math.hypot(...e1) < Math.hypot(...e2)) { const q = a; a = b; b = q.map(x => -x); }
  const d = k === 'concrete' ? 0 : dot(c, n) * .371, s = luz ? LUZ : Math.round(100 * (typeof sol === 'function' ? sol(c[0] + n[0] * .3, c[1] + n[1] * .3, c[2] + n[2] * .3) : sol));
  v.forEach((q, j) => { o.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); o.m.push(capa, s, 0, 0); uv ? o.t.push(...uv[j]) : o.t.push(dot(q, a) * m + d, dot(q, b) * m + d * .7); });
}
export function attrs(g, o) { g.setAttribute('normal', new T.BufferAttribute(new Int8Array(o.n), 4, true)); g.setAttribute('aUv', new T.Float32BufferAttribute(o.t, 2)); g.setAttribute('aInfo', new T.BufferAttribute(new Uint8Array(o.m), 4)); return g; }
/* ---------- Texturas ---------- */
const gris = (r, g, b, a) => { const t = new T.DataArrayTexture(new Uint8Array([r, g, b, a]), 1, 1, 1); t.needsUpdate = true; return t; };
const U = { tA: { value: gris(132, 190, 132, 118) }, tN: { value: gris(127, 127, 255, 255) }, uK: { value: 1 / .214 } }; U.tA.value.colorSpace = U.tN.value.colorSpace = T.NoColorSpace;
const filtro = (t, an) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = an; t.needsUpdate = true; return t; };
const N = 512, D = CAPAS.length, V = '1';
async function comprimida(R, f, formato, color, an) {
  const r = await fetch(`tex/${f}.bin?v=${V}`); if (!r.ok) throw new Error(f); const d = new Uint8Array(await r.arrayBuffer()), mips = []; let p = 0;
  for (let s = N; s >= 1; s >>= 1) { const b = Math.max(4, s) ** 2 * D; mips.push({ data: d.subarray(p, p + b), width: s, height: s }); p += b; } if (p !== d.length) throw new Error('tamaño de ' + f);
  const t = new T.CompressedArrayTexture(mips, N, N, D, formato, T.UnsignedByteType); t.colorSpace = color; return filtro(t, an);
}
async function pixeles(f) { const i = new Image(); i.src = `tex/${f}.webp?v=${V}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }
const normal_ = (d, color, an) => { const t = new T.DataArrayTexture(new Uint8Array(d.buffer), N, N, D); t.format = T.RGBAFormat; t.colorSpace = color; t.generateMipmaps = true; return filtro(t, an); };
export const estado = { modo: '', formato: '' }; let pedida = null, pedidaN = null;
async function cargar(R, conNormales, sinComprimir) {
  const x = R.extensions, bc = !sinComprimir && x.has('WEBGL_compressed_texture_s3tc') && x.has('EXT_texture_compression_rgtc'), an = Math.min(R.capabilities.getMaxAnisotropy(), 8); estado.formato = bc ? 'BC3/BC5' : 'RGBA8';
  const pon = (k, t) => { const v = U[k].value; U[k].value = t; v.dispose(); };
  if (!pedida) pedida = (bc ? comprimida(R, 'a', T.RGBA_S3TC_DXT5_Format, T.NoColorSpace, an) : Promise.all([pixeles('a'), pixeles('r')]).then(([a, r]) => { const l = Float32Array.from({ length: 256 }, (_, i) => i / 255 <= .04045 ? i / 3294.6 : ((i / 255 + .055) / 1.055) ** 2.4); for (let i = 0; i < a.length; i += 4) { const g = Math.max(l[a[i + 1]], .001); a[i] = Math.min(255, l[a[i]] / g * 132); a[i + 2] = Math.min(255, l[a[i + 2]] / g * 132); a[i + 1] = r[i]; a[i + 3] = Math.sqrt(g) * 255; } return normal_(a, T.NoColorSpace, an); })).then(t => pon('tA', t));
  if (conNormales && !pedidaN) pedidaN = (bc ? comprimida(R, 'n', T.RED_GREEN_RGTC2_Format, T.NoColorSpace, an) : pixeles('n').then(n => normal_(n, T.NoColorSpace, an))).then(t => pon('tN', t));
  await Promise.all([pedida, pedidaN]); estado.listo = true;
}
/* ---------- Sombreadores ---------- */
const inc = k => `#include <${k}>`, VP = 'attribute vec2 aUv;\nattribute vec4 aInfo;\nvarying vec2 vT;\nflat varying vec2 vI;\n', FP = 'uniform mediump sampler2DArray tA;\nuniform mediump sampler2DArray tN;\nuniform float uK;\nvarying vec2 vT;\nflat varying vec2 vI;\n';
const COLOR = 'vec4 tx = texture(tA, vec3(vT, vI.x)); tx.rgb = vec3(tx.r * 1.9318, tx.g, tx.b * 1.9318); vec3 tc = vec3(tx.r, 1., tx.b) * tx.a * tx.a * uK;\ndiffuseColor.rgb *= vI.y > 150. ? vec3(1.) : pow(tc, vec3(1.3));\n';
function base(s) { Object.assign(s.uniforms, U); s.vertexShader = VP + s.vertexShader.replace(inc('begin_vertex'), inc('begin_vertex') + '\nvT = aUv; vI = aInfo.xy;'); s.fragmentShader = FP + s.fragmentShader; }
function rapido(s) { base(s); s.fragmentShader = s.fragmentShader.replace(inc('map_fragment'), COLOR); }
function pbr(s) {
  base(s); const c = T.ShaderChunk, r = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('Sombreador distinto: ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
  r(inc('map_fragment'), COLOR + 'float man = textureLod(tA, vec3(vT * .117 + .37, 12.), 3.).a; man *= man * uK;\nfloat sol = min(vI.y * .01, 1.);\ndiffuseColor.rgb *= mix(1., man, .1 + .3 * sol);\ndiffuseColor.rgb = max(mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), diffuseColor.rgb, 1.14), 0.);\n'); // manchas grandes que rompen la repetición
  r(inc('roughnessmap_fragment'), 'float roughnessFactor = clamp(tx.g * (1.3 - .3 * man), .05, 1.);');
  r(inc('metalnessmap_fragment'), 'float metalnessFactor = abs(vI.x - 4.) < .1 ? .6 : 0.;');
  r(inc('normal_fragment_maps'), `{ vec2 m = texture(tN, vec3(vT, vI.x)).xy * 2. - 1.; vec3 p1 = dFdx(-vViewPosition), p2 = dFdy(-vViewPosition); vec2 u1 = dFdx(vT), u2 = dFdy(vT);
    vec3 a = cross(p2, normal), b = cross(normal, p1), t = a * u1.x + b * u2.x, q = a * u1.y + b * u2.y; float k = inversesqrt(max(max(dot(t, t), dot(q, q)), 1e-24));
    normal = normalize((t * m.x + q * m.y) * k + normal * sqrt(max(1. - dot(m, m), .04))); }`);
  r(inc('lights_fragment_begin'), c.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= sol;') + '\nvec3 nw = inverseTransformDirection(normal, viewMatrix);\nirradiance *= mix(vec3(1., .975, .93) * (.95 + .05 * nw.y + .20 * dot(nw, vec3(.52, .30, .80))), mix(vec3(.46, .42, .37), vec3(.50, .56, .66), nw.y * .5 + .5), sol);');
  // Reflejo del cielo y del interior calculado, sin mapa de entorno: no cuesta lecturas de textura
  r(inc('lights_fragment_maps'), c.lights_fragment_maps + `
    { vec3 v = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); float h = .06 + material.roughness * .7;
      vec3 cielo = mix(vec3(.36, .32, .26), mix(vec3(.86, .93, .98), vec3(.30, .52, .85), clamp(v.y * 1.2, 0., 1.)), smoothstep(-h, h, v.y));
      vec3 sala = mix(vec3(.34, .32, .29), vec3(.78, .76, .72), smoothstep(-h, .4 + h, v.y)) + .45 * smoothstep(.12 + h * .5, 0., abs(v.y - .25)) * (1. - material.roughness);
      radiance = mix(sala, cielo, sol) * (1. - .75 * material.roughness); }`);
  r(inc('emissivemap_fragment'), 'if (vI.y > 150.) { totalEmissiveRadiance += diffuseColor.rgb * .9; diffuseColor.rgb *= .1; }');
}
function par(lado) {
  const a = new T.MeshStandardMaterial({ vertexColors: true, side: lado }), b = new T.MeshBasicMaterial({ vertexColors: true, side: lado });
  a.onBeforeCompile = pbr; a.customProgramCacheKey = () => 'pbr'; b.onBeforeCompile = rapido; b.customProgramCacheKey = () => 'rapido'; a.userData.otro = b; b.userData.otro = a; return a;
}
export let VC = par(0), VF = par(T.DoubleSide); // volúmenes; suelos y tejados
export function barandilla(map) { const o = { map, side: T.DoubleSide, alphaTest: .4 }, a = new T.MeshStandardMaterial({ ...o, roughness: .42 }), b = new T.MeshBasicMaterial(o); a.userData.otro = b; b.userData.otro = a; return estado.modo === 'rapido' ? b : a; }
export function luces(scene) { const s = new T.DirectionalLight(0xffeccc, 2.6); s.position.set(38, 62, 46); scene.add(s, new T.AmbientLight(0xffffff, Math.PI)); }
// Cambia todo el juego entre PBR completo y el modo rápido
export function modo(R, scene, m, sinComprimir) {
  if (estado.modo !== m) { const antes = estado.modo || 'pbr'; estado.modo = m; if (antes !== m) { VC = VC.userData.otro; VF = VF.userData.otro; scene.traverse(o => { if (o.material?.userData?.otro) o.material = o.material.userData.otro; }); } }
  return cargar(R, m === 'pbr', sinComprimir).catch(e => console.error('Texturas:', e));
}
