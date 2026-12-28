// Portada: el logo plano se ve al instante; el 3D lo releva cuando está listo. Sin WebGL, la página queda completa.
const $ = s => document.querySelector(s), portada = $('.portada'), escena = $('#escena3d'); let portal = null, aLaVista = true;
import('./portal.js').then(m => { portal = m.montarPortal(escena, $('.heroe .sim'));
  const v = setInterval(() => { if (!escena.dataset.listo) return; clearInterval(v); portada.classList.add('con3d'); if (!aLaVista) portal.parar(); }, 80); }).catch(e => console.info('Portal plano:', e.message));
new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; if (portal) aLaVista ? portal.volver() : portal.parar(); }).observe(escena);
const sellos = $('.sellos'), cerca = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; cerca.disconnect(); import('./logos.js').then(m => m.montarSellos(sellos)).catch(e => console.info('Sellos planos:', e.message)); }, { rootMargin: '600px' }); cerca.observe(sellos);
