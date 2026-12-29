// El Portal en 3D: el símbolo de Casa Capriles extruido desde su propio trazado.
import * as T from './lib/three.module.min.js';
import { SVGLoader } from './lib/SVGLoader.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const tramo = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const suave = t => t * t * (3 - 2 * t);
const rebote = t => 1 - Math.pow(1 - t, 3) * Math.cos(t * 7);

function grano() { // piedra: grano fino procedural
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), d = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 200 + Math.random() * 55; d.data.set([v, v, v, 255], i * 4); }
  g.putImageData(d, 0, 0); g.globalAlpha = .35;
  for (let i = 0; i < 260; i++) { const r = 2 + Math.random() * 16; g.fillStyle = Math.random() < .5 ? '#fff' : '#999'; g.beginPath(); g.ellipse(Math.random() * n, Math.random() * n, r * 2, r * .5, .2, 0, 7); g.globalAlpha = .05; g.fill(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 45, 1 / 45); return t;
}

export function montarPortal(caja, svgSimbolo) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.06;
  caja.append(r.domElement);
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 2000);
  const pm = new T.PMREMGenerator(r); esc.environment = pm.fromScene(new RoomEnvironment(), .04).texture; esc.environmentIntensity = .34;

  const g = new T.Group(); esc.add(g);
  const tex = grano();
  const piedra = new T.MeshStandardMaterial({ color: 0xEADFC9, roughness: .78, roughnessMap: tex, bumpMap: tex, bumpScale: .5 });
  const letra = new T.MeshStandardMaterial({ color: 0xF6EFDF, roughness: .42, metalness: .05, transparent: true });
  const clave = new T.MeshStandardMaterial({ color: 0xA83A2C, roughness: .5, bumpMap: tex, bumpScale: .3, transparent: true });
  const madera = new T.MeshStandardMaterial({ color: 0x20335E, roughness: .5, metalness: .12 });
  const laton = new T.MeshStandardMaterial({ color: 0xC9A66B, roughness: .3, metalness: .85 });

  // del trazado del logo (y hacia abajo) a la escena (base en y=0, centro en x=0)
  const aEscena = geo => { geo.scale(1, -1, 1); geo.translate(-60, 146, 0); // el espejo invierte las caras
    const p = geo.attributes; for (const k in p) { const a = p[k], s = a.itemSize, v = a.array; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < s; j++) { const q = (i + 1) * s + j, w = (i + 2) * s + j, t = v[q]; v[q] = v[w]; v[w] = t; } }
    geo.computeVertexNormals(); return geo; };
  const extruir = (formas, fondo, bisel, z, mat, seg = 40) => {
    const geo = aEscena(new T.ExtrudeGeometry(formas, { depth: fondo, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 3, curveSegments: seg }));
    const m = new T.Mesh(geo, mat); m.position.z = z; m.castShadow = m.receiveShadow = true; return m; };
  const formas = sel => new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${sel}"/></svg>`).paths.flatMap(p => SVGLoader.createShapes(p));
  const trazos = svgSimbolo.querySelector('.t').getAttribute('d').match(/M[^M]+/g);

  g.add(extruir(formas(trazos[0]), 20, .3, -12, piedra));
  const piedraClave = extruir(formas(svgSimbolo.querySelector('.k').getAttribute('d')), 25, .5, -13.5, clave); g.add(piedraClave);
  const letras = new T.Group(); g.add(letras);
  letras.add(extruir(formas(trazos[1]), 4, .35, 0, letra, 24), extruir(formas(trazos[2]), 5.2, .3, 0, letra, 24));
  const escalon = new T.Mesh(new T.BoxGeometry(122, 3, 44), piedra); escalon.position.set(0, -1.5, 0); escalon.receiveShadow = escalon.castShadow = true; g.add(escalon);

  // dos hojas dentro del medio punto (radio 35.6)
  const R = 35.6, hojas = [-1, 1].map(l => {
    const h = new T.Group(); h.position.set(l * R, 0, 0); g.add(h);
    const contorno = m => { const s = new T.Shape(), rr = R - m, x0 = .25 + m; // x0: junto a la junta central
      const yb = 4 + m; s.moveTo(-l * R + l * x0, yb); s.lineTo(-l * m, yb); s.lineTo(-l * m, 82);
      const a1 = Math.acos(x0 / rr); for (let i = 1; i <= 28; i++) { const a = a1 * i / 28; s.lineTo(-l * R + l * rr * Math.cos(a), 82 + rr * Math.sin(a)); }
      s.closePath(); return s; };
    const hoja = new T.Mesh(new T.ExtrudeGeometry(contorno(0), { depth: 2.4, bevelEnabled: false }), madera); hoja.castShadow = hoja.receiveShadow = true; h.add(hoja);
    for (const [a, b] of [[3, 3.9], [6, 6.5]]) { const f = contorno(a); f.holes.push(new T.Path(contorno(b).getPoints())); const m = new T.Mesh(new T.ExtrudeGeometry(f, { depth: .7, bevelEnabled: false }), madera); m.position.z = 2.4; m.castShadow = true; h.add(m); }
    const pomo = new T.Mesh(new T.SphereGeometry(1.3, 20, 14), laton); pomo.position.set(-l * (R - 3.2 * .5 - .2), 48, 4); pomo.castShadow = true; h.add(pomo);
    return h; });

  // luz cálida del interior
  const hueco = new T.Shape(); hueco.moveTo(-35.8, 4); hueco.lineTo(35.8, 4); hueco.lineTo(35.8, 82); hueco.absarc(0, 82, 35.8, 0, Math.PI); hueco.closePath();
  const brillo = new T.Mesh(new T.ShapeGeometry(hueco, 40), new T.MeshBasicMaterial({ color: 0xFFF6E2, toneMapped: false })); brillo.position.z = -12.6; g.add(brillo);
  const muro = new T.Shape([[-300, -20], [300, -20], [300, 300], [-300, 300]].map(p => new T.Vector2(...p))); muro.holes.push(new T.Path(hueco.getPoints(30)));
  const ciego = new T.Mesh(new T.ShapeGeometry(muro, 30), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide, shadowSide: T.BackSide })); ciego.position.z = -11; ciego.castShadow = true; g.add(ciego);
  const foco = new T.SpotLight(0xFFBE72, 0, 700, .62, .5, 0); foco.position.set(0, 120, -170); foco.target.position.set(0, 0, 70);
  foco.castShadow = true; foco.shadow.mapSize.set(1024, 1024); foco.shadow.camera.near = 60; foco.shadow.camera.far = 600; foco.shadow.bias = -.002; g.add(foco, foco.target);

  // suelo: se funde con la noche
  const cs = document.createElement('canvas'); cs.width = cs.height = 256; const gs = cs.getContext('2d'), gr = gs.createRadialGradient(128, 128, 10, 128, 128, 126);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#bbb'); gr.addColorStop(1, '#000'); gs.fillStyle = gr; gs.fillRect(0, 0, 256, 256);
  const suelo = new T.Mesh(new T.PlaneGeometry(620, 620), new T.MeshStandardMaterial({ color: 0x2A3C66, roughness: .62, metalness: .1, alphaMap: new T.CanvasTexture(cs), transparent: true, depthWrite: false }));
  suelo.rotation.x = -Math.PI / 2; suelo.position.y = -3.05; suelo.receiveShadow = true; esc.add(suelo);

  const sol = new T.DirectionalLight(0xFFF0DA, 2.5); sol.position.set(-120, 210, 190); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -130, right: 130, top: 170, bottom: -60, near: 50, far: 600 }); sol.shadow.bias = -.0008; sol.shadow.normalBias = .3; sol.shadow.radius = 5; esc.add(sol); sol.target.position.set(0, 60, 0); esc.add(sol.target);
  const contra = new T.DirectionalLight(0x8FA9E8, 1.3); contra.position.set(170, 120, -140); esc.add(contra);

  let W = 1, H = 1, dist = 400, alza = 0;
  function medir() { W = caja.clientWidth || 1; H = caja.clientHeight || 1; r.setSize(W, H); cam.aspect = W / H;
    // en vertical, el símbolo ocupa la parte alta y deja sitio al nombre
    const ocupa = W < H ? .5 : .56, tan = Math.tan(cam.fov * Math.PI / 360);
    dist = Math.max(140 / (2 * tan * ocupa), 126 / (2 * tan * cam.aspect * .8)); alza = W < H ? .15 : .175; cam.updateProjectionMatrix();
    // la piedra clave nunca toca el menú ni el umbral el nombre: si no cabe, el Portal se aleja un poco
    const c = caja.getBoundingClientRect().top, menu = document.querySelector('.cab'), nombre = document.querySelector('.umbral .logo'); if (!menu || !nombre) return;
    const techo = menu.getBoundingClientRect().bottom - c + 22, piso = nombre.getBoundingClientRect().top - c - 14, y = (py, pz) => { const p = new T.Vector3(0, py, pz).project(cam); return (1 - p.y) / 2 * H; };
    cam.clearViewOffset(); let sube, baja; for (let i = 0; i < 40; i++) { cam.position.set(0, 90, dist); cam.lookAt(0, 74, 0); cam.updateMatrixWorld(); sube = y(132.5, 14); baja = y(-3, 24); if (baja - sube <= piso - techo) break; dist *= 1.02; }
    alza = Math.min(alza, (sube - techo) / H); alza = Math.max(alza, (baja - piso) / H); }
  const ro = new ResizeObserver(medir); ro.observe(caja); medir();

  let giro = 0, tira = 0, vel = 0, agarre = null, puntero = 0;
  caja.addEventListener('pointerdown', e => { agarre = e.clientX; });
  addEventListener('pointermove', e => { puntero = (e.clientX / innerWidth - .5); if (agarre !== null) { vel = (e.clientX - agarre) * .006; tira += vel; agarre = e.clientX; } });
  addEventListener('pointerup', () => agarre = null); addEventListener('pointercancel', () => agarre = null);

  let t0 = performance.now(), abre = null, hecho = null, vivo = true, id = 0, paso = 0;
  const DUR = quieto ? 900 : 4200;
  function cuadro(ahora) {
    id = vivo ? requestAnimationFrame(cuadro) : 0;
    const t = (ahora - t0) / 1000, e = quieto ? 1 : 0;
    const a = abre === null ? 0 : Math.min(1, (ahora - abre) / DUR);
    if (agarre === null) tira *= .965; tira = Math.max(-1, Math.min(1, tira));
    const mece = quieto ? -.32 : Math.sin(t * .42 - 1.1) * .42 + puntero * .12;
    giro = (mece + tira * .8) * (1 - suave(tramo(a, 0, .4))); g.rotation.y = giro;
    const cae = e || rebote(tramo(t, .9, 2)); piedraClave.position.y = (1 - cae) * 12; clave.opacity = e || suave(tramo(t, .9, 1.4)); piedraClave.visible = e || t > .9;
    const sale = e || suave(tramo(t, .3, 1.6)), seVa = suave(tramo(a, .04, .3));
    letras.position.z = -1.5 + sale * 5 + seVa * 16; letra.opacity = 1 - seVa; letras.visible = seVa < 1; letras.children.forEach(m => m.castShadow = seVa < .3);
    const p = suave(tramo(a, .12, .72)), rendija = (e || suave(tramo(t, 1.6, 3))) * .035;
    hojas.forEach((h, i) => h.rotation.y = (i ? 1 : -1) * (rendija + p * 1.5)); // se abren hacia quien llega
    foco.intensity = 1.6 + p * 9;
    const v = Math.pow(suave(tramo(a, .3, 1)), 1.6), d = (dist * (1.12 - .12 * (e || suave(tramo(t, 0, 2.6))))) * (1 - v) + 2 * v;
    const alto = 74 * (1 - v) + 62 * v; cam.position.set(0, alto + 16 * (1 - v), d); cam.lookAt(0, alto * (1 - v) + 62 * v, 0);
    const s = alza * (1 - suave(tramo(a, .1, .8))); cam.setViewOffset(W, H, 0, H * s, W, H);
    r.render(esc, cam); caja.dataset.listo = 1;
    if (a >= .93 && hecho) { const h = hecho; hecho = null; h(); }
  }
  const andar = si => { if (si && !vivo) { vivo = true; id = requestAnimationFrame(cuadro); } if (!si) { vivo = false; cancelAnimationFrame(id); } };
  id = requestAnimationFrame(cuadro);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && vivo) { cancelAnimationFrame(id); id = requestAnimationFrame(cuadro); } });
  return { abrir: () => new Promise(ok => { abre = performance.now(); hecho = ok; }), parar: () => andar(false),
    volver: () => { abre = null; t0 = performance.now() - 2000; andar(true); } };
}
