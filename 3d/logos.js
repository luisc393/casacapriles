// Los logotipos de la Casa en relieve, extruidos desde sus vectores originales (no se redibujan ni se deforman).
import * as T from './lib/three.module.min.js';
import { SVGLoader } from './lib/SVGLoader.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, guardados = {};

// devuelve el logotipo con alto 1, centrado; malla(material, fondo) lo levanta en relieve
export function cargarLogo(_, n) { return guardados[n] ??= fetch(new URL(`./logos/${n}.svg`, import.meta.url)).then(r => { if (!r.ok) throw Error(n); return r.text(); }).then(t => {
  const d = new SVGLoader().parse(t), [x, y, w, h] = t.match(/viewBox="([^"]+)"/)[1].split(/[ ,]+/).map(Number), trazos = d.paths.map(p => [SVGLoader.createShapes(p), p.userData.style.fill]);
  return { ancho: w / h, malla(material, fondo) { const b = fondo * h * .06, grupo = new T.Group(); for (const [formas, color] of trazos) { const g = new T.ExtrudeGeometry(formas, { depth: fondo * h, curveSegments: 7, bevelEnabled: true, bevelThickness: b, bevelSize: h * .0016, bevelOffset: -h * .0016, bevelSegments: 2 });
    g.translate(-x - w / 2, -y - h / 2, -fondo * h - b); g.scale(1 / h, -1 / h, -1 / h);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * h / w + .5, p.getY(i) + .5); // la imagen de color cae sobre todo el logotipo
    grupo.add(new T.Mesh(g, material(color))); } return grupo; } }; }); }

// la franja «Nuestros sellos»: un lienzo en píxeles sobre los enlaces de siempre
export async function montarSellos(caja) {
  const enlaces = [...caja.querySelectorAll('[data-logo]')], L = await Promise.all(enlaces.map(a => cargarLogo(T, a.dataset.logo)));
  const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = T.NeutralToneMapping; caja.append(r.domElement);
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 10, 9000); esc.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; esc.environmentIntensity = .75;
  const luz = new T.DirectionalLight(0xFFF3DF, 2.2); luz.position.set(-.6, .9, 1); esc.add(luz);
  // colores propios: OGC con sus degradados, Venezuela Entrelíneas con su azul y su gris; la editorial y la galería, en tinta con canto dorado
  const laca = o => new T.MeshPhysicalMaterial({ roughness: .4, clearcoat: .35, clearcoatRoughness: .35, ...o }), canto = new T.MeshStandardMaterial({ color: 0xB48A4A, roughness: .35, metalness: .6 }), tinta = laca(), azul = [laca(), laca()], gris = [laca({ color: 0x9E9FA1 }), laca({ color: 0x6C6D70 })];
  const img = await new T.TextureLoader().loadAsync(new URL('./logos/ogc-color.jpg', import.meta.url).href); img.colorSpace = T.SRGBColorSpace; img.anisotropy = 8; const ogc = [laca({ map: img }), laca({ map: img, color: 0x8C8C8C })];
  const pintura = { ogc: () => ogc, vel: c => /9e9fa1/i.test(c) ? gris : azul }, mallas = L.map((l, i) => { const m = l.malla(pintura[enlaces[i].dataset.logo] ?? (() => [tinta, canto]), .042); esc.add(m); return m; });
  let W = 1, H = 1, px = 0, py = 0, id = 0, dentro = false, sobre = -1; caja.classList.add('relieve');
  const tinte = () => { const c = getComputedStyle(document.documentElement).getPropertyValue('--tinta').trim() || '#1C2B4B', t = document.documentElement.dataset.theme, noche = t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
    tinta.color.set(c); azul[0].color.set(noche ? c : '#26327A'); azul[1].color.set(azul[0].color).multiplyScalar(.6); }; tinte(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tinte); new MutationObserver(tinte).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  function medir() { W = caja.clientWidth; H = caja.clientHeight; r.setSize(W, H); cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(Math.PI / 18); cam.updateProjectionMatrix(); const c = caja.getBoundingClientRect();
    enlaces.forEach((a, i) => { const q = a.getBoundingClientRect(), k = Math.min(q.height, q.width / L[i].ancho); mallas[i].scale.setScalar(k); mallas[i].position.set(q.left + q.width / 2 - c.left - W / 2, H / 2 - (q.top + q.height / 2 - c.top), 0); }); }
  new ResizeObserver(medir).observe(caja); medir(); addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; });
  enlaces.forEach((a, i) => { a.addEventListener('pointerenter', () => sobre = i); a.addEventListener('pointerleave', () => sobre = -1); });
  const cuadro = ms => { id = dentro && !quieto ? requestAnimationFrame(cuadro) : 0; const s = ms / 1000; mallas.forEach((m, i) => { const y = quieto ? -.2 : Math.sin(s * .55 + i * .5) * .24 + px * .25, z = sobre === i ? 26 : 0; m.rotation.y += (y - m.rotation.y) * .08 || 0; m.rotation.x += ((quieto ? .1 : .1 + py * .2) - m.rotation.x) * .08; if (quieto) m.rotation.set(.1, y, 0); m.position.z += (z - m.position.z) * .1; }); r.render(esc, cam); };
  new IntersectionObserver(([e]) => { dentro = e.isIntersecting; if (dentro && !id) id = requestAnimationFrame(cuadro); }).observe(caja);
}
