// Portada: el logo plano se ve al instante; las escenas 3D lo relevan cuando están listas. Sin WebGL, la página queda completa.
const $ = s => document.querySelector(s), espera = ms => new Promise(r => setTimeout(r, ms)), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const listo = (caja, f) => { const v = setInterval(() => { if (caja.dataset.listo) { clearInterval(v); f(); } }, 80); };
const portada = $('.portada'), escena = $('#escena3d'), luz = $('#luz'); let portal = null, ocupado = false, aLaVista = true;
import('./portal.js').then(m => { portal = m.montarPortal(escena, $('.heroe .sim')); listo(escena, () => { portada.classList.add('con3d'); if (!aLaVista && !ocupado) portal.parar(); }); }).catch(e => console.info('Portal plano:', e.message));
new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; if (!portal || ocupado) return; aLaVista ? portal.volver() : portal.parar(); }).observe(escena);
$('#entrar').addEventListener('click', async e => { const destino = $('#por-dentro'); if (!portal || ocupado) return; e.preventDefault(); ocupado = true; portada.classList.add('abriendo');
  await portal.abrir(); luz.classList.add('llena'); await espera(quieto ? 0 : 560); destino.scrollIntoView({ behavior: 'instant' }); history.replaceState(null, '', '#por-dentro'); portal.parar(); ocupado = false; portada.classList.remove('abriendo');
  await espera(80); luz.classList.remove('llena'); $('#t-div').focus({ preventScroll: true }); });

const zona = $('.maqueta'), caja = $('#casa3d'), salas = [...document.querySelectorAll('.puertas>li')]; let casa = null;
function elegir(i) { if (!casa) return; casa.ver(i); zona.classList.toggle('elegida', i >= 0); salas.forEach((s, j) => s.classList.toggle('activa', i === j)); }
document.querySelectorAll('[data-sala]').forEach(b => b.addEventListener('click', () => elegir(+b.dataset.sala)));
const paso = d => elegir((salas.findIndex(s => s.classList.contains('activa')) + d + salas.length) % salas.length);
$('#sala-ant').onclick = () => paso(-1); $('#sala-sig').onclick = () => paso(1); $('#sala-todas').onclick = () => elegir(-1);
const cerca = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; cerca.disconnect();
  import('./casa.js').then(m => { zona.classList.add('viva'); casa = m.montarCasa(caja, elegir); listo(caja, () => caja.classList.add('lista')); }).catch(e => { zona.classList.remove('viva'); casa = null; console.info('Casa plana:', e.message); }); }, { rootMargin: '900px' });
cerca.observe(zona);
const sellos = $('.sellos'), junto = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; junto.disconnect(); import('./logos.js').then(m => m.montarSellos(sellos)).catch(e => console.info('Sellos planos:', e.message)); }, { rootMargin: '600px' }); junto.observe(sellos);
