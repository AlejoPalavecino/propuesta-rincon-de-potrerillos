// La consulta: cuántos son, dónde, cuándo y el mensaje. Termina en el WhatsApp del complejo; no guarda datos en ningún servidor.
(() => {
  const RAIZ = document.body.dataset.raiz, WA = `https://wa.me/${document.body.dataset.wa}`, CLAVE = 'rdp-consulta', PASOS = ['Cuántos', 'Dónde', 'Cuándo', 'Enviar'];
  const S = { n: Number(document.body.dataset.n) || 4, alo: '', a: '', b: '', nombre: '', nota: '' };
  try { Object.assign(S, JSON.parse(sessionStorage.getItem(CLAVE))); } catch { /* sin almacenamiento */ }
  const guardar = () => { try { sessionStorage.setItem(CLAVE, JSON.stringify(S)); } catch { /* sigue en memoria */ } };

  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fecha = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const mas = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
  const larga = (s) => fecha(s).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }), corta = (s) => fecha(s).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
  const noches = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5), dicen = (k) => `${k} ${k === 1 ? 'noche' : 'noches'}`;
  const hoy = iso(new Date()); if (S.a && S.a < hoy) S.a = S.b = '';

  const OPC = {
    'una cabaña': ['Una cabaña', 'Hasta 6 personas, con hogar a leña y churrasquera.', 'rosas-y-picos-nevados', (n) => n <= 6],
    'dos cabañas': ['Dos cabañas', 'Para repartirse, hasta 6 en cada una.', 'cabanas-y-cordillera', (n) => n > 6 && n <= 12],
    'la casona': ['La casona', 'Hasta 12 en la misma casa, con cuatro dormitorios.', 'casona-mesa', (n) => n <= 12],
    'la casona y cabañas': ['La casona y cabañas', 'La casona para 12 y el resto al lado.', 'complejo-verano', (n) => n > 12],
  };
  const ideal = (n) => (n <= 6 ? 'una cabaña' : n <= 12 ? 'la casona' : 'la casona y cabañas');
  const sugiere = (n) => (n <= 6 ? 'Entran cómodos en una cabaña.' : n <= 12 ? 'Entran todos en la casona, en la misma mesa.' : 'La mesa es para doce: conviene sumar una cabaña a la casona.');
  const mensaje = () => {
    const l = [`Hola${S.nombre.trim() ? `, soy ${S.nombre.trim()}` : ''}. Quería consultar por ${S.alo || ideal(S.n)} en Rincón de Potrerillos.`];
    if (S.a) l.push(`Llegada: ${larga(S.a)}`); if (S.b) l.push(`Salida: ${larga(S.b)} (${dicen(noches(S.a, S.b))})`); if (!S.a) l.push('Todavía no tenemos las fechas.');
    l.push(S.n === 1 ? 'Es para 1 persona.' : `Somos ${S.n} personas.`); if (S.nota.trim()) l.push(S.nota.trim()); return l.join('\n');
  };

  /* ---------- La mesa de doce lugares ---------- */
  const mesas = [];
  function mesa(el, cambia) {
    const silla = (i) => `<button type="button" class="silla" data-k="${i}" style="--k:${i}" tabindex="-1" aria-hidden="true"></button>`;
    el.className = 'mesa'; el.innerHTML = `<div class="lugares"><div class="lado a">${[0, 2, 4, 6, 8].map(silla).join('')}</div><div class="punta">${silla(10)}</div><div class="tabla" role="group" aria-label="Cantidad de personas"><button type="button" data-d="-1" aria-label="Una persona menos">−</button><output aria-live="polite"></output><button type="button" data-d="1" aria-label="Una persona más">+</button></div><div class="punta d">${silla(11)}</div><div class="lado b">${[1, 3, 5, 7, 9].map(silla).join('')}</div></div><p class="sugiere" aria-live="polite"></p>`;
    const ver = () => {
      $('output', el).innerHTML = `<b>${S.n}</b>${S.n === 1 ? 'persona' : 'personas'}`; $('.sugiere', el).textContent = sugiere(S.n);
      $$('.silla', el).forEach((s) => s.classList.toggle('on', +s.dataset.k < S.n)); $('[data-d="-1"]', el).disabled = S.n <= 1; $('[data-d="1"]', el).disabled = S.n >= 24;
    };
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; S.n = b.dataset.d ? Math.max(1, Math.min(24, S.n + +b.dataset.d)) : +b.dataset.k + 1; if (S.alo && !OPC[S.alo][3](S.n)) S.alo = ''; guardar(); mesas.forEach((f) => f()); cambia?.(); };
    ver(); mesas.push(ver); return ver;
  }

  /* ---------- Ventana ---------- */
  const D = document.createElement('dialog'); D.id = 'reserva'; D.setAttribute('aria-labelledby', 'r-t');
  D.innerHTML = `<div class="r-foto">${Object.values(OPC).map(([, , f]) => `<img alt="" data-src="${RAIZ}fotos/${f}.webp">`).join('')}<dl></dl></div>
    <div class="r-cuerpo"><div class="r-cab"><ol>${PASOS.map((t, i) => `<li><button type="button" data-ir="${i}">${t}</button></li>`).join('')}</ol><button type="button" class="enlace" data-cerrar>Cerrar</button></div>
    <div class="r-paso"></div><div class="r-pie"><button type="button" class="enlace" id="r-atras">Atrás</button><p class="aviso-r" role="alert"></p><button type="button" class="btn sol" id="r-sigue"></button></div></div>`;
  document.body.append(D); const C = $('.r-paso', D), aviso = $('.aviso-r', D); let paso = 0, tope = 0, desde = null;

  function resumen() {
    const alo = S.alo || ideal(S.n), v = [['Personas', S.n], ['Alojamiento', OPC[alo][0]], ['Fechas', S.b ? `${corta(S.a)} al ${corta(S.b)}` : 'Sin elegir'], ['Estadía', S.b ? dicen(noches(S.a, S.b)) : '–']];
    $('.r-foto dl', D).innerHTML = v.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $$('.r-foto img', D).forEach((im, i) => { const va = Object.keys(OPC)[i] === alo; if (va && !im.src && matchMedia('(min-width:821px)').matches) im.src = im.dataset.src; im.classList.toggle('va', va); });
  }
  function calendario(el, dice) {
    const H = fecha(hoy), piso = new Date(H.getFullYear(), H.getMonth(), 1), fin = new Date(H.getFullYear() + 1, H.getMonth(), 1), ini = fecha(S.a || mas(hoy, 1)); let m = new Date(ini.getFullYear(), ini.getMonth(), 1);
    const mes = (d) => {
      const pri = (d.getDay() + 6) % 7, cu = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), t = d.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }); let s = '';
      for (let i = 1; i <= cu; i++) {
        const f = iso(new Date(d.getFullYear(), d.getMonth(), i)), c = f === S.a ? `pt ${S.b ? 'ini' : 'solo'}` : f === S.b ? 'pt fin' : S.b && f > S.a && f < S.b ? 'en' : '';
        s += `<button type="button" data-f="${f}" class="${c}" ${f < hoy ? 'disabled' : ''} aria-label="${larga(f)}${f === S.a ? ', llegada' : f === S.b ? ', salida' : ''}"${i === 1 ? ` style="grid-column:${pri + 1}"` : ''}>${i}</button>`;
      }
      return `<div class="mes"><h3>${t[0].toUpperCase() + t.slice(1)}</h3><div class="dias">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<span aria-hidden="true">${x}</span>`).join('')}${s}</div></div>`;
    };
    const ver = () => {
      const a = document.activeElement, foco = a?.dataset?.f, nav = a?.dataset?.m; el.className = 'cal';
      el.innerHTML = `<button type="button" class="nav a" data-m="-1" aria-label="Mes anterior" ${m <= piso ? 'disabled' : ''}>‹</button><button type="button" class="nav s" data-m="1" aria-label="Mes siguiente" ${m >= fin ? 'disabled' : ''}>›</button><div class="meses">${mes(m)}${mes(new Date(m.getFullYear(), m.getMonth() + 1, 1))}</div>`;
      (foco ? $(`[data-f="${foco}"]`, el) : nav ? $(`[data-m="${nav}"]:not(:disabled)`, el) || $('[data-m]:not(:disabled)', el) : null)?.focus({ preventScroll: true }); dice();
    };
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.m) m = new Date(m.getFullYear(), m.getMonth() + +b.dataset.m, 1); else if (!S.a || S.b || b.dataset.f <= S.a) { S.a = b.dataset.f; S.b = ''; } else S.b = b.dataset.f;
      aviso.textContent = ''; guardar(); resumen(); ver();
    };
    // Mientras se elige la salida, se ve el tramo que quedaría marcado
    const previa = (f) => $$('[data-f]', el).forEach((x) => x.classList.toggle('pre', !!(f && S.a && !S.b && x.dataset.f > S.a && x.dataset.f <= f)));
    el.onpointerover = el.onfocusin = (e) => previa(e.target.dataset?.f); el.onpointerleave = () => previa();
    ver(); return (a, b) => { S.a = a; S.b = b; const d = fecha(a); m = new Date(d.getFullYear(), d.getMonth(), 1); aviso.textContent = ''; guardar(); resumen(); ver(); };
  }
  function pintar(atras) {
    tope = Math.max(tope, paso); aviso.textContent = ''; mesas.splice(mesas.findIndex((f) => f.v), mesas.some((f) => f.v) ? 1 : 0);
    $$('.r-cab li', D).forEach((l, i) => { l.className = i < paso ? 'ya' : ''; l.toggleAttribute('aria-current', i === paso); if (i === paso) l.setAttribute('aria-current', 'step'); $('button', l).disabled = i > tope; });
    $('#r-atras', D).style.visibility = paso ? '' : 'hidden'; $('#r-sigue', D).textContent = ['Elegir dónde', 'Elegir fechas', 'Ver el mensaje', 'Abrir WhatsApp'][paso];
    const caja = document.createElement('div'); if (atras) caja.className = 'atras';
    if (paso === 0) { caja.innerHTML = '<h2 id="r-t" tabindex="-1">¿Cuántos se sientan a la mesa?</h2><p>Toquen un lugar o usen los botones.</p><div></div>'; const v = mesa(caja.lastChild, resumen); v.v = true; }
    if (paso === 1) {
      const id = ideal(S.n); if (!S.alo) S.alo = id;
      caja.innerHTML = `<h2 id="r-t" tabindex="-1">¿Dónde duermen?</h2><p>Para ${S.n === 1 ? 'una persona' : `${S.n} personas`} pueden elegir entre estas opciones.</p><div class="opciones" role="radiogroup" aria-labelledby="r-t">${Object.entries(OPC).filter(([, o]) => o[3](S.n)).map(([k, [t, d, f]]) => `<label class="op"><input type="radio" name="alo" value="${k}" ${S.alo === k ? 'checked' : ''}><i><img src="${RAIZ}fotos/${f}-640.webp" alt=""></i>${k === id ? '<em>Recomendada</em>' : ''}<div><b>${t}</b>${d}</div></label>`).join('')}</div>`;
      caja.onchange = (e) => { S.alo = e.target.value; guardar(); resumen(); }; guardar();
    }
    if (paso === 2) {
      caja.innerHTML = '<h2 id="r-t" tabindex="-1">¿Cuándo vienen?</h2><p id="r-g" aria-live="polite"></p><div class="atajos"><button type="button" data-x="finde">El próximo fin de semana</button><button type="button" data-x="semana">Una semana, de sábado a sábado</button><button type="button" data-x="no">Todavía no sabemos</button></div><div></div>';
      const g = $('#r-g', caja), pone = calendario(caja.lastChild, () => { g.textContent = !S.a ? 'Toquen el día de llegada.' : !S.b ? `Llegan el ${larga(S.a)}. Ahora toquen el día de salida.` : `Del ${larga(S.a)} al ${larga(S.b)}, ${dicen(noches(S.a, S.b))}.`; });
      const prox = (d) => mas(hoy, (d - fecha(hoy).getDay() + 7) % 7);
      $('.atajos', caja).onclick = (e) => { const x = e.target.dataset.x; if (x === 'finde') pone(prox(5), mas(prox(5), 2)); if (x === 'semana') pone(prox(6), mas(prox(6), 7)); if (x === 'no') { S.a = S.b = ''; guardar(); resumen(); ir(3); } };
    }
    if (paso === 3) {
      caja.innerHTML = `<h2 id="r-t" tabindex="-1">Así les llega</h2><p>El complejo responde por WhatsApp si hay lugar y cuánto sale. Nada queda reservado hasta que lo confirmen.</p><div class="campos"><div><label>Nombre (opcional)<input id="r-nombre" autocomplete="name" maxlength="60"></label><label>Algo que quieran contar (opcional)<textarea id="r-nota" rows="4" maxlength="240"></textarea></label></div><div><div class="chat"><p></p></div><button type="button" class="enlace" id="r-copia">Copiar el mensaje</button></div></div>`;
      const v = () => { $('.chat p', caja).textContent = mensaje(); };
      for (const k of ['nombre', 'nota']) { const i = $(`#r-${k}`, caja); i.value = S[k]; i.oninput = () => { S[k] = i.value; guardar(); v(); }; } v();
      $('#r-copia', caja).onclick = async (e) => { try { await navigator.clipboard.writeText(mensaje()); e.target.textContent = 'Copiado'; } catch { getSelection().selectAllChildren($('.chat p', caja)); e.target.textContent = 'Seleccionado: cópienlo desde el menú'; } };
    }
    C.replaceChildren(caja); C.scrollTop = 0; resumen(); if (D.open) $('#r-t', D).focus({ preventScroll: true });
  }
  const ir = (p) => { const at = p < paso; paso = p; pintar(at); };
  $('.r-cab', D).onclick = (e) => { const b = e.target.closest('[data-ir]'); if (b) ir(+b.dataset.ir); if (e.target.closest('[data-cerrar]')) D.close(); };
  $('#r-atras', D).onclick = () => ir(paso - 1);
  $('#r-sigue', D).onclick = () => {
    if (paso === 2 && !S.b) { aviso.textContent = S.a ? 'Falta el día de salida.' : 'Falta el día de llegada.'; return; }
    if (paso < 3) return ir(paso + 1);
    open(`${WA}?text=${encodeURIComponent(mensaje())}`, '_blank', 'noopener'); aviso.textContent = 'Si WhatsApp no se abrió, copien el mensaje.';
  };
  D.addEventListener('close', () => { document.body.classList.remove('fija'); desde?.focus({ preventScroll: true }); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-reserva]'); if (!b) return; e.preventDefault(); desde = b; const alo = b.dataset.alo;
    if (alo && OPC[alo][3](S.n)) S.alo = alo; paso = +b.dataset.reserva; guardar(); pintar(); if (menu.classList.contains('on')) abrirMenu(false); document.body.classList.add('fija'); D.showModal(); $('#r-t', D).focus({ preventScroll: true });
  });
  $$('[data-mesa]').forEach((el) => mesa(el));
})();
