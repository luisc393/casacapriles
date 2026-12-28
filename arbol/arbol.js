// Árbol genealógico vivo: las personas son botones HTML; ramas y hojas se dibujan en un lienzo detrás.
import { FAMILIA as F, RAMAS, GENERACIONES } from './familia.js';
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const $ = (e, c, h) => { const n = document.createElement(e); if (c) n.className = c; if (h) n.innerHTML = h; return n; };
const TINTAS = { claro: { casa: '#1C2B4B', capriles: '#1C2B4B', lizarraga: '#4F6136', fanianos: '#8E2F25', riera: '#97702B', madera: '#3A3F4E', suelo: '#B9AE97' },
  oscuro: { casa: '#DAD3C3', capriles: '#9DB0DC', lizarraga: '#A3B884', fanianos: '#D58A79', riera: '#D9B56E', madera: '#8E94A6', suelo: '#38425C' } };
const oscuro = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };

export function montarArbol(caja) {
  /* ---- parentesco ---- */
  const N = {}; let cuenta4 = 0;
  (function sube(id, gen, hijo, par) { const d = F[id], n = N[id] = { id, d, gen, hijo, par, padres: [d.padre, d.madre].filter(Boolean), abierta: false, ve: false, x: 0, y: 0, tx: 0, ty: 0, p: 0, tp: 0 };
    if (gen === 3) n.alto = cuenta4++ % 2; n.padres.forEach((p, i) => sube(p, gen + 1, id, n.padres.length > 1 ? (i ? 1 : -1) : 0)); })('semilla', 0, null, 0);
  const todos = Object.values(N);

  /* ---- escena ---- */
  const lienzo = $('canvas', 'ramas'), mundo = $('div', 'mundo'), ficha = $('aside', 'ficha'); ficha.setAttribute('aria-live', 'polite'); ficha.hidden = true;
  const guia = $('p', 'guia', 'Toque a una persona y su rama crecerá hacia arriba');
  const mandos = $('div', 'mandos', `<button data-m="todo">Ver todo el árbol</button><button data-m="semilla">Volver a la semilla</button><span><button data-m="menos" aria-label="Alejar">−</button><button data-m="mas" aria-label="Acercar">+</button></span>`);
  caja.append(lienzo, mundo, guia, mandos, ficha); const g = lienzo.getContext('2d');

  const iniciales = n => n.replace(/^(Los|El señor) /, '').split(' ').filter(w => /^[A-ZÁÉÍÓÚ]/.test(w)).slice(0, 2).map(w => w[0]).join('');
  for (const n of todos) { const { d } = n, e = n.el = $('div', `nodo g${n.gen} r-${d.rama}`);
    e.innerHTML = n.gen ? `<button class="persona"><span class="arco">${d.foto ? `<img src="arbol/fotos/${d.foto}-m.jpg" alt="" draggable="false">` : `<i>${iniciales(d.nombre)}</i>`}</span><span class="nombre">${d.nombre}</span>${d.anos ? `<span class="anos">${d.anos}</span>` : ''}</button>`
      : `<button class="persona"><span class="grano"></span><span class="nombre">${d.nombre}</span></button>`;
    if (n.gen && n.padres.length) { n.clave = $('button', 'clave', '<b></b>'); e.append(n.clave); n.clave.onclick = () => alternar(n); }
    e.firstChild.onclick = () => elegir(n); e.style.visibility = 'hidden'; mundo.append(e); }

  /* ---- colocación: cada rama abierta pide su ancho ---- */
  const ANCHO = 158, PASO = 268;
  const ancho = n => { if (n.gen >= 3) return n.abierta ? 178 : ANCHO; if (!n.abierta) return ANCHO; return n.padres.reduce((s, p) => s + ancho(N[p]), 0); };
  function colocar() { const alto4 = -(PASO * 4 + 40);
    (function pon(n, x) { n.tx = x; n.ty = n.gen === 0 ? 0 : n.gen < 4 ? -PASO * n.gen - 50 : n.gen === 4 ? alto4 - (N[n.hijo].alto ? 205 : 0) : alto4 - 425;
      if (n.gen > 0 && n.gen < 4) n.ty += Math.min(70, (x / 900) ** 2 * 90); // la copa se redondea
      n.padres.forEach((p, i) => { const q = N[p]; q.tp = n.abierta && n.tp ? 1 : 0; if (!n.abierta) q.abierta = false;
        let px = x; if (n.gen >= 4) px = x + (q.d.dx || 0); else if (n.padres.length > 1) px = n.gen === 3 ? x + (i ? 53 : -53) : x - ancho(n) / 2 + (i ? ancho(N[n.padres[0]]) : 0) + ancho(q) / 2;
        if (q.p < .01) { q.fx = 1; } pon(q, px); }); })(N.semilla, 0);
    for (const n of todos) if (n.fx) { n.x = n.tx; n.y = n.ty; n.fx = 0; }
    for (const n of todos) if (n.clave) { n.clave.classList.toggle('abierta', n.abierta); n.clave.setAttribute('aria-expanded', n.abierta); n.clave.setAttribute('aria-label', (n.abierta ? 'Cerrar' : 'Abrir') + ' la rama de ' + n.d.nombre); }
    despertar(); }

  /* ---- cámara ---- */
  let W = 1, H = 1, cam = { x: 0, y: -200, k: .6 }, meta = { ...cam }, elegida = null, modo = null;
  const margen = () => { const movil = W < 860, f = !ficha.hidden; return { t: movil ? 118 : 96, r: !movil && f ? 430 : 24, b: movil ? (f ? 176 : 84) : 70, l: 24 }; };
  function encuadrar(ns, max = 1.12) { if (!ns.length) return; const m = margen(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const n of ns) { const w = n.gen >= 4 ? 58 : 82; a = Math.min(a, n.tx - w); b = Math.max(b, n.tx + w); c = Math.min(c, n.ty - 82); d = Math.max(d, n.ty + (n.gen ? 122 : 96)); }
    const w = W - m.l - m.r, h = H - m.t - m.b, k = Math.min(max, w / (b - a), h / (d - c));
    meta = { k, x: (a + b) / 2 - ((m.l - m.r) / 2) / k, y: (c + d) / 2 - ((m.t - m.b) / 2) / k }; despertar(); }
  const visibles = () => todos.filter(n => n.tp);
  function enfocar(n) { modo = () => encuadrar([n, ...(n.abierta ? n.padres.map(p => N[p]) : n.hijo && !n.padres.length ? [N[n.hijo]] : [])]); modo(); }

  /* ---- acciones ---- */
  function abrir(n) { if (!n.padres.length || n.abierta) return; n.abierta = true; colocar(); }
  function alternar(n) { guia.classList.add('ida'); n.abierta = !n.abierta; colocar(); if (n.abierta) { mostrar(n); enfocar(n); } else { if (elegida && !elegida.tp) mostrar(n); enfocar(n.hijo ? N[n.hijo] : n); } }
  function elegir(n) { guia.classList.add('ida'); if (elegida === n && W < 860) { ficha.classList.toggle('entera'); return; } abrir(n); mostrar(n); enfocar(n); }
  function hastaVer(id) { const cad = []; for (let n = N[id]; n; n = N[n.hijo]) cad.unshift(n); cad.slice(0, -1).forEach(n => { n.abierta = true; }); colocar(); elegir(N[id]); }
  function cerrarFicha() { ficha.hidden = true; ficha.classList.remove('entera'); if (elegida) elegida.el.classList.remove('elegida'); elegida = null; if (modo) modo(); }
  function mostrar(n) { if (elegida) elegida.el.classList.remove('elegida'); elegida = n; n.el.classList.add('elegida'); const d = n.d;
    const rel = n.gen ? (d.titulo || GENERACIONES[n.gen][d.sexo]) : GENERACIONES[0], hermano = n.hijo && N[n.hijo].padres.find(p => p !== n.id);
    const chip = id => `<button data-ir="${id}">${F[id].foto ? `<img src="arbol/fotos/${F[id].foto}-m.jpg" alt="">` : `<i>${iniciales(F[id].nombre)}</i>`}<span>${F[id].nombre}</span></button>`;
    const grupo = (t, ids) => ids.length ? `<h3>${t}</h3><div class="chips">${ids.map(chip).join('')}</div>` : '';
    ficha.innerHTML = `<button class="cerrar" aria-label="Cerrar la ficha">×</button>
      <button class="tira" aria-label="Ver u ocultar la historia">${d.foto ? `<img src="arbol/fotos/${d.foto}-m.jpg" alt="">` : `<i>${n.gen ? iniciales(d.nombre) : ''}</i>`}<span><small>${rel}${n.gen ? ' · ' + RAMAS[d.rama] : ''}</small><strong>${d.nombre}</strong><em>Conocer su historia</em></span></button>
      <div class="cuerpo">${d.foto ? `<figure><img src="arbol/fotos/${d.foto}.jpg" alt="Retrato de ${d.nombre}">${d.pie ? `<figcaption>${d.pie}</figcaption>` : ''}</figure>` : ''}
      <p class="rel">${rel}${n.gen ? ' · ' + RAMAS[d.rama] : ''}</p><h2 tabindex="-1">${d.nombre}</h2>
      ${d.vida ? `<ul class="vida">${d.vida.map(([a, b]) => `<li>${a}${b ? ` <span>${b}</span>` : ''}</li>`).join('')}</ul>` : ''}
      ${d.texto.map(t => `<p>${t}</p>`).join('')}
      ${d.enlaces ? `<p class="enlaces">${d.enlaces.map(([a, u]) => `<a href="${u}" target="_blank" rel="noopener">${a}</a>`).join('')}</p>` : ''}
      ${grupo(n.gen ? 'Sus padres' : 'Sus padres', n.padres)}${hermano ? grupo(n.d.sexo ? 'Su esposo' : 'Su esposa', [hermano]) : ''}${n.gen > 1 ? grupo(n.d.titulo ? 'Su hijo' : N[n.hijo].d.sexo ? 'Su hija' : 'Su hijo', [n.hijo]) : ''}</div>`;
    ficha.hidden = false; ficha.scrollTop = 0; ficha.style.setProperty('--rama', `var(--r-${d.rama})`); }
  ficha.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'cerrar') cerrarFicha(); else if (b.className === 'tira') ficha.classList.toggle('entera'); else if (b.dataset.ir) { ficha.classList.remove('entera'); hastaVer(b.dataset.ir); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !ficha.hidden) cerrarFicha(); });
  mandos.addEventListener('click', e => { const m = e.target.dataset.m; if (!m) return; guia.classList.add('ida');
    if (m === 'todo') { cerrarFicha(); todos.forEach(n => n.abierta = !!n.padres.length); colocar(); colocar(); modo = () => encuadrar(visibles()); modo(); }
    if (m === 'semilla') { cerrarFicha(); todos.forEach(n => n.abierta = n.gen === 0); colocar(); modo = () => encuadrar(visibles()); modo(); }
    if (m === 'mas' || m === 'menos') zoom(m === 'mas' ? 1.4 : 1 / 1.4, W / 2, H / 2, meta); });

  /* ---- mover y acercar con los dedos ---- */
  const lim = k => Math.min(2.4, Math.max(.16, k)); const dedos = new Map(); let movido = 0;
  function zoom(f, px, py, c) { modo = null; const k = lim(c.k * f), wx = c.x + (px - W / 2) / c.k, wy = c.y + (py - H / 2) / c.k; meta = { k, x: wx - (px - W / 2) / k, y: wy - (py - H / 2) / k }; despertar(); }
  const zona = e => !e.target.closest('.ficha,.mandos');
  caja.addEventListener('pointerdown', e => { if (!zona(e)) return; if (!dedos.size) movido = 0; dedos.set(e.pointerId, [e.clientX, e.clientY]); });
  addEventListener('pointermove', e => { const a = dedos.get(e.pointerId); if (!a) return; const q = caja.getBoundingClientRect(), b = [e.clientX, e.clientY];
    if (dedos.size === 1) { const dx = b[0] - a[0], dy = b[1] - a[1]; movido += Math.hypot(dx, dy); if (movido > 7) { modo = null; meta.x = cam.x -= dx / cam.k; meta.y = cam.y -= dy / cam.k; meta.k = cam.k; } }
    else if (dedos.size === 2) { const o = [...dedos].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]); movido += 9;
      zoom(d1 / (d0 || 1), (b[0] + o[0]) / 2 - q.left, (b[1] + o[1]) / 2 - q.top, cam); meta.x -= (b[0] - a[0]) / 2 / meta.k; meta.y -= (b[1] - a[1]) / 2 / meta.k; cam = { ...meta }; }
    dedos.set(e.pointerId, b); despertar(); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => dedos.delete(e.pointerId));
  mundo.addEventListener('click', e => { if (movido > 7) { e.stopPropagation(); e.preventDefault(); } }, true);
  caja.addEventListener('wheel', e => { if (!zona(e)) return; e.preventDefault(); const q = caja.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .0016), e.clientX - q.left, e.clientY - q.top, meta); }, { passive: false });

  /* ---- dibujo ---- */
  let vigor = 1; // de lejos, ramas y hojas engordan para que el árbol se lea entero
  const GRUESO = [30, 19, 11, 6.5, 3.6, 2.2], azar = s => { let a = s * 2654435761 >>> 0; return () => ((a = Math.imul(a ^ a >>> 15, 1 + a | 1) + 0x6D2B79F5 | 0) >>> 0) / 4294967296; };
  todos.forEach((n, i) => { const r = azar(i + 7);
    n.hojas = Array.from({ length: n.gen > 3 ? 8 : 13 }, () => ({ t: .2 + r() * .66, l: r() < .5 ? -1 : 1, a: .5 + r() * .7, s: 9 + r() * 9, f: r() * 7, o: .45 + r() * .5 }));
    n.copa = Array.from({ length: n.gen > 3 ? 40 : 64 }, () => { const a = -Math.PI * (.02 + r() * .96), q = .8 + Math.pow(r(), 1.5) * .62; return { a, q, s: 13 + r() * 11, f: r() * 7, o: .3 + r() * .5, g: a + (r() - .5) * 1.3 }; }); n.c = 0; });
  const hoja = new Path2D('M0 0C.25-.42.7-.42 1 0C.7.42.25.42 0 0Z');
  const punto = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  function curva(n) { const c = N[n.hijo], y0 = c.gen ? c.y - 20 : c.y, dy = n.y - y0; // sale vertical, abre y vuelve a subir
    return [c.x, y0, c.x, y0 + dy * (c.gen ? .5 : .62), n.x, n.y - dy * (c.gen ? .55 : .45), n.x, n.y]; }
  function rama(n, col) { const q = curva(n), t1 = n.p, P = [], a = GRUESO[n.gen - 1] * (n.gen === 1 ? 1 : .86), b = GRUESO[n.gen], m = 22;
    for (let i = 0; i <= m; i++) { const t = t1 * i / m, x = punto(q[0], q[2], q[4], q[6], t), y = punto(q[1], q[3], q[5], q[7], t); P.push([x, y, (a + (b - a) * t) * (n.p < 1 ? 1 - (i / m) ** 6 * .8 : 1) * vigor / 2]); }
    const I = [], D = []; P.forEach(([x, y, w], i) => { const o = P[Math.min(m, i + 1)], p = P[Math.max(0, i - 1)], dx = o[0] - p[0], dy = o[1] - p[1], l = Math.hypot(dx, dy) || 1; I.push([x - dy / l * w, y + dx / l * w]); D.unshift([x + dy / l * w, y - dx / l * w]); });
    g.beginPath(); [...I, ...D].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = col.madera; g.fill(); return q; }
  function pintar(t) { const d = Math.min(devicePixelRatio || 1, 2), col = oscuro() ? TINTAS.oscuro : TINTAS.claro, k = cam.k * d, aire = quieto ? 0 : 1; vigor = Math.min(1.9, Math.max(1, .52 / cam.k));
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, lienzo.width, lienzo.height); g.setTransform(k, 0, 0, k, lienzo.width / 2 - cam.x * k, lienzo.height / 2 - cam.y * k);
    const pon = (x, y, a, s, c, o) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s * vigor, s * vigor); g.globalAlpha = o; g.fillStyle = c; g.fill(hoja); g.restore(); };
    // tierra y raíces
    g.strokeStyle = col.suelo; g.lineWidth = 1.2; for (let i = 0; i < 4; i++) { g.globalAlpha = .9 - i * .22; g.beginPath(); g.moveTo(-190 + i * 34, 26 + i * 7); g.quadraticCurveTo(0, 14 + i * 9, 190 - i * 34, 26 + i * 7); g.stroke(); }
    const raiz = N.lfcl.p; g.strokeStyle = col.madera; g.lineCap = 'round'; for (const [x, y, w] of [[-120, 62, 5], [-66, 88, 4], [70, 90, 4], [126, 60, 5], [-150, 34, 3], [152, 36, 3]]) { g.globalAlpha = raiz * .85; g.lineWidth = w; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(x * .3 * raiz, y * .25, x * raiz, y * raiz); g.stroke(); } g.globalAlpha = 1;
    const vis = todos.filter(n => n.gen && n.p > .005).sort((a, b) => b.gen - a.gen);
    for (const n of vis) if (n.c > .01) for (const h of n.copa) { const R = (n.gen > 3 ? 46 : 60) * h.q * n.c, s = Math.sin(t * .9 + h.f) * .09 * aire; pon(n.x + Math.cos(h.a) * R * 1.02, n.y - 12 + Math.sin(h.a) * R * 1.12, h.g + s, h.s * n.c, col[n.d.rama], h.o); }
    for (const n of vis) { const q = rama(n, col);
      for (const h of n.hojas) { const v = Math.min(1, Math.max(0, (n.p - h.t) * 4)); if (!v) continue; const x = punto(q[0], q[2], q[4], q[6], h.t), y = punto(q[1], q[3], q[5], q[7], h.t), e = h.t + .02, an = Math.atan2(punto(q[1], q[3], q[5], q[7], e) - y, punto(q[0], q[2], q[4], q[6], e) - x);
        const gr = (GRUESO[n.gen - 1] + (GRUESO[n.gen] - GRUESO[n.gen - 1]) * h.t) * .42 * vigor * h.l; pon(x - Math.sin(an) * gr, y + Math.cos(an) * gr, an + h.l * h.a + Math.sin(t * 1.1 + h.f) * .11 * aire, h.s * v * (n.gen > 3 ? .8 : 1.1), col[n.d.rama], h.o); } } }

  /* ---- latido ---- */
  let id = 0, antes = 0, activo = false, inquieto = 1, t0 = 0, pintado = 0;
  const despertar = () => { inquieto = 1; if (activo && !id) id = requestAnimationFrame(latir); };
  function latir(ms) { id = 0; const dt = Math.min(.05, (ms - antes) / 1000 || .016); antes = ms; if (!t0) t0 = ms;
    if (inquieto || !quieto) id = requestAnimationFrame(latir);
    if (!inquieto && ms - pintado < 40) return; // en reposo solo respiran las hojas
    let mov = 0; const L = quieto ? 1 : 1 - Math.exp(-dt * 5), C = quieto ? 1 : 1 - Math.exp(-dt * 4.2);
    if (inquieto) { for (const n of todos) { const hijo = N[n.hijo], espera = hijo && n.tp && hijo.p < .8;
        n.x += (n.tx - n.x) * L; n.y += (n.ty - n.y) * L; const v = quieto ? 1 : dt * (n.tp ? (n.gen === 1 ? .62 : 1.05) : 2.6);
        if (!espera) n.p = n.tp ? Math.min(1, n.p + v) : Math.max(0, n.p - v);
        const qc = n.p >= 1 && !n.abierta && n.gen ? 1 : 0; n.c += (qc - n.c) * (quieto ? 1 : 1 - Math.exp(-dt * 3));
        mov += Math.abs(n.tx - n.x) + Math.abs(n.ty - n.y) + Math.abs(n.tp - n.p) * 9 + Math.abs(qc - n.c) * 9;
        const ve = n.p > .82, s = quieto ? 1 : Math.min(1, (n.p - .82) / .18), vs = ve ? 'visible' : 'hidden'; if (n.el.style.visibility !== vs) n.el.style.visibility = vs;
        if (ve) { n.el.style.transform = `translate(${n.x.toFixed(1)}px,${n.y.toFixed(1)}px) scale(${(.6 + .4 * s).toFixed(3)})`; n.el.style.opacity = s; } }
      for (const e of ['x', 'y', 'k']) { const df = meta[e] - cam[e]; cam[e] += df * C; mov += Math.abs(df) * (e === 'k' ? 200 : cam.k); }
      mundo.style.transform = `translate(${(W / 2 - cam.x * cam.k).toFixed(2)}px,${(H / 2 - cam.y * cam.k).toFixed(2)}px) scale(${cam.k.toFixed(4)})`; mundo.classList.toggle('lejos', cam.k < .42); mundo.classList.toggle('muylejos', cam.k < .34);
      if (mov < .15) { inquieto = 0; cam = { ...meta }; } }
    pintado = ms; pintar((ms - t0) / 1000); }
  new ResizeObserver(() => { W = caja.clientWidth || 1; H = caja.clientHeight || 1; const d = Math.min(devicePixelRatio || 1, 2); lienzo.width = W * d; lienzo.height = H * d; if (modo) { modo(); cam = { ...meta }; } despertar(); }).observe(caja);
  new MutationObserver(despertar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return { empezar() { activo = true; if (!N.semilla.tp) { const s = N.semilla; s.tp = 1; s.p = quieto ? 1 : 0; s.fx = 1; s.abierta = true; colocar(); modo = () => encuadrar(visibles()); W = caja.clientWidth; H = caja.clientHeight; modo(); cam = { ...meta }; } despertar(); },
    parar() { activo = false; cancelAnimationFrame(id); id = 0; }, ir: hastaVer };
}
