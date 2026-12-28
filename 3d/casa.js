// «La Casa por dentro»: maqueta en 3D. Cinco arcos, uno por división, sobre los cimientos (Raíces).
import * as T from './lib/three.module.min.js';
import { cargarLogo } from './logos.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
// centro del hueco de cada habitación: x, base del suelo, radio del arco, altura del arranque
const SALAS = [[-32, 52, 20, 24], [32, 52, 20, 24], [-32, 2, 20, 24], [32, 2, 20, 24], [0, 104, 16, 19]];
export const ORDEN = [2, 3, 0, 1, 4]; // I y II en la planta baja, III y IV arriba, V en el ático

export function montarCasa(caja, alElegir) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; caja.prepend(r.domElement);
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 5, 3000), g = new T.Group(); esc.add(g);
  esc.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; esc.environmentIntensity = .26;
  const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...o });
  const yeso = M(0xEDE3CF), rojo = M(0xA83A2C, { roughness: .55 }), teja = M(0x9A4231), madera = M(0x8A5E3C, { roughness: .6 }), oscura = M(0x5A3B27, { roughness: .6 }), tinta = M(0x22365F, { roughness: .5 }), acero = M(0xAEB6C2, { roughness: .32, metalness: .75 }), papel = M(0xFBF6EA), laton = M(0xC9A66B, { roughness: .3, metalness: .85 }), negro = M(0x20242E, { roughness: .4 });
  const pon = (p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const caj = (p, w, h, d, mat, x, y, z, rx, ry, rz) => pon(p, new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z, rx, ry, rz); // apoyada en y
  const cil = (p, a, h, mat, x, y, z, rx = 0, rz = 0, b = a) => pon(p, new T.CylinderGeometry(a, b, h, 28), mat, x, y, z, rx, 0, rz);

  /* ---- fachada, muros y tejado ---- */
  const f = new T.Shape([[-68, 0], [68, 0], [68, 104], [0, 174], [-68, 104]].map(p => new T.Vector2(...p)));
  for (const [x, y, R, h] of SALAS) { const a = new T.Path(); a.moveTo(x - R, y); a.lineTo(x + R, y); a.lineTo(x + R, y + h); a.absarc(x, y + h, R, 0, Math.PI); a.closePath(); f.holes.push(a); }
  pon(g, new T.ExtrudeGeometry(f, { depth: 5, bevelEnabled: false, curveSegments: 36 }), yeso, 0, 0, 20);
  for (const [x, y, R, h] of SALAS) { // archivolta y piedra clave, como en el Portal
    const s = new T.Shape(); s.moveTo(x - R - 3, y); s.lineTo(x - R, y); s.lineTo(x - R, y + h); s.absarc(x, y + h, R, Math.PI, 0, true); s.lineTo(x + R, y); s.lineTo(x + R + 3, y); s.lineTo(x + R + 3, y + h); s.absarc(x, y + h, R + 3, 0, Math.PI); s.closePath();
    pon(g, new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 36 }), papel, 0, 0, 25);
    const k = new T.Shape([[-3.2, 6], [3.2, 6], [1.8, -2], [-1.8, -2]].map(p => new T.Vector2(...p))); pon(g, new T.ExtrudeGeometry(k, { depth: 3, bevelEnabled: false }), rojo, x, y + h + R, 25); }
  caj(g, 3, 104, 42, yeso, -66.5, 0, 0); caj(g, 3, 104, 42, yeso, 66.5, 0, 0);
  pon(g, new T.ExtrudeGeometry(new T.Shape([[-68, 0], [68, 0], [68, 104], [0, 174], [-68, 104]].map(p => new T.Vector2(...p))), { depth: 2, bevelEnabled: false }), yeso, 0, 0, -23);
  const largo = Math.hypot(68, 70) + 9, ang = Math.atan2(70, 68); for (const l of [-1, 1]) pon(g, new T.BoxGeometry(largo, 4, 58), teja, l * 36.5, 139.5, 2, 0, 0, -l * ang);
  caj(g, 142, 3, 4, papel, 0, 49, 25.5); caj(g, 142, 3, 4, papel, 0, 101, 25.5);
  caj(g, 150, 3, 62, yeso, 0, -3, 4); caj(g, 60, 2, 12, papel, 0, -3, 38); caj(g, 9, 24, 9, yeso, 40, 142, -8); caj(g, 12, 3, 12, teja, 40, 165, -8);

  /* ---- habitaciones ---- */
  const COLOR = [0x4F6136, 0xE9E3D6, 0x31487E, 0x7A3127, 0x39456A], luces = [], salas = [], gira = [];
  SALAS.forEach(([x, y, R], i) => { const s = new T.Group(); s.position.set(x, y, 0); g.add(s); salas.push(s); const at = i === 4, w = at ? 44 : 62, h = at ? 37 : 47;
    const c = new T.Mesh(new T.BoxGeometry(w, h, 41), M(COLOR[i], { side: T.BackSide, roughness: .95 })); c.position.y = h / 2; c.receiveShadow = true; s.add(c);
    caj(s, w - .4, .5, 40.6, i === 1 ? M(0xC9A67A) : madera, 0, 0, 0).castShadow = false;
    const l = new T.PointLight(0xFFD7A0, 900, 90, 1.5); l.position.set(0, h - 9, 8); s.add(l); luces.push(l);
    if (i === 4) { const vela = pon(s, new T.SphereGeometry(1.7, 16, 12), new T.MeshBasicMaterial({ color: 0xFFE9BF }), 0, h - 9, 0); vela.castShadow = false; cil(s, .2, 9, laton, 0, h - 4, 0); } });
  { // I · imprenta
    const s = salas[2]; caj(s, 34, 8, 14, tinta, 1, 0, -6); caj(s, 9, 21, 14, tinta, -10, 0, -6); caj(s, 9, 21, 14, tinta, 8, 0, -6);
    for (const [a, x, y] of [[3.4, -1, 12], [3.4, -1, 19.2], [2, -1, 25]]) gira.push([cil(s, a, 9.6, acero, x, y, -6, 0, Math.PI / 2), 1]); // rodillos entre los cuerpos
    for (const x of [-10, 8]) { caj(s, 6, 5, .8, papel, x, 12, 1.2); pon(s, new T.SphereGeometry(.8, 12, 8), rojo, x, 8, 1.4); }
    for (let i = 0; i < 9; i++) caj(s, 13, .7, 9, i % 3 ? papel : M(0xD9CDB4), 5 + Math.sin(i) * .5, i * .75, 12, 0, .1); for (let i = 0; i < 5; i++) caj(s, 9, .7, 8, papel, -11, i * .75, 11, 0, -.15);
    s.userData.hoja = caj(s, 8, .15, 8, papel, -1, 15.6, -2); }
  { // II · editorial: la biblioteca
    const s = salas[3]; const az = n => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); }; caj(s, 52, 42, 1, oscura, 0, 0, -19.5);
    const lomos = [0x22365F, 0xA83A2C, 0xD9C9A3, 0x4F6136, 0xB98B45, 0xF1E8D6, 0x6D2A22], inst = new T.InstancedMesh(new T.BoxGeometry(1, 1, 5), M(0xffffff, { roughness: .7 }), 190), m = new T.Matrix4(), col = new T.Color(); let n = 0;
    for (let e = 0; e < 5; e++) { caj(s, 52, 1, 8, madera, 0, e * 8.4, -15); for (let x = -25; x < 24.5 && n < 190;) { const a = 1 + az(n) * 1.1, h = 5 + az(n + 50) * 2.2; m.makeScale(a * .92, h, 1).setPosition(x + a / 2, e * 8.4 + 1 + h / 2, -14.5); inst.setMatrixAt(n, m); inst.setColorAt(n, col.set(lomos[az(n + 9) * 7 | 0])); n++; x += a; } }
    inst.count = n; inst.castShadow = inst.receiveShadow = true; s.add(inst); for (const x of [-26, 26]) caj(s, 1.2, 42, 8, madera, x, 0, -15);
    caj(s, 20, 1.2, 11, oscura, -1, 11, 7); for (const [x, z] of [[-10, 3], [8, 3], [-10, 11], [8, 11]]) caj(s, 1.1, 11, 1.1, oscura, x, 0, z);
    for (const l of [-1, 1]) pon(s, new T.BoxGeometry(4.6, .6, 6.4), papel, -2 + l * 2.2, 13.1, 8, .12, 0, l * .16); caj(s, 5, 1.1, 6.5, rojo, 5.6, 12.2, 6, 0, .3); caj(s, 4.6, 1, 6, tinta, 5.6, 13.3, 6, 0, .05); }
  { // III · educación y memoria: pizarra, pupitres y archivo
    const s = salas[0]; caj(s, 27, 16, .8, madera, -6, 15, -19.6); caj(s, 25, 14, .9, M(0x26382F, { roughness: .9 }), -6, 16, -19.3); for (let i = 0; i < 3; i++) caj(s, 16 - i * 4, .5, .2, papel, -9 - i, 26 - i * 3.4, -18.7);
    caj(s, 13, 32, 9, oscura, 16, 0, -14); for (let i = 0; i < 4; i++) { caj(s, 11.4, 6.6, .8, madera, 16, 1 + i * 7.7, -9.3); caj(s, 4, .8, .7, laton, 16, 4 + i * 7.7, -8.7); }
    caj(s, 18, 1.1, 9, madera, -6, 11, 5); for (const x of [-14, 2]) caj(s, 1.2, 11, 7, madera, x, 0, 5); caj(s, 5, 3.6, 5, rojo, 1, 12.1, 5); caj(s, 6, .8, 5, papel, -7, 12.1, 6, 0, .2);
    cil(s, .5, 4, laton, -12, 14, 4); gira.push([pon(s, new T.SphereGeometry(3.2, 26, 18), M(0x4F79A8, { roughness: .4 }), -12, 18.4, 4), 2]); const an = pon(s, new T.TorusGeometry(3.7, .22, 8, 40), laton, -12, 18.4, 4, 0, .3, 0); an.castShadow = false; }
  { // IV · galería
    const s = salas[1]; const cuadro = (x, y, w, h, dib) => { const c = document.createElement('canvas'); c.width = w * 14; c.height = h * 14; dib(c.getContext('2d'), c.width, c.height); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; caj(s, w + 1.8, h + 1.8, 1, negro, x, y - .9, -19.4); pon(s, new T.PlaneGeometry(w, h), M(0xffffff, { map: t }), x, y + h / 2, -18.8).castShadow = false; };
    cuadro(-15.5, 12, 13, 18, (q, w, h) => { q.fillStyle = '#E9DDC2'; q.fillRect(0, 0, w, h); for (let i = 0; i < 22; i++) { q.fillStyle = i % 2 ? '#22365F' : '#A83A2C'; q.fillRect(i * w / 22, h * .12 + Math.abs(i - 11) * 5, w / 44, h * .7); } });
    cuadro(3, 13, 16, 15, (q, w, h) => { q.fillStyle = '#C98A2D'; q.fillRect(0, 0, w, h); q.fillStyle = '#7A3127'; q.beginPath(); q.arc(w * .5, h * .62, h * .3, 0, 7); q.fill(); q.fillStyle = '#F6E7C4'; q.beginPath(); q.arc(w * .66, h * .3, h * .13, 0, 7); q.fill(); q.fillStyle = '#22365F'; q.fillRect(0, h * .78, w, h * .22); });
    cuadro(19.5, 13, 9, 16, (q, w, h) => { q.fillStyle = '#22365F'; q.fillRect(0, 0, w, h); ['#E9DDC2', '#C98A2D', '#A83A2C', '#5A6E47'].forEach((k, i) => { q.fillStyle = k; q.fillRect(w * .16 + i * 9, h * (.12 + i * .2), w * .5, h * .14); }); });
    caj(s, 7, 11, 7, papel, 11, 0, 5); gira.push([pon(s, new T.TorusKnotGeometry(2.6, .8, 90, 12, 2, 3), laton, 11, 15.8, 5), 2]); caj(s, 16, 1.4, 6, oscura, -9, 5, 9); for (const x of [-15, -3]) caj(s, 1.2, 5, 5, negro, x, 0, 9); }
  { // V · taller digital
    const s = salas[4]; const c = document.createElement('canvas'); c.width = 256; c.height = 160; const q = c.getContext('2d'); q.fillStyle = '#F2ECDF'; q.fillRect(0, 0, 256, 160); q.fillStyle = '#1C2B4B'; q.fillRect(0, 0, 256, 78);
    q.strokeStyle = '#F2ECDF'; q.lineWidth = 5; q.beginPath(); q.moveTo(108, 66); q.lineTo(108, 36); q.arc(128, 36, 20, Math.PI, 0); q.lineTo(148, 66); q.stroke(); q.fillStyle = '#C9705F'; q.fillRect(123, 9, 10, 13); q.fillStyle = '#B9AE97'; for (let i = 0; i < 3; i++) { q.fillRect(22 + i * 74, 92, 62, 34); q.fillRect(22 + i * 74, 134, 44, 6); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; caj(s, 30, 1.2, 12, madera, 0, 10, -3); for (const x of [-14, 14]) caj(s, 1.2, 10, 10, madera, x, 0, -3);
    caj(s, 18, 11.6, 1, negro, 0, 14, -6); caj(s, 2, 3, 1.4, negro, 0, 11.2, -6); caj(s, 7, .5, 4, negro, 0, 11.2, -6); pon(s, new T.PlaneGeometry(16.8, 10.4), new T.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 19.8, -5.4).castShadow = false;
    caj(s, 11, .5, 3.6, papel, 0, 11.2, 0); caj(s, 4, 1.2, 5, rojo, 10.5, 11.2, -2, 0, .3); cil(s, .3, 7, laton, -11, 14.5, -4); cil(s, .6, 2.6, laton, -11, 18.6, -4, 0, 0, 2.6); caj(s, 8, 1.2, 7, tinta, 1, 6, 9); cil(s, .7, 6, negro, 1, 3, 9); }

  /* ---- cada empresa con su logotipo en relieve, como rótulo colgado del arco ---- */
  const rotulos = []; [['vel', 25, 12.6], ['galeria', 29, 11.5], ['ogc', 20, 12.4], ['lfc', 23, 14]].forEach(([n, w, h], i) => { const p = new T.Group(); p.position.set(0, 44, 21); salas[i].add(p); rotulos.push(p);
    const y = -4.5 - h; caj(p, w + 1.2, h + 1.2, 1, laton, 0, y - .6, -.35); caj(p, w, h, 1.2, papel, 0, y, 0); for (const l of [-1, 1]) cil(p, .22, 6, laton, l * w * .32, -2, 0);
    cargarLogo(T, n).then(L => { const k = Math.min((w - 3) / L.ancho, h - 2.6); const m = L.malla(M(0x1C2B4B, { roughness: .35 }), .09); m.scale.set(k, k, 7); m.position.set(0, y + h / 2, .6); m.traverse(o => { o.castShadow = o.receiveShadow = true; }); p.add(m); }).catch(() => {}); });

  /* ---- cimientos: la tierra, las raíces y la semilla ---- */
  const tierra = M(0x18233F, { roughness: 1 }); caj(g, 190, 46, 70, tierra, 0, -49.1, 11);
  const raices = [[-74, -30], [-52, -42], [-26, -44], [26, -44], [54, -41], [76, -28], [-40, -18], [42, -17]];
  raices.forEach(([x, y], i) => pon(g, new T.TubeGeometry(new T.CatmullRomCurve3([[0, -13, 46], [x * .3, -14 + y * .12, 47.5], [x * .68, y * .62 - 4, 46.6], [x, y, 46.2]].map(p => new T.Vector3(...p))), 36, i > 5 ? .9 : 1.5, 8), papel));
  const semilla = pon(g, new T.ExtrudeGeometry(new T.Shape([[-5, 6], [5, 6], [2.9, -7], [-2.9, -7]].map(p => new T.Vector2(...p))), { depth: 5, bevelEnabled: true, bevelSize: .4, bevelThickness: .4 }), M(0xB9402F, { emissive: 0x7A1F14, emissiveIntensity: .5 }), 0, -14, 45);

  const sol = new T.DirectionalLight(0xFFEBCB, 1.9); sol.position.set(-150, 230, 260); sol.target.position.set(0, 60, 0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 60, far: 700 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .4; esc.add(sol, sol.target); const luna = new T.DirectionalLight(0x8FA9E8, .9); luna.position.set(200, 90, -60); esc.add(luna);

  /* ---- vistas: 0 a 4 divisiones, 5 raíces ---- */
  const centro = i => i === 5 ? [0, -14, 40] : [SALAS[ORDEN[i]][0], SALAS[ORDEN[i]][1] + (i === 4 ? 18 : 22), 8];
  const marca = i => i === 5 ? [0, -14, 51] : (([x, y, R, h]) => [x, y + h + R + 2, 29])(SALAS[ORDEN[i]]);
  const botones = [...caja.querySelectorAll('button')];
  let W = 1, H = 1, sel = -1, meta = null, vis = { x: 0, y: 60, z: 0, d: 700 }, id = 0, dentro = false, tira = 0, agarre = null, recorrido = 0, antes = 0;
  function vista() { const t = Math.tan(cam.fov * Math.PI / 360), a = W / H; if (sel < 0) return { x: 0, y: 62, z: 0, d: Math.max(236 / (2 * t), 172 / (2 * t * a)) + 25 };
    const [x, y, z] = centro(sel), w = sel === 5 ? 176 : sel === 4 ? 52 : 60, h = sel === 5 ? 74 : 60; return { x, y, z, d: Math.max(h / (2 * t), w / (2 * t * a)) + 20 }; }
  const ro = new ResizeObserver(() => { W = caja.clientWidth || 1; H = caja.clientHeight || 1; r.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); const n = vista(); if (!meta) vis = { ...n, d: n.d * 1.25 }; meta = n; }); ro.observe(caja);
  const v3 = new T.Vector3();
  function cuadro(ms) { id = dentro ? requestAnimationFrame(cuadro) : 0; const dt = Math.min(.05, (ms - antes) / 1000); antes = ms; if (!meta) return; const L = quieto ? 1 : 1 - Math.exp(-dt * 3.2);
    for (const k in vis) vis[k] += (meta[k] - vis[k]) * L; if (agarre === null) tira *= .97;
    const s = ms / 1000, a = (quieto ? .16 : Math.sin(s * .32) * (sel < 0 ? .26 : .1)) + tira; cam.position.set(vis.x + Math.sin(a) * vis.d, vis.y + vis.d * (sel < 0 ? .09 : .04), vis.z + Math.cos(a) * vis.d); cam.lookAt(vis.x, vis.y, vis.z);
    luces.forEach((l, i) => { const q = sel < 0 || sel === 5 ? 900 : ORDEN[sel] === i ? 1350 : 260; l.intensity += (q - l.intensity) * L; }); semilla.material.emissiveIntensity = .5 + (quieto ? 0 : Math.sin(s * 2) * .25);
    if (!quieto) { rotulos.forEach((p, i) => p.rotation.x = Math.sin(s * .9 + i * 1.7) * .025); gira.forEach(([m, e]) => e === 1 ? m.rotateY(dt * 1.6) : m.rotation.y += dt * .5); const h = salas[2].userData.hoja; h.position.z = -11 + (s * 6 % 16); }
    r.render(esc, cam); caja.dataset.listo = 1;
    botones.forEach((b, i) => { v3.set(...marca(i)).project(cam); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H; b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.style.visibility = x < 16 || x > W - 16 || y < 16 || y > H - 16 ? 'hidden' : 'visible'; }); }
  new IntersectionObserver(([e]) => { dentro = e.isIntersecting; if (dentro && !id) { antes = performance.now(); id = requestAnimationFrame(cuadro); } }, { rootMargin: '100px' }).observe(caja);

  caja.addEventListener('pointerdown', e => { agarre = e.clientX; recorrido = 0; });
  addEventListener('pointermove', e => { if (agarre === null) return; const d = e.clientX - agarre; recorrido += Math.abs(d); tira = Math.max(-.6, Math.min(.6, tira - d * .004)); agarre = e.clientX; });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => agarre = null);
  const rayo = new T.Raycaster(); r.domElement.addEventListener('click', e => { if (recorrido > 8) return; const q = caja.getBoundingClientRect(); rayo.setFromCamera(new T.Vector2((e.clientX - q.left) / W * 2 - 1, 1 - (e.clientY - q.top) / H * 2), cam);
    const p = rayo.intersectObject(g, true)[0]?.point; if (!p) return alElegir(-1); if (p.y < -3) return alElegir(5); const i = ORDEN.findIndex(j => { const [x, y, R, h] = SALAS[j]; return Math.abs(p.x - x) < R + 6 && p.y > y - 2 && p.y < y + h + R + 8; }); if (i >= 0) alElegir(i); });
  return { ver(i) { sel = i; meta = vista(); botones.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); } };
}
