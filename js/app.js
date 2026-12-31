// El contenido está en el HTML. Esto suma el movimiento, las galerías y el visor. La reserva está en reserva.js
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
const raiz = document.documentElement, cuerpo = document.body, tope = (x) => Math.max(0, Math.min(1, x));

/* ---------- Fotos que se descubren al llegar ---------- */
// Se observa el contenedor: un paño recortado por completo no cuenta como visible
const ojo = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  $$(':scope > .barre', e.target).forEach((x, i) => { x.style.setProperty('--i', i); x.classList.add('ve'); }); ojo.unobserve(e.target);
}), { rootMargin: '0px 0px -12% 0px' });
new Set($$('.barre').map((x) => x.parentElement)).forEach((x) => ojo.observe(x));
// Una foto tapada o fuera del costado no se carga sola: se piden todas las de la sección al acercarse
const cerca = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  $$('img[loading=lazy]', e.target).forEach((x) => { x.loading = 'eager'; }); cerca.unobserve(e.target);
}), { rootMargin: '900px 0px' });
$$('main>section').forEach((x) => cerca.observe(x));

/* ---------- Menú ---------- */
const cab = $('.cab'), menu = $('#menu'), abre = $('#abre');
function abrirMenu(si) { menu.classList.toggle('on', si); abre.setAttribute('aria-expanded', si); cuerpo.classList.toggle('fija', si); pintar(); }
abre.onclick = () => abrirMenu(abre.getAttribute('aria-expanded') !== 'true');
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('on')) { abrirMenu(false); abre.focus(); } });

/* ---------- Botones y cursor ---------- */
document.addEventListener('pointerover', (e) => { const b = e.target.closest?.('.btn'); if (!b || b.contains(e.relatedTarget)) return; const r = b.getBoundingClientRect(); b.style.setProperty('--bx', `${e.clientX - r.left}px`); b.style.setProperty('--by', `${e.clientY - r.top}px`); });
if (fino && !quieto) {
  const c = document.createElement('div'); c.className = 'cursor'; c.setAttribute('aria-hidden', 'true'); cuerpo.append(c); let x = 0, y = 0, cx = 0, cy = 0, anda = false;
  const sigue = () => { cx += (x - cx) * .2; cy += (y - cy) * .2; c.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`; anda = c.classList.contains('on') || Math.abs(x - cx) > .5; if (anda) requestAnimationFrame(sigue); };
  addEventListener('pointermove', (e) => {
    const z = e.target.closest?.('[data-foto],.mazo'); x = e.clientX; y = e.clientY;
    if (z && !c.classList.contains('on')) { cx = x; cy = y; } c.classList.toggle('on', !!z); if (z) c.textContent = z.matches('.mazo') ? 'Arrastrar' : 'Ampliar'; if (!anda) { anda = true; sigue(); }
  }, { passive: true });
}

/* ---------- Visor: la foto crece desde su lugar ---------- */
const visor = $('#visor'), fotos = $$('[data-foto]'), lamina = $('img', visor); let vista = 0;
function ver(i) {
  vista = (i + fotos.length) % fotos.length; const b = fotos[vista], im = $('img', b) || $(`#${b.dataset.de} .va:last-of-type`);
  lamina.src = im.src; lamina.alt = im.alt; $('p', visor).textContent = `${b.dataset.foto}. Foto ${vista + 1} de ${fotos.length}`;
}
fotos.forEach((b, i) => { b.onclick = () => {
  const im = $('img', b), abrir = () => { ver(i); visor.showModal(); };
  if (quieto || !im || !document.startViewTransition) return abrir();
  im.style.viewTransitionName = 'zoom';
  const t = document.startViewTransition(async () => { im.style.viewTransitionName = ''; lamina.style.viewTransitionName = 'zoom'; abrir(); await lamina.decode().catch(() => {}); });
  t.ready.catch(() => {}); t.finished.finally(() => { lamina.style.viewTransitionName = ''; });
}; });
visor.onclick = (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (v === '0') visor.close(); else if (v) ver(vista + +v); };
visor.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) ver(vista + d); };
let toque = null; lamina.draggable = false; lamina.style.touchAction = 'pan-y pinch-zoom';
lamina.addEventListener('pointerdown', (e) => { toque = e.clientX; });
visor.addEventListener('pointerup', (e) => { if (toque !== null && Math.abs(e.clientX - toque) > 40) ver(vista + (e.clientX < toque ? 1 : -1)); toque = null; });

/* ---------- Hojas que se abren ---------- */
const hojas = $$('.hojita'); let espera = 0;
const abrirHoja = (h) => hojas.forEach((x) => { x.classList.toggle('on', x === h); $('button', x).setAttribute('aria-expanded', x === h); });
hojas.forEach((h) => { $('button', h).onclick = () => abrirHoja(h); if (fino) { h.onpointerenter = () => { espera = setTimeout(abrirHoja, 160, h); }; h.onpointerleave = () => clearTimeout(espera); } });

/* ---------- Planes con cambio de foto ---------- */
$$('.planes').forEach((g) => {
  let plan = 0; const bs = $$('.lista-planes button', g), vs = $$('.vista-plan img', g);
  const elegir = (i) => { if (i === plan) return; vs.forEach((x, k) => { x.className = k === plan ? 'va' : k === i ? 'on' : ''; x.toggleAttribute('aria-hidden', k !== i); }); bs.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); plan = i; };
  bs.forEach((b, i) => { b.onclick = () => elegir(i); if (fino) b.onpointerenter = () => elegir(i); });
});

/* ---------- Verano e invierno ---------- */
const llave = $('.llave');
if (llave) {
  const poner = (inv, b) => {
    if (b) { const r = b.getBoundingClientRect(), s = $('.epoca').getBoundingClientRect(); $('.epoca').style.setProperty('--ox', `${r.left + r.width / 2 - s.left}px`); $('.epoca').style.setProperty('--oy', `${r.top + r.height / 2 - s.top}px`); }
    cuerpo.classList.toggle('invierno', inv); $$('button', llave).forEach((x) => x.setAttribute('aria-pressed', (x.dataset.e === 'invierno') === inv));
    $$('[data-epoca]').forEach((x) => { x.hidden = (x.dataset.epoca === 'invierno') !== inv; });
  };
  llave.hidden = false; llave.onclick = (e) => { const b = e.target.closest('button'); if (b) { poner(b.dataset.e === 'invierno', b); requestAnimationFrame(medir); } };
  const m = new Date().getMonth(); poner(m > 3 && m < 9);
}

/* ---------- Mazo de fotos ---------- */
const mazo = $('.mazo');
if (mazo) {
  const giro = [-2, 3, -5, 4, -3], pie = $('.mazo-t'); let x0 = null, dx = 0;
  const orden = () => { const l = $$('li', mazo); l.forEach((c, i) => { c.style.setProperty('--o', Math.min(i, 4)); c.style.setProperty('--g', i ? giro[i % 5] : -1); c.toggleAttribute('aria-hidden', !!i); }); pie.textContent = l[0].dataset.t; };
  const pasar = (d = 1) => { const c = $('li', mazo); c.classList.remove('lleva'); c.style.setProperty('--dx', d * 760); c.style.setProperty('--g', d * 14); setTimeout(() => { mazo.append(c); c.style.setProperty('--dx', 0); orden(); }, quieto ? 0 : 260); };
  mazo.onpointerdown = (e) => { if (e.button || !e.target.closest('li')) return; x0 = e.clientX; dx = 0; $('li', mazo).classList.add('lleva'); };
  addEventListener('pointermove', (e) => { if (x0 === null) return; dx = e.clientX - x0; const c = $('li', mazo); c.style.setProperty('--dx', dx); c.style.setProperty('--g', dx / 26 - 1); });
  const suelta = () => { if (x0 === null) return; x0 = null; const c = $('li', mazo); c.classList.remove('lleva'); if (Math.abs(dx) > 80) pasar(Math.sign(dx)); else { c.style.setProperty('--dx', 0); orden(); } };
  addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta); $('#otra').onclick = () => pasar(); orden();
}

/* ---------- Afuera y adentro ---------- */
const duelo = $('.par-i'); let movido = false;
if (duelo) $('input', duelo).oninput = (e) => { movido = true; duelo.style.setProperty('--c', `${e.target.value}%`); };

/* ---------- Valija ---------- */
const valija = $('.valija');
if (valija) {
  const L = 'rdp-valija', cs = $$('input', valija), dice = $('#falta'); try { const g = JSON.parse(localStorage.getItem(L)) || []; cs.forEach((c) => { c.checked = g.includes(c.value); }); } catch { /* sin almacenamiento */ }
  const v = () => { const f = cs.filter((c) => !c.checked).map((c) => c.value); dice.textContent = f.length ? `Falta guardar: ${f.join(', ')}.` : 'Listo, no falta nada.'; };
  valija.onchange = () => { v(); try { localStorage.setItem(L, JSON.stringify(cs.filter((c) => c.checked).map((c) => c.value))); } catch { /* sigue sin guardar */ } }; v();
}

/* ---------- Videos: corren solos cuando se ven, si la persona no pidió lo contrario ---------- */
if (!quieto && !navigator.connection?.saveData) {
  const cine = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: si }) => { if (si && !v.dataset.pausa) { v.dataset.auto = 1; v.play().catch(() => {}); } else if (!si && !v.paused) { v.dataset.auto = 1; v.pause(); } }), { threshold: .5 });
  $$('.clip video').forEach((v) => { v.loop = true; cine.observe(v); v.addEventListener('pause', () => { if (!v.dataset.auto) v.dataset.pausa = 1; delete v.dataset.auto; }); v.addEventListener('playing', () => { delete v.dataset.auto; delete v.dataset.pausa; }); });
}

/* ---------- Todo lo que acompaña al scroll ---------- */
const hero = $('.hero'), fijas = $$('[data-p]'), pasan = $$('[data-pasa]'), paseo = $('#fotos'), riel = $('#riel'), salas = $$('.sala'), tomas = $$('.escena img');
const ancha = matchMedia('(min-width: 821px) and (min-height: 620px)'); let corre = 0, pedido = 0, antes = 0, cajas = new Map(), rieles = [];
const caja = (x) => { const r = x.getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; };
function medir() {
  if (riel) {
    const lat = ancha.matches && !quieto; raiz.classList.toggle('lateral', lat);
    if (lat) { corre = Math.max(0, riel.scrollWidth - innerWidth); paseo.style.setProperty('--largo', `${corre + innerHeight}px`); rieles = $$('button', riel).map((b) => [b, b.offsetLeft, b.offsetWidth]); } else { corre = 0; riel.style.removeProperty('--x'); }
  }
  cajas = new Map([...fijas, ...pasan, ...salas, ...(paseo ? [paseo] : [])].map((x) => [x, caja(x)])); pintar();
}
let toma = -1;
function pintar() {
  pedido = 0; const y = scrollY, H = innerHeight, on = menu.classList.contains('on');
  if (hero || $('.entrada,.epoca')) cuerpo.classList.toggle('sobre', y < (hero ? H * .5 : 40) && !on && (!!hero || !!$('.epoca')));
  if (Math.abs(y - antes) > 6) { cab.classList.toggle('sube', y > antes && y > H * .8 && !on); antes = y; }
  if (salas.length) {
    // La foto cambia según cuánto se avanzó dentro de cada ambiente
    const linea = y + H * (ancha.matches ? .5 : .78); let k = 0;
    salas.forEach((s, i) => { const c = cajas.get(s); if (!c) return; const q = tope((linea - c.y) / c.h), va = linea >= c.y && (linea < c.y + c.h || i === salas.length - 1); s.classList.toggle('va', va || (!i && linea < c.y)); s.style.setProperty('--q', q.toFixed(3)); if (linea >= c.y) k = +s.dataset.i + Math.min(+s.dataset.n - 1, Math.floor(q * +s.dataset.n)); });
    if (k !== toma) { toma = k; tomas.forEach((t, i) => t.classList.toggle('va', i <= k)); const t = tomas[k]; $('#toma').textContent = t.dataset.t; $('.escena [data-foto]').dataset.foto = t.dataset.t; }
  }
  if (quieto) return;
  fijas.forEach((x) => { const c = cajas.get(x); if (c && y > c.y - H && y < c.y + c.h + H) x.style.setProperty('--p', tope((y - c.y) / Math.max(1, c.h - H)).toFixed(4)); });
  pasan.forEach((x) => { const c = cajas.get(x); if (!c || y + H < c.y || y > c.y + c.h) return; const p = tope((y + H - c.y) / (c.h + H)); x.style.setProperty('--p', p.toFixed(4)); if (x.contains(duelo) && duelo && !movido) { const v = Math.round(88 - 66 * tope((p - .25) / .4)); duelo.style.setProperty('--c', `${v}%`); $('input', duelo).value = v; } });
  if (!corre) return;
  const x = Math.max(0, Math.min(corre, y - cajas.get(paseo).y)); riel.style.setProperty('--x', x.toFixed(1)); paseo.style.setProperty('--g', (x / corre).toFixed(4));
  rieles.forEach(([b, l, w]) => b.style.setProperty('--p', tope((l + w - x) / (innerWidth + w)).toFixed(3)));
}
addEventListener('scroll', () => { pedido ||= requestAnimationFrame(pintar); }, { passive: true }); addEventListener('resize', medir);
// Con el teclado, la foto enfocada tiene que quedar a la vista
riel?.addEventListener('focusin', (e) => { const b = e.target.closest('button'); if (corre && b.matches(':focus-visible')) { $('.quieta').scrollLeft = 0; scrollTo({ top: caja(paseo).y + Math.max(0, Math.min(corre, b.offsetLeft - 80)), behavior: 'instant' }); } });
medir(); document.fonts.ready.then(medir); addEventListener('load', medir); new ResizeObserver(() => { pedido ||= requestAnimationFrame(medir); }).observe($('main'));
