// Materiales PBR del juego. Todas las superficies viven en dos "texture arrays" (color+rugosidad y normales),
// así el nivel entero se dibuja con un solo material y pocas llamadas. La geometría no cambia: solo se añaden UV, normales y tipo de material.
import * as T from './vendor/three.js'; import { UL, VL, VL2, FL, G3, SOLV, cargarLuz } from './luz.js';
export const CAPAS = ['paint', 'concrete', 'plaster', 'wood', 'steel', 'leaf', 'trunk', 'glass', 'teja', 'terrazzo', 'baldosa', 'losa', 'sand', 'mulch', 'court', 'vinyl', 'slab', 'cloth', 'grano', 'fibra'];
const L = Object.fromEntries(CAPAS.map((k, i) => [k, i])), LUZ = 200;
// Metros que cubre cada textura (512 px)
const M_ = { paint: 1.5, concrete: 2.4, plaster: 1.6, wood: 1.5, steel: 1, leaf: 1.1, trunk: .8, glass: 3, slab: 2.4, cloth: .3 };
// Color de una pieza → de qué está hecha. Lo que no aparece es pintura.
export const HECHO = {}; for (const [k, s] of Object.entries({
  concrete: 'a9a294 a8a294 b0a898 a39c8d 9c9586 8a8375 c4bcab b3ac9d aaa394 a39d8d 9a9484 d6cfc1 d6d6d2',
  baldosa: 'dfe9e8 4f8fa3', plaster: '7fa08a 7596aa 8d88ab b0776c b79f62 9a7a68 e9e5dc eeebe3 4f8f6b 3f86a8 6b62b0 d98a3a c4574d b5552f c79a2c 2d5a45',
  wood: '7a4a2c 4a2c1c b98a55 a87a45 8f5526 cf8a43 9a5f2a c89b63 b98450 c58f52 b27c42 8a6a44 9a8a72 b98a55 c08a4c c9a578 9a5b34 5a3a24 9a6a3c 7b5a3a d8b070',
  steel: 'b9c1c6 dfe5e8 e6ebee 7f888d 959ea3 cdd4d8 aeb7bd 5a6066 3a4149', slab: 'cfcac0 d3cfc6', glass: '1d2a33 3f5160 34434e 4a5c69 2c3338 5c6f7c cfdde3',
  leaf: '4f8a3e 3f6b34 5d9440 568f3d 4b8236 63a047 35522c 3d5c32 2f5a2b 3a6a31 356330 40733a b99a35 a98a30 c9ab45', trunk: '7a5638 7a4334 7d4636 8b7c66',
  cloth: '8a2b32 6f2229 8f3b36 34496e 2f3b4c 55705a a8683a 6e4a63 4a5560 c9443c 9a3f7a c93038 27418c 1d1f24 e8483f 3f8fe8 4fc25a a95be0 f0862e 35c9c0 f07ab8 f2c230 2b3a55 33424d 3a2a1c 1d1a19 9a6a30 5a3820 4a62c8 3a4ea6', luz: 'ffe9b0 5fc6ff fff3d8 ffe9b1 a9c2d0'
})) for (const h of s.split(' ')) HECHO[parseInt(h, 16)] = k;
// Suelos y tejados: [metros por repetición, textura, tono]
export const SUELO = { tile: [2.5, 'terrazzo', 0xbdbbb4], bark: [1.5, 'mulch', 0x6d5045], gym: [2, 'vinyl', 0x3f93c0], blue: [2, 'court', 0x7d9ab4], navy: [2, 'court', 0x3f72ab], conc: [1.6, 'baldosa', 0xaaa59a], stone: [3, 'losa', 0x85837d], sand: [3, 'sand', 0xa0947c], slab: [2.4, 'slab', 0xd9d5cb], gymC: [2, 'vinyl', 0x4a9cc6], gymB: [2, 'vinyl', 0x2c6c96], infantil: [2.4, 'vinyl', 0xb79f72], aulaV: [2.4, 'vinyl', 0x8f9a94], informatica: [2.4, 'vinyl', 0x74808c], tarima: [1.8, 'wood', 0xa98056], azulejo: [1.2, 'baldosa', 0xb9c3c4], barro: [1.4, 'baldosa', 0x9a6d58], court: [2, 'court', 0x3f988b], step: [2, 'slab', 0xbdb8ac], teja: [1, 'teja', 0xb66c4c], tejaS: [1, 'teja', 0xa35f42] };
// Capa y repeticiones por metro de un color, para las piezas redondeadas
export const capaDeColor = (col, mat, fino) => { const k = mat || HECHO[col] || 'paint'; return [L[k], (fino || 1) / (M_[k] || 1)]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// Datos de material de una cara (4 vértices): normal, UV en metros sin estirar, capa y si es una lámpara
export function face(o, v, col, uv, mat) {
  let e1 = sub(v[1], v[0]), e2 = sub(v[3], v[0]); if (Math.hypot(...e1) < 1e-6) e1 = sub(v[2], v[3]); if (Math.hypot(...e2) < 1e-6) e2 = sub(v[2], v[1]); const n = unit(cross(e1, e2)), c = [0, 1, 2].map(i => (v[0][i] + v[1][i] + v[2][i] + v[3][i]) / 4);
  const k = mat || HECHO[col] || 'paint', luz = k === 'luz', capa = L[luz ? 'paint' : k], m = (o.fino || 1) / (M_[k] || 1); let a = unit(e1), b = unit(cross(n, a)); if ((k === 'wood' || k === 'steel') && Math.hypot(...e1) < Math.hypot(...e2)) { const q = a; a = b; b = q.map(x => -x); }
  const d = k === 'concrete' ? 0 : dot(c, n) * .371, s = luz ? col === 0xfff3d8 ? 170 : col === 0xffe9b1 ? 155 : col === 0xa9c2d0 ? 152 : LUZ : 0, pieza = k === 'wood' || k === 'leaf' ? Math.abs(Math.sin(c[0] * 12.99 + c[1] * 78.2 + c[2] * 37.7) * 43758.5) % 1 * 255 : 128;
  v.forEach((q, j) => { o.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); o.m.push(capa, s, pieza, o.z || 0); uv ? o.t.push(...uv[j]) : o.t.push(dot(q, a) * m + d, dot(q, b) * m + d * .7); });
}
export function attrs(g, o) { g.setAttribute('normal', new T.BufferAttribute(new Int8Array(o.n), 4, true)); g.setAttribute('aUv', new T.Float32BufferAttribute(o.t, 2)); g.setAttribute('aInfo', new T.BufferAttribute(new Uint8Array(o.m), 4)); return g; }
/* ---------- Texturas ---------- */
const gris = (r, g, b, a) => { const t = new T.DataArrayTexture(new Uint8Array([r, g, b, a]), 1, 1, 1); t.needsUpdate = true; return t; };
const U = { tA: { value: gris(132, 190, 132, 118) }, tN: { value: gris(127, 127, 255, 255) }, uK: { value: 1 / .214 } }; U.tA.value.colorSpace = U.tN.value.colorSpace = T.NoColorSpace;
const filtro = (t, an) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = an; t.needsUpdate = true; return t; };
const N = 512, D = CAPAS.length, V = '8';
async function comprimida(R, f, formato, color, an) {
  const r = await fetch(`tex/${f}.bin?v=${V}`); if (!r.ok) throw new Error(f); const d = new Uint8Array(await r.arrayBuffer()), mips = []; let p = 0;
  for (let s = N; s >= 1; s >>= 1) { const b = Math.max(4, s) ** 2 * D; mips.push({ data: d.subarray(p, p + b), width: s, height: s }); p += b; } if (p !== d.length) throw new Error('tamaño de ' + f);
  const t = new T.CompressedArrayTexture(mips, N, N, D, formato, T.UnsignedByteType); t.colorSpace = color; return filtro(t, an);
}
async function pixeles(f) { const i = new Image(); i.src = `tex/${f}.webp?v=${V}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }
const normal_ = (d, color, an) => { const t = new T.DataArrayTexture(new Uint8Array(d.buffer), N, N, D); t.format = T.RGBAFormat; t.colorSpace = color; t.generateMipmaps = true; return filtro(t, an); };
export const estado = { modo: '', formato: '' }; let pedida = null, pedidaN = null;
async function cargar(R, conNormales, sinComprimir) {
  const x = R.extensions, bc = !sinComprimir && x.has('WEBGL_compressed_texture_s3tc') && x.has('EXT_texture_compression_rgtc'), an = Math.min(R.capabilities.getMaxAnisotropy(), conNormales ? 8 : 4); estado.formato = bc ? 'BC3/BC5' : 'RGBA8';
  const pon = (k, t) => { const v = U[k].value; U[k].value = t; v.dispose(); };
  if (!pedida) pedida = (bc ? comprimida(R, 'a', T.RGBA_S3TC_DXT5_Format, T.NoColorSpace, an) : Promise.all([pixeles('a'), pixeles('r')]).then(([a, r]) => { const l = Float32Array.from({ length: 256 }, (_, i) => i / 255 <= .04045 ? i / 3294.6 : ((i / 255 + .055) / 1.055) ** 2.4); for (let i = 0; i < a.length; i += 4) { const g = Math.max(l[a[i + 1]], .001); a[i] = Math.min(255, l[a[i]] / g * 132); a[i + 2] = Math.min(255, l[a[i + 2]] / g * 132); a[i + 1] = r[i]; a[i + 3] = Math.sqrt(g) * 255; } return normal_(a, T.NoColorSpace, an); })).then(t => pon('tA', t));
  if (conNormales && !pedidaN) pedidaN = (bc ? comprimida(R, 'n', T.RED_GREEN_RGTC2_Format, T.NoColorSpace, an) : pixeles('n').then(n => normal_(n, T.NoColorSpace, an))).then(t => pon('tN', t));
  await Promise.all([pedida, pedidaN, cargarLuz(V)]); estado.listo = true;
}
/* ---------- Sombreadores ---------- */
// Microdetalle de cada capa: [textura de detalle, repeticiones por baldosa, fuerza]
const DET = CAPAS.map(k => ({ paint: ['grano', 5, .12], concrete: ['grano', 6, .8], plaster: ['grano', 4, .3], wood: ['fibra', 4, .7], steel: ['fibra', 3, .35], trunk: ['grano', 2, .6], teja: ['grano', 3, .6], terrazzo: ['grano', 6, .22], baldosa: ['grano', 4, .6], losa: ['grano', 7, .85], sand: ['grano', 7, .7], mulch: ['fibra', 3, .4], court: ['grano', 5, .5], vinyl: ['grano', 5, .06], slab: ['grano', 6, .6] })[k] || ['grano', 1, 0]);
const DETALLE = `const vec3 DT[${CAPAS.length}] = vec3[${CAPAS.length}](${DET.map(([a, b, c]) => `vec3(${L[a]}., ${b}., ${c.toFixed(2)})`).join(', ')});\n`;
const inc = k => `#include <${k}>`, VP = 'attribute vec2 aUv;\nattribute vec4 aInfo;\nvarying vec2 vT;\nflat varying vec3 vI;\n', FP = 'uniform mediump sampler2DArray tA;\nuniform mediump sampler2DArray tN;\nuniform float uK;\nvarying vec2 vT;\nflat varying vec3 vI;\n';
const COLOR = 'vec4 tx = texture(tA, vec3(vT, vI.x)); tx.rgb = vec3(tx.r * 1.9318, tx.g, tx.b * 1.9318); vec3 tc = vec3(tx.r, 1., tx.b) * tx.a * tx.a * uK;\ndiffuseColor.rgb *= vI.y > 150. ? vec3(1.) : pow(tc, vec3(1.3)) * (.92 + vI.z * .000627);\n';
// Luz indirecta (rejilla 3D) y sombra del sol, comunes a los dos modos
const INDIRECTA = lig => `vec3 gp = rejilla(vW + gn * .35); vec4 g4 = texture(tG, gp); vec3 gc = g4.rgb * g4.rgb * ${(G3.max ** .8).toFixed(4)}, gd = ${lig ? 'vec3(0., .2, 0.)' : 'texture(tH, gp).rgb * 2. - 1.'}; gc = max(gc, vec3(.034, .042, .06) * uNo); if (uG < .5) { gc = vec3(.5 - .46 * uNo); gd = vec3(0.); g4.a = 0.; }\ngc *= 1. + .22 * (1. - uNo) * smoothstep(.42, .04, dot(gc, vec3(.2126, .7152, .0722))); // las galerías en sombra conservan detalle
float aire = smoothstep(.03, .22, g4.a);\n`;
// Dos caras en el mismo plano (dintel y pared) parpadean: la del dintel gana por una millonésima de profundidad, sin mover vértices
const PRIO = '\ngl_Position.z -= aInfo.w * 4e-6 * gl_Position.w;';
function base(s) { Object.assign(s.uniforms, U, UL); s.vertexShader = 'invariant gl_Position;\n' + VP + VL + s.vertexShader.replace(inc('begin_vertex'), inc('begin_vertex') + '\nvT = aUv; vI = aInfo.xyz;' + VL2).replace(inc('project_vertex'), inc('project_vertex') + PRIO); s.fragmentShader = FP + FL + s.fragmentShader; }
const COL = b => b ? inc('map_fragment') + '\n' : COLOR, GN = 'vec3 gn = normalize(vN) * (gl_FrontFacing ? 1. : -1.);\n';
// Chorretones de lluvia, solo en el hormigón vertical que ve el cielo: ruido estirado en vertical y muy tenue
const LLUVIA = 'if (vI.x == 1. && aire > .05 && abs(gn.y) < .3) { float h = dot(vW.xz, vec2(abs(gn.z), abs(gn.x))), c = textureLod(tA, vec3(h * .21, vW.y * .013, 12.), 2.).a; diffuseColor.rgb *= 1. - .3 * aire * clamp(1.15 - c * c * uK, 0., .6) * vec3(.88, .96, 1.06); }\n';
// De noche, algunas ventanas de las plantas altas tienen la luz encendida
const VENTANAS = d => `if (uNo > .5 && vI.x == 7. && vW.y > 3.8) { vec2 c = floor(vW.xz / 3. + .5) + floor(vW.y / 2.9) * 7.; float h = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5); if (h > .62) ${d} mix(vec3(1., .62, .28), vec3(.8, .9, 1.), step(.93, h)) * (.25 + .5 * fract(h * 37.)); }\n`;
const rapido = b => s => { base(s); s.uniforms.uSol = { value: SOLV }; s.fragmentShader = 'uniform vec3 uSol[2];\n' + s.fragmentShader.replace(inc('map_fragment'), COL(b) + `if (vI.y < 150.) { ${GN}${INDIRECTA(true)}
    vec3 luz = gc * max(1. + 1.7 * dot(gd, gn), .3); float nl = dot(gn, uSol[0]); if (nl > 0. && g4.a > .004) { vec3 q = enSombra(gn); luz += uSol[1] * nl * (fuera(q) ? 1. : sombra2(q)); }
        luz += linterna(gn); if (vI.x == 5.) { luz += vec3(.17, .18, .05) * aire * (1. - .95 * uNo); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), diffuseColor.rgb, .42) * vec3(1., .88, .92); } diffuseColor.rgb *= luz; if (uC > .5 && (vI.x == 7. || vI.x == 4.)) { vec3 r = reflect(normalize(vW - cameraPosition), gn); float f = vI.x == 7. ? .06 + .6 * pow(1. - abs(dot(gn, r)), 4.) : .28; diffuseColor.rgb = mix(diffuseColor.rgb, aire > .5 ? textureLod(cF, r, 2.5).rgb : textureLod(cD, r, 2.5).rgb, f); } } else { float en = encendida(vI.y); diffuseColor.rgb *= mix(.35 * (1. - .9 * uNo), 1.3, en); }\n${VENTANAS('diffuseColor.rgb +=')}`); };
const pbr = b => s => {
  base(s); s.fragmentShader = DETALLE + s.fragmentShader; const c = T.ShaderChunk, r = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('Sombreador distinto: ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
  r(inc('map_fragment'), GN + INDIRECTA(false) + COL(b) + (b ? '' : `float man = textureLod(tA, vec3(vT * .117 + .37, 12.), 3.).a; man *= man * uK;
diffuseColor.rgb *= mix(1., man, .08 + .18 * aire);
if (vI.x == 9. || vI.x == 10.) { vec2 c = floor(vT); float h = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5) - .5; diffuseColor.rgb *= 1. + h * .05; tx.g = clamp(tx.g + h * .09, .05, 1.); }
if (vI.x == 5.) { float z = clamp((man - 1.) * 1.6, -1., 1.); diffuseColor.rgb *= vec3(.88 + z * .14, .84 + z * .06, .72 - z * .03); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), diffuseColor.rgb, .42) * vec3(1., .88, .92); } // más hondo y saturado: al sol se lavaba
if (vI.x == 8.) diffuseColor.rgb *= mix(vec3(1.), vec3(man, man * .96 + .04, man * .9 + .1), .5);
${LLUVIA}vec3 dt = DT[int(vI.x + .5)]; vec2 dn = vec2(0.); float dl = .5 * log2(max(length(dFdx(vT)) * length(dFdy(vT)), 1e-12)) + 9. + log2(dt.y);
if (dt.z > 0. && dl < 4.5) { vec3 du = vec3(vT * dt.y, dt.x); float da = textureLod(tA, du, dl).a; diffuseColor.rgb *= mix(1., da * da * uK, dt.z); dn = (textureLod(tN, du, dl).xy * 2. - 1.) * dt.z; }
if (abs(gn.y) < .3 && (vI.x == 1. || vI.x == 2. || vI.x == 16.)) { float alt = vW.y < -.05 ? vW.y + 2.4 : vW.y; diffuseColor.rgb *= 1. - (.05 + .13 * aire) * smoothstep(.7, 0., alt + (man - 1.) * .5) * vec3(.8, .95, 1.15); }
`)); // manchas grandes que rompen la repetición
  if (!b) {
    r(inc('roughnessmap_fragment'), 'float roughnessFactor = clamp(tx.g * (1.3 - .3 * man), .05, 1.);');
    r(inc('metalnessmap_fragment'), 'float metalnessFactor = abs(vI.x - 4.) < .1 ? .85 : 0.;');
    r(inc('normal_fragment_maps'), `{ vec2 m = texture(tN, vec3(vT, vI.x)).xy * 2. - 1. + dn; vec3 p1 = dFdx(-vViewPosition), p2 = dFdy(-vViewPosition); vec2 u1 = dFdx(vT), u2 = dFdy(vT);
    vec3 a = cross(p2, normal), b = cross(normal, p1), t = a * u1.x + b * u2.x, q = a * u1.y + b * u2.y; float k = inversesqrt(max(max(dot(t, t), dot(q, q)), 1e-24));
    normal = normalize((t * m.x + q * m.y) * k + normal * sqrt(max(1. - dot(m, m), .04))); }`);
  }
  if (!b) r(inc('lights_physical_fragment'), inc('lights_physical_fragment') + '\nif (vI.x == 7.) material.specularColor = material.specularColorBlended = vec3(.085); if (vI.x == 5.) { material.specularColor *= .14; material.specularColorBlended *= .14; material.specularF90 = .14; }'); // vidrio más reflectante; hojas casi mates
  // Sombra del sol con penumbra suave
  r(inc('lights_fragment_begin'), `float som = 1.; { vec3 q = enSombra(gn); if (g4.a < .004) som = 0.; else if (!fuera(q)) { som = penumbra(q); } }
    som *= smoothstep(-.02, .12, dot(gn, inverseTransformDirection(directionalLights[0].direction, viewMatrix)));\n` + c.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= som;') + '\nvec3 nw = inverseTransformDirection(normal, viewMatrix);\nfloat con = contacto(vW + gn * .06, gn);\nirradiance *= gc * con * max(1. + 1.7 * dot(gd, nw), .3);\nirradiance += PI * linterna(nw);\nif (vI.x == 5.) irradiance += PI * vec3(.22, .22, .05) * (1. - .95 * uNo) * aire * max(.4, dot(-geometryViewDir, directionalLights[0].direction) * .6 + .7);');
  // Reflejos capturados del mapa, atenuados por la luz que de verdad llega a cada punto
  r(inc('lights_fragment_maps'), c.lights_fragment_maps + `
    { vec3 v = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); float ro = material.roughness, lu = dot(gc, vec3(.2126, .7152, .0722)); vec3 mate = gc * con * max(1. + 1.5 * dot(gd, v), .1); radiance = mate;
      if (uC > .5 && ro < .85) { float l = sqrt(ro) * 6.5; float suelo = ${b ? '.25' : 'vI.x == 7. ? .75 : .25'}; vec3 e = aire <= 0. ? textureLod(cD, v, max(l - 1., 0.)).rgb : aire >= 1. ? textureLod(cF, v, l).rgb : mix(textureLod(cD, v, max(l - 1., 0.)).rgb, textureLod(cF, v, l).rgb, aire); e = mix(vec3(dot(e, vec3(.2126, .7152, .0722))), e, .3 + .7 * aire); radiance = mix(e * clamp(lu / (mix(.42, .5, aire) * (1. - .72 * uNo)), suelo, 1.25), mate, smoothstep(.45, .85, ro)); }
      ${b ? '' : 'radiance *= clamp(tc.g * 1.1, .45, 1.);'} }`);
  if (!b) r(inc('emissivemap_fragment'), VENTANAS('totalEmissiveRadiance +=') + 'if (vI.y > 150.) { float en = encendida(vI.y); totalEmissiveRadiance += diffuseColor.rgb * 1.5 * en; diffuseColor.rgb *= mix(vI.y < 154. ? .06 : .8, .1, en); }');
};
function par(o, b) {
  const p = new T.MeshStandardMaterial({ ...o, ...(b && { roughness: .42 }) }), q = new T.MeshBasicMaterial(o), k = b ? '-b' : '';
  p.onBeforeCompile = pbr(b); p.customProgramCacheKey = () => 'pbr' + k; q.onBeforeCompile = rapido(b); q.customProgramCacheKey = () => 'rapido' + k; p.userData.otro = q; q.userData.otro = p; return p;
}
export let VC = par({ vertexColors: true }), VF = par({ vertexColors: true, side: T.DoubleSide }); // volúmenes; suelos y tejados
export function laminas(map) { const a = par({ map }, true); return estado.modo === 'rapido' ? a.userData.otro : a; }
export function barandilla(map) { const a = par({ map, side: T.DoubleSide, alphaTest: .4, alphaToCoverage: true }, true); return estado.modo === 'rapido' ? a.userData.otro : a; }
// Pasada previa de profundidad del mapa: las superficies tapadas no llegan a iluminarse
const previas = []; export function previa(scene) {
  const m = [0, T.DoubleSide].map(side => { const q = new T.MeshBasicMaterial({ side, colorWrite: false, fog: false }); q.onBeforeCompile = s => { s.vertexShader = 'invariant gl_Position;\nattribute vec4 aInfo;\n' + s.vertexShader.replace(inc('project_vertex'), inc('project_vertex') + PRIO); }; return q; });
  for (const o of scene.children.filter(o => o.isMesh && (o.castShadow || o.userData.detalle || o.userData.lamina) && !o.material.alphaTest)) { const p = new T.Mesh(o.geometry, m[o.material.side ? 1 : 0]); p.matrixAutoUpdate = false; p.renderOrder = -1; p.visible = estado.modo !== 'rapido'; o.userData.previa = p; previas.push(p); scene.add(p); }
}
// Cambia todo el juego entre PBR completo y el modo rápido
export function modo(R, scene, m, sinComprimir) {
  if (estado.modo !== m) { const antes = estado.modo || 'pbr'; estado.modo = m; previas.forEach(p => p.visible = m === 'pbr'); if (antes !== m) { VC = VC.userData.otro; VF = VF.userData.otro; scene.traverse(o => { if (o.material?.userData?.otro) o.material = o.material.userData.otro; }); } }
  return cargar(R, m === 'pbr', sinComprimir).catch(e => console.error('Texturas:', e));
}
