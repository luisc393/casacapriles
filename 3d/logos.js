// Los logotipos de la Casa en relieve, extruidos desde sus vectores originales (no se redibujan ni se deforman).
import * as T from './lib/three.module.min.js';
import { SVGLoader } from './lib/SVGLoader.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, guardados = {};

// devuelve el logotipo con alto 1, centrado; malla(material, fondo) lo levanta en relieve
export function cargarLogo(_, n) { return guardados[n] ??= fetch(new URL(`./logos/${n}.svg`, import.meta.url)).then(r => { if (!r.ok) throw Error(n); return r.text(); }).then(t => {
  const d = new SVGLoader().parse(t), [x, y, w, h] = t.match(/viewBox="([^"]+)"/)[1].split(/[ ,]+/).map(Number), formas = d.paths.flatMap(p => SVGLoader.createShapes(p));
  return { ancho: w / h, malla(mat, fondo) { const b = fondo * h * .06, g = new T.ExtrudeGeometry(formas, { depth: fondo * h, curveSegments: 7, bevelEnabled: true, bevelThickness: b, bevelSize: h * .0016, bevelOffset: -h * .0016, bevelSegments: 2 });
    g.translate(-x - w / 2, -y - h / 2, -fondo * h - b); g.scale(1 / h, -1 / h, -1 / h); return new T.Group().add(new T.Mesh(g, mat)); } }; }); }

// la franja «Nuestros sellos»: un lienzo en píxeles sobre los enlaces de siempre
export async function montarSellos(caja) {
  const enlaces = [...caja.querySelectorAll('[data-logo]')], L = await Promise.all(enlaces.map(a => cargarLogo(T, a.dataset.logo)));
  const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = T.NeutralToneMapping; caja.append(r.domElement);
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 10, 9000); esc.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; esc.environmentIntensity = .75;
  const luz = new T.DirectionalLight(0xFFF3DF, 2.2); luz.position.set(-.6, .9, 1); esc.add(luz);
  const mat = new T.MeshPhysicalMaterial({ roughness: .32, metalness: .15, clearcoat: .5, clearcoatRoughness: .3 }), canto = new T.MeshStandardMaterial({ color: 0xB48A4A, roughness: .35, metalness: .6 }), mallas = L.map(l => { const m = l.malla([mat, canto], .042); esc.add(m); return m; });
  let W = 1, H = 1, px = 0, py = 0, id = 0, dentro = false, sobre = -1; caja.classList.add('relieve');
  const tinte = () => mat.color.set(getComputedStyle(document.documentElement).getPropertyValue('--tinta').trim() || '#1C2B4B'); tinte(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tinte); new MutationObserver(tinte).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  function medir() { W = caja.clientWidth; H = caja.clientHeight; r.setSize(W, H); cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(Math.PI / 18); cam.updateProjectionMatrix(); const c = caja.getBoundingClientRect();
    enlaces.forEach((a, i) => { const q = a.getBoundingClientRect(), k = Math.min(q.height, q.width / L[i].ancho); mallas[i].scale.setScalar(k); mallas[i].position.set(q.left + q.width / 2 - c.left - W / 2, H / 2 - (q.top + q.height / 2 - c.top), 0); }); }
  new ResizeObserver(medir).observe(caja); medir(); addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; });
  enlaces.forEach((a, i) => { a.addEventListener('pointerenter', () => sobre = i); a.addEventListener('pointerleave', () => sobre = -1); });
  const cuadro = ms => { id = dentro && !quieto ? requestAnimationFrame(cuadro) : 0; const s = ms / 1000; mallas.forEach((m, i) => { const y = quieto ? -.2 : Math.sin(s * .55 + i * .5) * .24 + px * .25, z = sobre === i ? 26 : 0; m.rotation.y += (y - m.rotation.y) * .08 || 0; m.rotation.x += ((quieto ? .1 : .1 + py * .2) - m.rotation.x) * .08; if (quieto) m.rotation.set(.1, y, 0); m.position.z += (z - m.position.z) * .1; }); r.render(esc, cam); };
  new IntersectionObserver(([e]) => { dentro = e.isIntersecting; if (dentro && !id) id = requestAnimationFrame(cuadro); }).observe(caja);
}
