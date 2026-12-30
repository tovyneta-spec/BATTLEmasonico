// Saca public/img/<objeto>.webp de los modelos reales del juego. Uso: node herramientas/iconos.cjs (necesita Playwright)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), PORT = 3719;
(async () => {
  const s = spawn('node', ['servidor.js'], { cwd: R, env: { ...process.env, PORT } }); await new Promise(r => s.stdout.once('data', r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 640, height: 480 } });
  await p.goto(`http://localhost:${PORT}/?test&pbr`); await p.waitForFunction(() => window.__t && __t.info().listo); await p.waitForTimeout(3000);
  const L = await p.evaluate(async () => {
    const W = await import('./world.js'), M = await import('./shared/map.js'), { R, scene, cam } = __t, vm = cam.children[0], o = {}, C = c => scene.fog.color.clone().setHex(c), foto = async bg => { scene.background = C(bg); R.render(scene, cam); const i = new Image(); i.src = R.domElement.toDataURL(); await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, k.width, k.height); };
    window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 300)); scene.children.forEach(c => { if (!c.isLight) c.visible = false; }); cam.visible = vm.visible = true;
    R.setPixelRatio(1); R.setSize(640, 480, false); cam.aspect = 4 / 3; cam.fov = 24; cam.updateProjectionMatrix(); cam.position.set(M.X(1190), 1.6, M.Z(748)); cam.rotation.set(0, 0, 0); __t.expo();
    for (const [k, ry] of Object.entries({ tizas: 1.05, grapa: 1.05, globo: .3, balon: .5, extin: .9, tira: .45, bocata: .35, refresco: .3, mochila: .5 })) {
      const g = W.itemGeo(k); g.computeBoundingSphere(); const c = g.boundingSphere.center, r = g.boundingSphere.radius; vm.geometry = g; vm.rotation.set(.18, ry, 0); vm.position.copy(c).applyEuler(vm.rotation).negate(); vm.position.z -= r / Math.sin(12 * Math.PI / 180) * ({ balon: 1.12, globo: 1.12, refresco: 1.08, mochila: 1.02 }[k] || .93);
      const n = await foto(0), w = await foto(0xffffff), k2 = document.createElement('canvas'); k2.width = 640; k2.height = 480; const x = k2.getContext('2d'), d = x.createImageData(640, 480), f0 = n.data[1], f1 = w.data[1];
      for (let i = 0; i < d.data.length; i += 4) { const a = Math.max(0, Math.min(1, 1 - (w.data[i + 1] - n.data[i + 1]) / (f1 - f0))); for (let j = 0; j < 3; j++) d.data[i + j] = a ? Math.min(255, (n.data[i + j] - f0 * (1 - a)) / a) : 0; d.data[i + 3] = a * 255; }
      x.putImageData(d, 0, 0); const q = document.createElement('canvas'); q.width = 320; q.height = 240; const y = q.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(k2, 0, 0, 320, 240); o[k] = q.toDataURL('image/webp', .9);
    } return o; });
  for (const k in L) fs.writeFileSync(path.join(R, 'public/img', k + '.webp'), Buffer.from(L[k].split(',')[1], 'base64')); await b.close(); s.kill();
})().catch(e => { console.error(e); process.exit(1); });
