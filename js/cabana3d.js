// La cabaña por dentro: el techo se levanta y se ve dónde duerme cada uno.
import * as THREE from 'three';
import { C, ambiente, caja, fundir, hastial, malla, material, materiales, palo, techo, uvCaja, ventana } from './piezas3d.js';
import { S, liviano } from './superficies.js';

export async function crearCabana(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
  const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 100), M = materiales(), G = new THREE.Group(); E.add(G);
  const SOL = new THREE.Vector3(7, 11, 8); E.environment = ambiente(R, SOL); E.environmentIntensity = .75; R.toneMappingExposure = 1.05;
  E.add(new THREE.HemisphereLight(0xffffff, 0xbfa58a, .5));
  const sol = new THREE.DirectionalLight(0xffecd0, 3.6); sol.position.copy(SOL); sol.castShadow = true; sol.shadow.mapSize.setScalar(liviano ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 10, bottom: -7 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .025; E.add(sol);

  const piso = material(0xffffff, S.baldosa(), { roughness: .55 }, [1.6, 1.6]), revoque = material(0xfaf1dd, S.revoque(), { roughness: .95 }, [2, 2]);
  const tabla = material(0xb98352, S.madera(), { roughness: .6 }, [1.6, .5], true), sabana = material(0xf7f5ef, S.tela(), { roughness: .95 }, [1.3, 1.3]);
  const cortina = material(0x3f7f90, S.tela(), { roughness: .95 }, [1.2, 1.2]), guarda = material(C.guarda, S.tela(), { roughness: .95 }, [1, 1]);
  const pasto = material(0xe4efcf, S.pasto(), { roughness: 1 }, [2.2, 2.2]);
  const camas = { 1: [], 2: [], 3: [] };
  const W = 8, D = 5.4, H = 2.5, B = new THREE.Group();

  B.add(caja(W + 2.4, .3, D + 2.2, pasto, 0, -.32, 0, .09), caja(W + .5, .2, D + .5, M.muro, 0, -.12, 0), caja(W + .2, .16, D + .2, piso, 0, -.07, 0));
  // Paredes: fondo y costados. El frente queda abierto.
  B.add(caja(W, H, .16, M.ladrillo, 0, H / 2, -D / 2), caja(.16, H, D, M.ladrillo, -W / 2, H / 2, 0), caja(.16, H, D, M.ladrillo, W / 2, H / 2, 0));
  B.add(caja(W - .2, H - .1, .04, revoque, 0, H / 2, -D / 2 + .11), caja(.12, H, D - .3, revoque, -.6, H / 2, -.1), caja(W - .2, .12, .03, M.madera, 0, .08, -D / 2 + .14));
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) B.add(caja(.26, H, .26, M.viga, x, H / 2, z));
  for (const z of [-D / 2, D / 2]) B.add(caja(W + .3, .24, .3, M.viga, 0, H, z));
  B.add(caja(.2, H, .2, M.viga, -.6, H / 2, D / 2));
  // Ventanas con cortinas de guarda amarilla, con sus pliegues
  const pano = (w, h, mat, x, y, z) => {
    const g0 = new THREE.PlaneGeometry(w, h, 24, 6), p = g0.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = .5 - p.getY(i) / h; p.setZ(i, Math.cos((p.getX(i) / w + .5) * 6.283 * 4) * .035 * (.6 + k * .6)); }
    g0.computeVertexNormals(); const m = malla(uvCaja(g0.toNonIndexed(), mat), mat, x, y, z); mat.side = THREE.DoubleSide; return m;
  };
  for (const x of [-2.6, 2]) {
    const v = ventana(M, 1.36, .88); v.position.set(x, 1.5, -D / 2 + .17); B.add(v);
    const barral = palo(.022, 2.4, M.hierro, 8); barral.rotation.z = Math.PI / 2; barral.position.set(x, 2.2, -D / 2 + .32); B.add(barral);
    for (const s of [-1, 1]) B.add(pano(.42, 1.45, cortina, x + s * .92, 1.44, -D / 2 + .31), pano(.43, .16, guarda, x + s * .92, 2.1, -D / 2 + .33));
  }
  // Hogar con leños, mesa y sillas
  const hx = W / 2 - .62, hz = -D / 2 + .55, brasa = new THREE.MeshStandardMaterial({ color: 0x30160a, emissive: 0xff6a1c, emissiveIntensity: 2.2 });
  B.add(caja(.9, .35, .8, M.ladrillo, hx, .17, hz, 0), caja(.9, 1.45, .8, M.ladrillo, hx, 1.77, hz, 0), caja(.9, .75, .12, M.ladrillo, hx, .7, hz - .34, 0), caja(1.06, .1, .94, M.madera, hx, 1.12, hz));
  for (const s of [-1, 1]) B.add(caja(.14, .75, .8, M.ladrillo, hx + s * .38, .7, hz, 0));
  for (const [y, z, g] of [[.42, .1, .12], [.42, .26, -.16], [.52, .18, .3]]) { const l = palo(.055, .5, y > .5 ? M.corteza : brasa, 8); l.rotation.set(0, g, Math.PI / 2); l.position.set(hx, y, hz + z); B.add(l); }
  const lumbre = new THREE.PointLight(0xff8a3a, 2.2, 3.2, 1.8); lumbre.position.set(hx, .75, hz + .5); G.add(lumbre);
  for (let i = 0; i < 4; i++) B.add(caja(1.5, .06, .195, M.madera, .9, .78, 1.2 + i * .2)); B.add(caja(1.3, .09, .6, M.madera, .9, .71, 1.5));
  for (const x of [.3, 1.5]) for (const z of [1.2, 1.8]) B.add(caja(.08, .74, .08, M.madera, x, .37, z));
  for (const [x, z] of [[.5, .8], [1.3, .8], [.5, 2.2], [1.3, 2.2]]) {
    const s = z < 1.5 ? -1 : 1; B.add(caja(.4, .045, .38, tabla, x, .45, z));
    for (const a of [-.165, .165]) B.add(caja(.04, .45, .04, tabla, x + a, .22, z - s * .15), caja(.04, .95, .04, tabla, x + a, .47, z + s * .17));
    for (const y of [.62, .76, .9]) B.add(caja(.3, .07, .022, tabla, x, y, z + s * .17));
  }

  function cama(grupo, x, y, z, w, l, giro = 0, sillon) {
    const g = new THREE.Group(), manta = material(0xffffff, S.tela(), { roughness: .95, relieve: 1.4, emissive: C.guarda, emissiveIntensity: 0 }, [1.5, 1.5]);
    g.add(caja(w, .2, l, M.madera, 0, .2, 0)); for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(caja(.08, .2, .08, M.madera, a * (w / 2 - .06), .06, b * (l / 2 - .06)));
    g.add(caja(w - .05, .22, l - .05, sabana, 0, .41, 0, .07));
    g.add(caja(w + .03, .2, l * .64, manta, 0, .45, l * .17, .06), caja(w + .045, .07, .3, sabana, 0, .53, -l * .13, .03));
    if (sillon) g.add(caja(w, .5, .2, manta, 0, .74, -l / 2 + .06, .08)); else g.add(caja(w, .5, .06, M.madera, 0, .66, -l / 2), caja(w + .08, .07, .1, M.madera, 0, .93, -l / 2));
    const almohadas = w > 1.3 ? [-w / 4, w / 4] : [0]; almohadas.forEach((a) => { const o = caja(.56, .17, .36, sabana, a, .59, -l / 2 + .3, .08); o.rotation.x = -.16; g.add(o); });
    g.position.set(x, y, z); g.rotation.y = giro; G.add(g); camas[grupo].push(manta); return g;
  }
  G.add(fundir(B));
  cama(1, -2.5, 0, -1, 1.75, 2.1);
  cama(3, 3.2, 0, 1.1, .85, 1.95, -Math.PI / 2 + 1.57, true); cama(3, 1.75, 0, -1.55, .85, 1.95, Math.PI / 2, true);

  // Planta alta, que se separa de la baja
  const alta = new THREE.Group();
  const A = new THREE.Group();
  for (let i = 0; i < 18; i++) A.add(caja(W - .3, .07, (D - .3) / 18 - .008, tabla, 0, .045, -(D - .3) / 2 + (i + .5) * (D - .3) / 18));
  for (let i = 0; i < 9; i++) A.add(caja(.1, .14, D - .4, M.madera, -W / 2 + .4 + i * (W - .8) / 8, -.06, 0));
  const fondo = hastial(W, 2.7, M.ladrillo); fondo.position.set(0, .05, -D / 2); A.add(fondo);
  for (let i = 0; i < 22; i++) A.add(caja(.045, .7, .045, M.madera, -3.1 + i * 6.2 / 21, .42, D / 2 - .4)); A.add(caja(6.3, .07, .1, M.madera, 0, .8, D / 2 - .4));
  const va = ventana(M, .8, .5); va.position.set(0, 1.5, -D / 2 + .24); A.add(va); alta.add(fundir(A));
  for (const x of [-1.25, 1.25]) alta.add(cama(2, x, .06, -.5, .95, 2));
  G.add(alta);
  const tapa = fundir(techo(W, D, 2.8, M, .6)); G.add(tapa);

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
    for (const k of [1, 2, 3]) { brillo[k] += ((k <= usa ? 1 : 0) - brillo[k]) * s; camas[k].forEach((m) => { m.color.set(0xffffff).lerp(new THREE.Color(C.guarda), brillo[k]); m.emissiveIntensity = brillo[k] * .16; }); }
    const lejos = (cam.aspect < 1.1 ? 24 : 20) + abre * 4; cam.position.set(0, 6.5 + abre * 3, lejos); cam.lookAt(0, 2 + abre * 1.7, 0); R.render(E, cam);
  }
  medir(); await R.compileAsync(E, cam);
  const marcha = () => { const debe = visible && !document.hidden; if (debe && !id) { previo = performance.now(); id = requestAnimationFrame(bucle); } if (!debe && id) { cancelAnimationFrame(id); id = 0; } };
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; marcha(); }).observe(canvas); document.addEventListener('visibilitychange', marcha);

  let x0 = null; const limite = (v) => Math.max(-1.1, Math.min(1.1, v));
  canvas.addEventListener('pointerdown', (e) => { x0 = e.clientX; tocado = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (x0 === null) return; meta = limite(meta + (e.clientX - x0) * .008); x0 = e.clientX; });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { x0 = null; });
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (d) { tocado = true; meta = limite(meta + d); e.preventDefault(); } });

  return { abrir(si) { abierta = si ? 1 : 0; }, personas(n) { usa = n > 6 ? 3 : Math.ceil(n / 2); } };
}
