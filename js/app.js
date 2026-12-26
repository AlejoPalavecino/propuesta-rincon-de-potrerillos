import { FOTOS, TIPOS, GRUPOS, PASEO, PLANES, TEMPORADAS, foto, iso, fecha, mas, hoy, noches, larga, corta, pesos, esc, db, guardar, reiniciar, libre, total } from './datos.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const raiz = document.documentElement, otra = $('#v-otra'), inicio = $('#v-inicio');

/* ---------- Estado de la reserva ---------- */
const S = { paso: 1, n: 4, tipo: 'cabana', a: '', b: '', nombre: '', tel: '', hora: 'Entre las 14 y las 18', nota: '', enviada: null };
const cant = (t = S.tipo) => (t === 'cabana' ? Math.ceil(S.n / 6) : 1);
const nombreAloj = (t, c) => (t === 'casona' ? 'la casona' : c > 1 ? `${c} cabañas` : 'una cabaña');

/* ---------- Fotos que se descubren al llegar ---------- */
const ojo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { $$(':scope > .barre', e.target).forEach((x, i) => { x.style.setProperty('--i', i); x.classList.add('ve'); }); ojo.unobserve(e.target); } }), { rootMargin: '0px 0px -14% 0px' });
// Se observa el contenedor: un paño recortado por completo no cuenta como visible
const mirar = (r = document) => new Set($$('.barre:not(.ve)', r).map((x) => x.parentElement)).forEach((x) => { ojo.unobserve(x); ojo.observe(x); });

/* ---------- Piezas de interfaz ---------- */
function contador(el, max, cambia) {
  el.innerHTML = '<button type="button" aria-label="Una persona menos">−</button><output aria-live="polite"></output><button type="button" aria-label="Una persona más">+</button>';
  const [me, ma] = $$('button', el), ver = () => { $('output', el).textContent = Math.min(S.n, max); me.disabled = S.n <= 2; ma.disabled = S.n >= max; };
  me.onclick = () => { S.n--; ver(); cambia(); }; ma.onclick = () => { S.n++; ver(); cambia(); };
  ver(); return ver;
}

function calendario(el, { tipo, rango, elegir, marcar }) {
  const h = hoy(), base = fecha(rango?.a || h); let m = new Date(base.getFullYear(), base.getMonth(), 1);
  const tope = new Date(fecha(h).getFullYear() + 1, fecha(h).getMonth(), 1), piso = new Date(fecha(h).getFullYear(), fecha(h).getMonth(), 1);
  function mes(d) {
    const pri = (d.getDay() + 6) % 7, cu = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); let s = '';
    for (let i = 1; i <= cu; i++) {
      const f = iso(new Date(d.getFullYear(), d.getMonth(), i)), oc = db.ocupadas[tipo].includes(f), { a, b } = rango || {};
      // Un día ocupado sirve como salida si las noches anteriores están libres
      const sale = oc && a && !b && f > a && libre(tipo, a, f);
      const no = f < h || (!marcar && !sale && (oc || !elegir));
      const cl = [oc && 'oc', a && b && f > a && f < b && 'en', (f === a || f === b) && 'pt'].filter(Boolean).join(' ');
      s += `<button type="button" data-f="${f}" class="${cl}" ${no ? 'disabled' : ''} aria-label="${larga(f)}${oc ? ', ocupado' : ''}${f === a ? ', llegada' : f === b ? ', salida' : ''}" ${marcar ? `aria-pressed="${oc}"` : ''} ${i === 1 ? `style="grid-column:${pri + 1}"` : ''}>${i}</button>`;
    }
    const t = d.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
    return `<div class="mes"><h3>${t[0].toUpperCase() + t.slice(1)}</h3><div class="dias">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<span aria-hidden="true">${x}</span>`).join('')}${s}</div></div>`;
  }
  function ver() {
    const foco = document.activeElement?.dataset?.f;
    el.className = 'cal';
    el.innerHTML = `<button type="button" class="nav a" aria-label="Mes anterior" ${m <= piso ? 'disabled' : ''}>‹</button><button type="button" class="nav s" aria-label="Mes siguiente" ${m >= tope ? 'disabled' : ''}>›</button><div class="meses">${mes(m)}${mes(new Date(m.getFullYear(), m.getMonth() + 1, 1))}</div>
      <p class="clave">${rango ? '<span style="--c:var(--viga)">Llegada y salida</span>' : ''}<span class="o">Ocupado (ejemplo)</span></p>`;
    if (foco) $(`[data-f="${foco}"]`, el)?.focus();
  }
  el.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('nav')) { m = new Date(m.getFullYear(), m.getMonth() + (b.classList.contains('s') ? 1 : -1), 1); ver(); return; }
    (marcar || elegir)?.(b.dataset.f); ver();
  };
  ver(); return ver;
}

function tablaTarifas() {
  const v = (t, k) => (db.tarifas[t][k] ? `<b>${pesos(db.tarifas[t][k])}</b>` : '<span>A cargar</span>');
  $('#tabla').innerHTML = `<table><thead><tr><th scope="col">Temporada</th><th scope="col">Cabaña</th><th scope="col">Casona</th></tr></thead><tbody>${Object.entries(TEMPORADAS).map(([k, [a, b]]) => `<tr><th scope="row">${a}<small>${b}</small></th><td>${v(k, 'cabana')}</td><td>${v(k, 'casona')}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- Visor con todas las fotos ---------- */
const visor = $('#visor'); let vista = 0;
function ver(i) {
  vista = (i + FOTOS.length) % FOTOS.length; const [n, t, a] = FOTOS[vista];
  $('img', visor).src = foto(n); $('img', visor).alt = a; $('p', visor).textContent = `${t}. Foto ${vista + 1} de ${FOTOS.length}`;
  new Image().src = foto(FOTOS[(vista + 1) % FOTOS.length][0]);
}
visor.onclick = (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (v === '0') visor.close(); else if (v) ver(vista + +v); };
visor.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) ver(vista + d); };
let toque = null;
visor.addEventListener('pointerdown', (e) => { toque = e.target.tagName === 'IMG' ? e.clientX : null; });
visor.addEventListener('pointerup', (e) => { if (toque !== null && Math.abs(e.clientX - toque) > 40) ver(vista + (e.clientX < toque ? 1 : -1)); toque = null; });
$('img', visor).draggable = false; $('img', visor).style.touchAction = 'pan-y pinch-zoom';
document.addEventListener('click', (e) => { const b = e.target.closest('[data-foto]'); if (b) { ver(FOTOS.findIndex((f) => f[0] === +b.dataset.foto)); visor.showModal(); } });

/* ---------- Inicio ---------- */
$('#hojas').innerHTML = GRUPOS.map((g, i) => `<article class="hojita${i === 1 ? ' on' : ''}"><img loading="lazy" src="${foto(g.img)}" alt="${g.alt}"><button type="button" aria-expanded="${i === 1}" aria-label="${g.t}"></button>
  <div class="dato"><h3>${g.t}</h3><div class="mas"><div><p>${g.d}</p><p class="acc"><a class="btn claro" href="#reservar" data-tipo="${g.tipo}" data-n="${g.n}">Reservar</a><a class="btn linea" href="#${g.tipo}">${g.ver}</a></p></div></div></div></article>`).join('');
const abrirHoja = (h) => $$('.hojita').forEach((x) => { x.classList.toggle('on', x === h); $('button', x).setAttribute('aria-expanded', x === h); });
$('#hojas').onclick = (e) => { const b = e.target.closest('.hojita>button'); if (b) abrirHoja(b.parentElement); };

$('#riel').innerHTML = PASEO.map(([n, w, r, a]) => { const f = FOTOS.find((x) => x[0] === n); return `<button type="button" data-foto="${n}" style="--w:${w}px;--r:${r};--a:${a}"><i><img loading="lazy" src="${foto(n)}" alt="${f[2]}"></i><span>${f[1]}</span></button>`; }).join('');

$('#planes').innerHTML = PLANES.map(([t, d], i) => `<button type="button" aria-pressed="${!i}"><b>${t}</b><span><em>${d}</em></span></button>`).join('');
$('#vistaplan').innerHTML = PLANES.map(([, , n, a], i) => `<img loading="lazy" src="${foto(n)}" alt="${a}" class="${i ? '' : 'va'}" ${i ? 'aria-hidden="true"' : ''}>`).join('');
let plan = 0;
function elegirPlan(i) {
  if (i === plan) return; const im = $$('#vistaplan img');
  im.forEach((x, k) => { x.className = k === plan ? 'va' : k === i ? 'on' : ''; x.toggleAttribute('aria-hidden', k !== i); });
  $$('#planes button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); plan = i;
}
$$('#planes button').forEach((b, i) => { b.onclick = () => elegirPlan(i); });

/* ---------- Efectos atados al scroll ---------- */
const paseo = $('#fotos'), riel = $('#riel'), ancha = matchMedia('(min-width: 821px) and (min-height: 620px)'); let corre = 0, pedido = 0;
// En pantallas grandes el scroll pasea las fotos de costado. En celular se deslizan con el dedo.
function medir() {
  const lat = ancha.matches && !quieto; raiz.classList.toggle('lateral', lat);
  if (lat && !inicio.hidden) { corre = Math.max(0, riel.scrollWidth - innerWidth); paseo.style.setProperty('--largo', `${corre + innerHeight}px`); } else if (!lat) { corre = 0; riel.style.removeProperty('--x'); }
  pintar();
}
function pintar() {
  pedido = 0; const y = scrollY, alto = innerHeight;
  document.body.classList.toggle('sobre', !inicio.hidden && y < 70 && !$('#menu').classList.contains('on'));
  if (inicio.hidden || quieto) return;
  if (y < alto) $('#hero').style.setProperty('--h', Math.min(1, y / alto).toFixed(4));
  if (!corre) return; const x = Math.max(0, Math.min(corre, y - paseo.offsetTop)); riel.style.setProperty('--x', x.toFixed(1));
  $$('button', riel).forEach((b) => b.style.setProperty('--p', Math.max(0, Math.min(1, (b.offsetLeft + b.offsetWidth - x) / (innerWidth + b.offsetWidth))).toFixed(3)));
}
addEventListener('scroll', () => { pedido ||= requestAnimationFrame(pintar); }, { passive: true }); addEventListener('resize', medir);
// Con el teclado, la foto enfocada tiene que quedar a la vista
riel.addEventListener('focusin', (e) => { const b = e.target.closest('button'); if (corre && b.matches(':focus-visible')) { $('.quieta').scrollLeft = 0; scrollTo({ top: paseo.offsetTop + Math.max(0, Math.min(corre, b.offsetLeft - 80)), behavior: 'instant' }); } });

/* ---------- Ficha de casona y cabaña ---------- */
function ficha(tipo) {
  const T = TIPOS[tipo];
  otra.innerHTML = `<section class="muro portada"><figure class="foto barre"><img src="${foto(T.img)}" alt="${T.alt}"></figure>
    <div class="pano"><a class="volver" href="#inicio">Volver al inicio</a><h1>${T.titulo}</h1><p style="margin-top:18px">${T.bajada}</p>${T.aviso ? `<p class="chica">${T.aviso}</p>` : ''}<p class="acc"><a class="btn" href="#reservar" data-tipo="${tipo}">Reservar</a><a class="btn linea" href="#${tipo === 'casona' ? 'cabana' : 'casona'}">Ver ${tipo === 'casona' ? 'las cabañas' : 'la casona'}</a></p></div></section>
    <section class="muro mosaico">${T.fotos.map((n) => { const f = FOTOS.find((x) => x[0] === n); return `<button type="button" class="barre" data-foto="${n}"><img src="${foto(n)}" alt="${f[2]}"></button>`; }).join('')}</section>
    <section class="muro datos"><div class="pano cielo"><h2>Qué tiene</h2><ul class="lista">${T.tiene.map((x) => `<li>${x}</li>`).join('')}</ul></div>
    <div class="pano"><h2>Cuándo está libre</h2><div id="cal"></div><p class="acc"><a class="btn" href="#reservar" data-tipo="${tipo}">Elegir fechas</a></p></div></section>`;
  calendario($('#cal'), { tipo }); $('#cal').querySelector('.meses').style.gridTemplateColumns = '1fr';
  const un = () => { $$('#cal .mes')[1]?.remove(); const x = $('#cal .meses'); if (x) x.style.gridTemplateColumns = '1fr'; }; un();
  $('#cal').addEventListener('click', un);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('a[data-tipo]'); if (!b) return; if (b.dataset.n) S.n = +b.dataset.n;
  if (S.tipo !== b.dataset.tipo) { S.a = S.b = ''; } S.tipo = b.dataset.tipo; S.paso = 1; S.enviada = null;
});

/* ---------- Reserva en cuatro pasos ---------- */
const PASOS = ['Quiénes', 'Fechas', 'Sus datos', 'Revisar'];
const plata = (t, c, a, b) => { const v = a && b ? total(t, c, a, b) : null; return v ? pesos(v) : 'La confirma el complejo'; };
function filas() {
  const k = S.a && S.b ? noches(S.a, S.b).length : 0;
  return [['Alojamiento', nombreAloj(S.tipo, cant())], ['Personas', S.n], ['Llegada', S.a ? larga(S.a) : 'Sin elegir'], ['Salida', S.b ? larga(S.b) : 'Sin elegir'], ['Noches', k || '–'], ['Total', plata(S.tipo, cant(), S.a, S.b)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
const mensaje = (c) => `Hola, soy ${c.nombre}. Quiero reservar ${nombreAloj(c.tipo, c.cant)}.\nLlegada: ${larga(c.a)}\nSalida: ${larga(c.b)} (${noches(c.a, c.b).length} ${noches(c.a, c.b).length > 1 ? 'noches' : 'noche'})\nSomos ${c.n} personas.\nLlegamos: ${c.hora.toLowerCase()}.${c.nota ? `\n${c.nota}` : ''}`;

function reservar(foco) {
  if (S.enviada) return listo();
  const alcanza = (p) => p <= S.paso;
  otra.innerHTML = `<section class="muro reserva"><div class="pano"><ol class="pasos">${PASOS.map((t, i) => `<li class="${i + 1 < S.paso ? 'ya' : ''}" ${i + 1 === S.paso ? 'aria-current="step"' : ''}><button type="button" data-ir="${i + 1}" ${alcanza(i + 1) ? '' : 'disabled'}>${t}</button></li>`).join('')}</ol><div id="cuerpo"></div><p class="error" id="error" role="alert" hidden></p>
    <div class="pieboton">${S.paso > 1 ? '<button type="button" class="btn linea" id="atras">Atrás</button>' : '<a class="btn linea" href="#inicio">Volver al inicio</a>'}<button type="button" class="btn" id="sigue">${['Elegir fechas', 'Completar datos', 'Revisar', 'Enviar consulta'][S.paso - 1]}</button></div></div>
    <aside class="pano azul resumen"><h3>Su estadía</h3><dl id="res"></dl></aside></section>`;
  const C = $('#cuerpo'), res = () => { $('#res').innerHTML = filas(); }, falla = (t, campo) => { $('#error').textContent = t; $('#error').hidden = !t; if (campo) { campo.setAttribute('aria-invalid', 'true'); campo.focus(); } }; res();

  if (S.paso === 1) {
    C.innerHTML = '<h1 tabindex="-1">¿Cuántos son?</h1><div class="cuantos"><span id="lp2">Personas</span><div class="paso" id="cu" role="group" aria-labelledby="lp2"></div></div><div class="opciones" id="ops" role="radiogroup" aria-label="Alojamiento"></div>';
    const ops = () => {
      $('#ops').innerHTML = ['cabana', 'casona'].map((t) => { const c = cant(t), ideal = (S.n > 6) === (t === 'casona');
        return `<label class="op"><input type="radio" name="tipo" value="${t}" ${S.tipo === t ? 'checked' : ''}><img src="${foto(TIPOS[t].img)}" alt="">${ideal ? '<em>Ideal para ' + S.n + '</em>' : ''}<div><b>${t === 'casona' ? 'La casona' : c > 1 ? c + ' cabañas' : 'Una cabaña'}</b>${t === 'casona' ? 'Todos en la misma casa, hasta 12.' : c > 1 ? 'Se reparten en dos cabañas de hasta 6.' : 'Dos plantas, hasta 6 personas.'}</div></label>`; }).join('');
    };
    contador($('#cu'), 12, () => { S.tipo = S.n > 6 ? 'casona' : 'cabana'; ops(); revisa(); res(); }); ops();
    const revisa = () => { if (S.a && S.b && !libre(S.tipo, S.a, S.b)) { S.a = S.b = ''; } };
    $('#ops').onchange = (e) => { S.tipo = e.target.value; revisa(); res(); };
  }
  if (S.paso === 2) {
    C.innerHTML = `<h1 tabindex="-1">¿Cuándo vienen?</h1><p id="guia" aria-live="polite" style="margin-top:14px"></p><div id="cal"></div>`;
    const guia = () => { $('#guia').textContent = !S.a ? 'Toquen el día de llegada.' : !S.b ? `Llegan el ${larga(S.a)}. Ahora toquen el día de salida.` : `Del ${larga(S.a)} al ${larga(S.b)}. Para cambiarlas, toquen otra llegada.`; res(); };
    calendario($('#cal'), { tipo: S.tipo, rango: S, elegir: (f) => {
      falla('');
      if (!S.a || S.b || f <= S.a) { S.a = f; S.b = ''; } else if (!libre(S.tipo, S.a, f)) { S.a = f; falla('En el medio había noches ocupadas, así que tomamos ese día como nueva llegada.'); } else S.b = f;
      guia();
    } }); guia();
  }
  if (S.paso === 3) {
    C.innerHTML = `<h1 tabindex="-1">¿A nombre de quién?</h1><div class="campos"><label>Nombre<input id="f-nombre" autocomplete="name" maxlength="60"></label><label>WhatsApp<input id="f-tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" placeholder="261 555 0000"></label>
      <label class="todo">¿A qué hora llegan?<select id="f-hora"><option>Entre las 14 y las 18</option><option>Entre las 18 y las 22</option><option>Después de las 22</option><option>Todavía no sabemos</option></select></label>
      <label class="todo">Algo que debamos saber (opcional)<textarea id="f-nota" maxlength="240"></textarea></label></div><p class="chica">Es una maqueta: lo que escriban queda en este navegador y no se envía a nadie.</p>`;
    for (const k of ['nombre', 'tel', 'hora', 'nota']) { const i = $('#f-' + k); i.value = S[k]; i.oninput = () => { S[k] = i.value; i.removeAttribute('aria-invalid'); falla(''); }; }
  }
  if (S.paso === 4) C.innerHTML = `<h1 tabindex="-1">Revisen antes de enviar</h1><div class="ultimo"><dl>${filas()}<div><dt>Nombre</dt><dd>${esc(S.nombre)}</dd></div><div><dt>WhatsApp</dt><dd>${esc(S.tel)}</dd></div><div><dt>Llegan</dt><dd>${esc(S.hora)}</dd></div>${S.nota ? `<div><dt>Nota</dt><dd>${esc(S.nota)}</dd></div>` : ''}</dl></div>`;

  const ir = (p) => { S.paso = p; scrollTo({ top: 0 }); reservar(true); };
  $('.pasos').onclick = (e) => { const b = e.target.closest('[data-ir]'); if (b && +b.dataset.ir !== S.paso) ir(+b.dataset.ir); };
  if ($('#atras')) $('#atras').onclick = () => ir(S.paso - 1);
  $('#sigue').onclick = () => {
    if (S.paso === 2 && !(S.a && S.b)) return falla(S.a ? 'Falta el día de salida.' : 'Falta el día de llegada.');
    if (S.paso === 3) {
      if (S.nombre.trim().length < 2) return falla('Escriban un nombre para la reserva.', $('#f-nombre'));
      if (S.tel.replace(/\D/g, '').length < 8) return falla('Revisen el WhatsApp: faltan números.', $('#f-tel'));
    }
    if (S.paso < 4) return ir(S.paso + 1);
    if (!S.a || !S.b || !libre(S.tipo, S.a, S.b)) { S.a = S.b = ''; ir(2); return $('#error') && (($('#error').textContent = 'Esas fechas ya no están libres. Elijan otras.'), ($('#error').hidden = false)); }
    S.enviada = { id: Date.now(), nombre: S.nombre.trim(), tipo: S.tipo, cant: cant(), n: S.n, a: S.a, b: S.b, hora: S.hora, nota: S.nota.trim(), estado: 'nueva' };
    db.consultas.unshift(S.enviada); guardar(); scrollTo({ top: 0 }); listo(true);
  };
  if (foco) $('h1', C).focus({ preventScroll: true });
}
function listo(foco) {
  otra.innerHTML = `<section class="muro reserva"><div class="pano"><h1 tabindex="-1">Listo, ${esc(S.enviada.nombre)}</h1><p style="margin-top:16px">En la web real, el complejo recibiría este mensaje en su WhatsApp y les confirmaría la reserva.</p><div class="chat"><p></p></div>
    <p class="acc"><a class="btn linea" href="#inicio">Volver al inicio</a><button type="button" class="btn linea" id="nueva">Hacer otra</button></p></div>
    <aside class="pano nota"><h3>Ahora, del otro lado</h3><p>La consulta también aparece en el panel del complejo. Ahí la confirman y el calendario de la casona se bloquea solo.</p><a class="btn oscuro" href="#panel">Verla en el panel</a></aside></section>`;
  $('.chat p').textContent = mensaje(S.enviada);
  $('#nueva').onclick = () => { Object.assign(S, { paso: 1, a: '', b: '', nota: '', enviada: null }); reservar(true); };
  if (foco) $('h1', otra).focus({ preventScroll: true });
}

/* ---------- Panel del complejo ---------- */
let solapa = 'consultas', calTipo = 'casona', respondida = null;
function panel() {
  const tabs = { consultas: 'Consultas', calendario: 'Calendario', tarifas: 'Tarifas' };
  otra.innerHTML = `<section class="muro"><div class="pano"><div class="fila"><div><h1>El panel del complejo</h1><p style="margin-top:12px">Esto lo ven solo ustedes. Los datos son de ejemplo y se guardan en este navegador.</p></div><button type="button" class="btn linea chico" id="reini">Reiniciar ejemplo</button></div>
    <div class="solapas" role="tablist">${Object.entries(tabs).map(([k, t]) => `<button type="button" role="tab" id="t-${k}" data-s="${k}" aria-selected="${k === solapa}" aria-controls="hoja" tabindex="${k === solapa ? 0 : -1}">${t}${k === 'consultas' ? ` (${db.consultas.filter((c) => c.estado === 'nueva').length})` : ''}</button>`).join('')}</div><div class="hoja" id="hoja" role="tabpanel" aria-labelledby="t-${solapa}"></div></div></section>`;
  const H = $('#hoja');
  $('.solapas').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { solapa = b.dataset.s; panel(); $('#t-' + solapa).focus(); } };
  $('.solapas').onkeydown = (e) => { const ks = Object.keys(tabs), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { solapa = ks[(ks.indexOf(solapa) + d + 3) % 3]; panel(); $('#t-' + solapa).focus(); } };
  $('#reini').onclick = () => { reiniciar(); respondida = null; S.enviada = null; panel(); tablaTarifas(); $('#t-' + solapa).focus(); };
  if (solapa === 'consultas') {
    H.innerHTML = db.consultas.map((c) => { const choca = c.estado === 'nueva' && !libre(c.tipo, c.a, c.b);
      return `<article class="consulta"><div><h3>${esc(c.nombre)} <small class="${c.estado}">${{ nueva: 'Nueva', confirmada: 'Confirmada', rechazada: 'Sin lugar' }[c.estado]}</small></h3><p class="may" style="margin-top:8px">${nombreAloj(c.tipo, c.cant)}, ${c.n} personas. Del ${corta(c.a)} al ${corta(c.b)}, ${noches(c.a, c.b).length} noches.</p>${c.nota ? `<p>${esc(c.nota)}</p>` : ''}${choca ? '<p class="error">Estas fechas ya están ocupadas.</p>' : ''}</div>
      ${c.estado === 'nueva' ? `<p class="acc"><button type="button" class="btn chico" data-ok="${c.id}" ${choca ? 'disabled' : ''}>Confirmar</button><button type="button" class="btn linea chico" data-no="${c.id}">Sin lugar</button></p>` : ''}${respondida === c.id ? `<div class="chat"><p>${c.estado === 'confirmada' ? `¡Hola, ${esc(c.nombre)}! Les confirmamos ${nombreAloj(c.tipo, c.cant)} del ${corta(c.a)} al ${corta(c.b)}. Los esperamos desde las 14.` : `¡Hola, ${esc(c.nombre)}! Para esas fechas no nos queda lugar. ¿Quieren que les pasemos otras?`}</p></div>` : ''}</article>`; }).join('') + '<p class="chica">Al responder, el mensaje para el huésped se arma solo. Las cabañas son varias, así que ese calendario se cierra a mano cuando no queda ninguna.</p>';
    H.onclick = (e) => { const b = e.target.closest('[data-ok],[data-no]'); if (!b) return; const c = db.consultas.find((x) => x.id === +(b.dataset.ok || b.dataset.no));
      c.estado = b.dataset.ok ? 'confirmada' : 'rechazada'; if (b.dataset.ok && c.tipo === 'casona') db.ocupadas.casona.push(...noches(c.a, c.b)); respondida = c.id; guardar(); panel(); $('#t-consultas').focus({ preventScroll: true }); };
  }
  if (solapa === 'calendario') {
    H.innerHTML = `<div class="llave" role="group" aria-label="Alojamiento"><button type="button" data-ct="casona" aria-pressed="${calTipo === 'casona'}">Casona</button><button type="button" data-ct="cabana" aria-pressed="${calTipo === 'cabana'}">Cabañas</button></div><p style="margin-top:18px">Toquen un día para ocuparlo o liberarlo. Los huéspedes lo ven al instante.</p><div id="cal"></div>`;
    calendario($('#cal'), { tipo: calTipo, marcar: (f) => { const o = db.ocupadas[calTipo], i = o.indexOf(f); if (i < 0) o.push(f); else db.ocupadas[calTipo] = o.filter((x) => x !== f); guardar(); } });
    H.querySelector('.llave').onclick = (e) => { const b = e.target.closest('[data-ct]'); if (b) { calTipo = b.dataset.ct; panel(); $(`[data-ct=${calTipo}]`).focus(); } };
  }
  if (solapa === 'tarifas') {
    H.innerHTML = `<p>Pongan un precio por noche. Aparece en la tabla de tarifas y en el total de cada reserva.</p><div class="carga-t"><span class="cabeza"></span><b class="cabeza">Cabaña</b><b class="cabeza">Casona</b>${Object.entries(TEMPORADAS).map(([k, [a, b]]) => `<strong>${a}<small>${b}</small></strong>${['cabana', 'casona'].map((t) => `<input inputmode="numeric" data-t="${k}" data-k="${t}" maxlength="11" aria-label="${a}, ${TIPOS[t].nombre}" placeholder="${TIPOS[t].nombre}" value="${db.tarifas[k][t] ? db.tarifas[k][t].toLocaleString('es-AR') : ''}">`).join('')}`).join('')}</div><p class="chica" id="guardado" role="status"></p><p class="acc"><a class="btn" href="#tarifas">Ver cómo queda en la web</a></p>`;
    H.oninput = (e) => { const i = e.target, v = +i.value.replace(/\D/g, ''); i.value = v ? v.toLocaleString('es-AR') : ''; db.tarifas[i.dataset.t][i.dataset.k] = v || undefined; guardar(); tablaTarifas(); $('#guardado').textContent = 'Tarifa guardada.'; };
  }
}

/* ---------- Navegación ---------- */
const VISTAS = { casona: () => ficha('casona'), cabana: () => ficha('cabana'), reservar: () => reservar(), panel };
const TITULOS = { casona: 'La casona', cabana: 'Las cabañas', reservar: 'Reservar', panel: 'Panel del complejo' };
let actual = 'inicio', turno = 0;
function mostrar(h) {
  const v = VISTAS[h]; inicio.hidden = !!v; otra.hidden = !v; otra.className = v ? 'vista' : ''; otra.innerHTML = '';
  if (v) { v(); mirar(otra); scrollTo({ top: 0, behavior: 'instant' }); } else { tablaTarifas(); medir(); const d = h && h !== 'inicio' && document.getElementById(h); if (d) d.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' }); }
  pintar();
  document.title = `${v ? TITULOS[h] + ', ' : ''}Rincón de Potrerillos, propuesta de web`;
  $$('.cab nav a').forEach((a) => (a.hash === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
}
function navegar() {
  const h = location.hash.slice(1) || 'inicio', id = ++turno; menu(false);
  if (h === 'contenido') return;
  const vh = VISTAS[h] ? h : 'inicio';
  if (vh === actual && vh === 'inicio') { const d = document.getElementById(h); if (d && h !== 'inicio') d.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }); else scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' }); return; }
  const cambia = () => { if (id !== turno) return; actual = vh; mostrar(h); $('#contenido').focus({ preventScroll: true }); };
  if (quieto || !document.startViewTransition) return cambia();
  const t = document.startViewTransition(cambia); t.ready.catch(() => {}); t.finished.catch(() => {});
}
addEventListener('hashchange', navegar);
// Tocar de nuevo el mismo enlace también tiene que llevar al lugar
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) { e.preventDefault(); navegar(); } });
function menu(si) { $('#menu').classList.toggle('on', si); $('#abre').setAttribute('aria-expanded', si); pintar(); }
$('#abre').onclick = () => menu($('#abre').getAttribute('aria-expanded') !== 'true');
addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#menu').classList.contains('on')) { menu(false); $('#abre').focus(); } });

/* ---------- Arranque ---------- */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
{ const h = location.hash.slice(1); actual = VISTAS[h] ? h : 'inicio'; mostrar(h); }
mirar(); document.fonts.ready.then(medir);
