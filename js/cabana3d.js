// La cabaña por dentro: el techo se levanta y se ve dónde duerme cada uno.
import * as THREE from 'three';
import { C, caja, hastial, materiales, techo } from './piezas3d.js';

export function crearCabana(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
  const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 100), M = materiales(), G = new THREE.Group(); E.add(G);
  E.add(new THREE.HemisphereLight(0xffffff, 0xbfa58a, 2.1));
  const sol = new THREE.DirectionalLight(0xfff1d6, 2.8); sol.position.set(6, 12, 9); sol.castShadow = true; sol.shadow.mapSize.setScalar(1024);
  Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); sol.shadow.bias = -.0008; sol.shadow.normalBias = .03; E.add(sol);

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const piso = mat(0xb9683f), revoque = mat(0xf3e7cd), tabla = mat(0xa8703f), sabana = mat(0xffffff);
  const camas = { 1: [], 2: [], 3: [] };
  const W = 8, D = 5.4, H = 2.5;

  G.add(caja(W + 2.4, .3, D + 2.2, mat(0x86ab55), 0, -.3, 0), caja(W + .2, .16, D + .2, piso, 0, -.07, 0));
  // Paredes: fondo y costados. El frente queda abierto.
  G.add(caja(W, H, .16, M.ladrillo, 0, H / 2, -D / 2), caja(.16, H, D, M.ladrillo, -W / 2, H / 2, 0), caja(.16, H, D, M.ladrillo, W / 2, H / 2, 0));
  G.add(caja(W - .2, H - .1, .04, revoque, 0, H / 2, -D / 2 + .11), caja(.12, H, D - .3, revoque, -.6, H / 2, -.1));
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) G.add(caja(.26, H, .26, M.viga, x, H / 2, z));
  for (const z of [-D / 2, D / 2]) G.add(caja(W + .26, .24, .26, M.viga, 0, H, z));
  G.add(caja(.2, H, .2, M.viga, -.6, H / 2, D / 2));
  // Ventanas con cortinas de guarda amarilla
  for (const x of [-2.6, 2]) {
    G.add(caja(1.6, 1.1, .1, M.madera, x, 1.5, -D / 2 + .14), caja(1.36, .88, .12, M.vidrio, x, 1.5, -D / 2 + .15));
    for (const s of [-1, 1]) G.add(caja(.34, 1.4, .1, mat(0x4f8c9c), x + s * .9, 1.45, -D / 2 + .22), caja(.35, .16, .12, mat(C.guarda), x + s * .9, 2.08, -D / 2 + .22));
  }
  // Hogar, mesa y sillas
  G.add(caja(.9, 2.4, .8, M.ladrillo, W / 2 - .6, 1.2, -D / 2 + .6), caja(.55, .6, .1, mat(0xff8a2b), W / 2 - .6, .5, -D / 2 + 1.02));
  G.add(caja(1.5, .1, .8, M.madera, .9, .78, 1.5)); for (const x of [.3, 1.5]) for (const z of [1.2, 1.8]) G.add(caja(.09, .76, .09, M.madera, x, .38, z));
  for (const [x, z] of [[.5, .8], [1.3, .8], [.5, 2.2], [1.3, 2.2]]) G.add(caja(.36, .07, .36, tabla, x, .45, z), caja(.36, .5, .06, tabla, x, .72, z + (z < 1.5 ? -.16 : .16)));

  function cama(grupo, x, y, z, w, l, giro = 0, sillon) {
    const g = new THREE.Group(), manta = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: C.guarda, emissiveIntensity: 0 });
    g.add(caja(w, .28, l, M.madera, 0, .18, 0), caja(w - .06, .2, l - .06, sabana, 0, .4, 0), caja(w - .02, .12, l * .66, manta, 0, .48, l * .15));
    if (sillon) g.add(caja(w, .55, .16, manta, 0, .75, -l / 2 + .02)); else g.add(caja(w, .85, .1, M.madera, 0, .55, -l / 2));
    const almohadas = w > 1.3 ? [-w / 4, w / 4] : [0]; almohadas.forEach((a) => g.add(caja(.5, .14, .34, sabana, a, .56, -l / 2 + .32)));
    g.position.set(x, y, z); g.rotation.y = giro; G.add(g); camas[grupo].push(manta); return g;
  }
  cama(1, -2.5, 0, -1, 1.75, 2.1);
  cama(3, 3.2, 0, 1.1, .85, 1.95, -Math.PI / 2 + 1.57, true); cama(3, 1.75, 0, -1.55, .85, 1.95, Math.PI / 2, true);

  // Planta alta, que se separa de la baja
  const alta = new THREE.Group();
  alta.add(caja(W - .3, .16, D - .3, tabla, 0, 0, 0));
  const fondo = hastial(W, 2.7, M.ladrillo); fondo.rotation.y = 0; fondo.position.set(0, .05, -D / 2); alta.add(fondo);
  for (let i = 0; i < 9; i++) alta.add(caja(.07, .7, .07, M.madera, -3 + i * .75, .42, D / 2 - .4)); alta.add(caja(6.2, .08, .1, M.madera, 0, .8, D / 2 - .4));
  for (const x of [-1.25, 1.25]) alta.add(cama(2, x, .06, -.5, .95, 2));
  alta.add(caja(1, .7, .1, M.madera, 0, 1.5, -D / 2 + .22), caja(.8, .5, .12, M.vidrio, 0, 1.5, -D / 2 + .24));
  G.add(alta);
  const tapa = techo(W, D, 2.8, M.chapa, .6); G.add(tapa);

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let giro = -.5, meta = -.5, abre = 0, abierta = 0, visible = false, id = 0, previo = 0, t = 0, usa = 2, tocado = false, W0 = 0, H0 = 0;
  const brillo = { 1: 0, 2: 0, 3: 0 };
  function medir() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === W0 && h === H0)) return; W0 = w; H0 = h;
    R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  function bucle(ms) {
    id = requestAnimationFrame(bucle); const dt = Math.min(.05, (ms - previo) / 1000); previo = ms; t += dt; medir();
    const s = quieto ? 1 : 1 - Math.exp(-dt * 3.2);
    abre += (abierta - abre) * s; if (!tocado && !quieto) meta = -.42 + Math.sin(t * .35) * .3; giro += (meta - giro) * (quieto ? 1 : 1 - Math.exp(-dt * 7));
    G.rotation.y = giro; alta.position.y = H + .1 + abre * 1.5; tapa.position.y = H + .1 + abre * 4.3; tapa.rotation.z = abre * .05;
    for (const k of [1, 2, 3]) { brillo[k] += ((k <= usa ? 1 : 0) - brillo[k]) * s; camas[k].forEach((m) => { m.color.set(0xffffff).lerp(new THREE.Color(C.guarda), brillo[k]); m.emissiveIntensity = brillo[k] * .35; }); }
    const lejos = (cam.aspect < 1.1 ? 24 : 20) + abre * 4; cam.position.set(0, 6.5 + abre * 3, lejos); cam.lookAt(0, 2 + abre * 1.7, 0); R.render(E, cam);
  }
  const marcha = () => { const debe = visible && !document.hidden; if (debe && !id) { previo = performance.now(); id = requestAnimationFrame(bucle); } if (!debe && id) { cancelAnimationFrame(id); id = 0; } };
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; marcha(); }).observe(canvas); document.addEventListener('visibilitychange', marcha);

  let x0 = null; const limite = (v) => Math.max(-1.1, Math.min(1.1, v));
  canvas.addEventListener('pointerdown', (e) => { x0 = e.clientX; tocado = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (x0 === null) return; meta = limite(meta + (e.clientX - x0) * .008); x0 = e.clientX; });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { x0 = null; });
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (d) { tocado = true; meta = limite(meta + d); e.preventDefault(); } });

  return { abrir(si) { abierta = si ? 1 : 0; }, personas(n) { usa = n > 6 ? 3 : Math.ceil(n / 2); } };
}
