// El complejo en 3D: recreación ilustrativa hecha a partir de sus fotos.
import * as THREE from 'three';
import { azar, cabana, caja, ambiente, copa, claridad, crearCielo, cuerpo, follaje, fundir, malla, material, materiales, nevar, nieve, palo, parche, roca, uvCaja, ventana, viento, volumen } from './piezas3d.js';
import { S, liviano, ramas, ruido } from './superficies.js';
import { aguaArroyo, aguaCascada, aguaPileta } from './agua3d.js';

// Paradas del recorrido: dónde está la cámara y qué mira
const PARADAS = [
  { p: [33, 15, 45], m: [0, 5, -12] },   // vista general
  { p: [4, 5.5, 5], m: [-10, 2.6, -17] },// casona
  { p: [1, 5.2, 13], m: [16.5, 2, -4] },    // cabañas
  { p: [8.5, 5.2, 10.5], m: [-1, .2, -1] },// piletas
  { p: [-24.6, 3.6, 19], m: [-28.5, 1.6, -9] }, // arroyo y cerro
];
const arroyoX = (z) => -28 + 3.4 * Math.sin(z * .11) + z * .05;

function alturaSuelo(x, z) {
  const lomas = Math.sin(x * .31 + z * .17) * .5 + Math.sin(x * .13 - z * .29) * .7;
  const sube = THREE.MathUtils.smoothstep(-z, 27, 66), quebrada = 1 - Math.abs(ruido(x * .0105 + .2, z * .0062 + .4) - .5) * 2;
  const cerro = sube * (17 + 5 * Math.sin(x * .07 + 1) + 2 * Math.sin(x * .19) + quebrada * 4 + ruido(x * .03, z * .03) * 3);
  const costado = THREE.MathUtils.smoothstep(-x, 36, 66) * 9;
  const cauce = -1.5 * Math.exp(-(((x - arroyoX(z)) / 2.6) ** 2));
  const lejos = THREE.MathUtils.smoothstep(Math.hypot(x, z), 26, 60);
  return Math.max(cerro, costado) + cauce + lomas * (.12 + lejos * .9);
}

const SOL = new THREE.Vector3(40, 31, 25);

export async function crearComplejo(canvas) {
  const angosto = () => innerWidth < 820;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02;
  const E = new THREE.Scene(); E.fog = new THREE.Fog(0xcfe2f5, 60, 210);
  E.environment = ambiente(R, SOL);
  const cam = new THREE.PerspectiveCamera(42, 1, .3, 420);
  const M = materiales(), r = azar(42), T = new THREE.Object3D(), V3 = (x, y, z) => new THREE.Vector3(x, y, z), suavizar = THREE.MathUtils.smoothstep;

  // Cielo
  const cielo = crearCielo(); cielo.material.uniforms.sol.value.copy(SOL); E.add(cielo);
  const est = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) { const a = r() * 6.283, y = .08 + r() * .9, q = Math.sqrt(1 - y * y); est.set([Math.cos(a) * q * 280, y * 280, Math.sin(a) * q * 280], i * 3); }
  const estrellas = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(est, 3)),
    new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  E.add(estrellas);

  // Luz: un sol bajo que marca el relieve y poco relleno; el resto lo aporta el cielo
  const hemi = new THREE.HemisphereLight(0xcfe2ff, 0x6b6a44, .35); E.add(hemi);
  const sol = new THREE.DirectionalLight(0xffe9c6, 3.9); sol.position.copy(SOL); sol.castShadow = true;
  sol.shadow.mapSize.setScalar(liviano ? 2048 : 4096);
  Object.assign(sol.shadow.camera, { left: -48, right: 48, top: 40, bottom: -36, near: 5, far: 130 });
  sol.shadow.bias = -.0004; sol.shadow.normalBias = .04; E.add(sol);
  R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;       // casi todo está quieto: la sombra se calcula una vez
  const uNoche = { value: 0 };

  // Dónde va cada construcción
  const CABANAS = [[13, -13, -.35], [20.5, -5, -.85], [19.5, 5.5, -1.25], [12.5, 14.5, -2.3], [-13, 5, 1.2], [-9.5, 15.5, 2.3]];
  const CABALLOS = [[-26.2, -8, .6], [-24.8, -2.5, 2.2], [-37, -12, 1], [-34.4, -5, -.6], [-23.2, 3.4, 4.2]];
  const lajas = Array.from({ length: 90 }, (_, i) => {
    const k = i / 89, z = 34 - k * 48 + (r() - .5); let x = 7 + 9 * Math.sin(k * 3.3) - k * 9 + (r() - .5) * 1.5; const giro = r() * 6.28, t = .7 + r() * .55;
    if (Math.abs(x) < 9.4 && Math.abs(z) < 6.6) x = 9.8 + r(); return { x, z, giro, t };
  });

  // Todo lo que no se mueve se junta acá y se funde al final
  const fijo = new THREE.Group();
  const casona = new THREE.Group();
  const nave = cabana(M, { w: 7, d: 15, h: 2.9, alto: 2.3, galeria: false }); nave.rotation.y = Math.PI / 2; casona.add(nave);
  const ala = cabana(M, { w: 6.4, d: 8, h: 3.1, alto: 2.5, galeria: false, chimenea: false }); ala.position.set(4.2, 0, 3.4); casona.add(ala);
  casona.add(caja(3, 6.6, 3, M.ladrillo, -3.4, 3.3, -1.5, 0), caja(3.7, .1, 3.7, M.chapa, -3.4, 6.72, -1.5), caja(3.5, .2, 3.5, M.madera, -3.4, 6.58, -1.5));
  for (const x of [-4.9, -1.9]) casona.add(caja(.24, 6.6, .24, M.viga, x, 3.3, 0));
  const vc = ventana(M, 1.45, 1.1); vc.position.set(-6.1, 1.5, 3.53); casona.add(vc);
  casona.position.set(-11, 0, -17); casona.rotation.y = .22; fijo.add(casona);
  CABANAS.forEach(([x, z, g], i) => { const c = cabana(M, { w: 5.2 + (i % 2) * .6, alto: 2 + (i % 3) * .22 }); c.position.set(x, 0, z); c.rotation.y = g; fijo.add(c); });

  // Terreno. Un plano aparte guarda dónde hay sombra de apoyo, tierra pisada y canto rodado.
  const LADO = 96, nm = liviano ? 384 : 640, mapa = new Uint8Array(nm * nm * 4);
  const huellas = [[-11, -17, .22, 7.7, 3.7], [-6.1, -14.6, .22, 3.4, 4.2], [0, 0, 0, 8.5, 5.7], ...CABANAS.map(([x, z, g]) => [x, z, g, 2.9, 2.9])].map(([x, z, g, a, b]) => [x, z, Math.cos(g), Math.sin(g), a, b]);
  const tierra = new Float32Array(nm * nm);
  for (const l of lajas) { const q = 2.1 * nm / LADO, ci = (l.x / LADO + .5) * nm, cj = (l.z / LADO + .5) * nm; for (let j = Math.max(0, cj - q | 0); j < Math.min(nm, cj + q); j++) for (let i = Math.max(0, ci - q | 0); i < Math.min(nm, ci + q); i++) { const k = 1 - Math.hypot(i - ci, j - cj) / q; if (k > 0) tierra[j * nm + i] = Math.max(tierra[j * nm + i], k); } }
  for (let j = 0; j < nm; j++) for (let i = 0; i < nm; i++) {
    const x = ((i + .5) / nm - .5) * LADO, z = ((j + .5) / nm - .5) * LADO, g = ruido(x * .11, z * .11), g2 = ruido(x * .033 + .3, z * .033); let d = 9;
    for (const [cx, cz, co, se, a, b] of huellas) { const u = x - cx, w = z - cz, p = Math.abs(u * co - w * se) - a, q = Math.abs(u * se + w * co) - b; d = Math.min(d, Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0)); }
    const o = (j * nm + i) * 4, pisada = Math.max(suavizar(tierra[j * nm + i] + (g - .5) * .5, .3, .62) * .8, (1 - suavizar(d + (g - .5) * 1.1, .1, .9)) * .85, suavizar(g2, .66, .86) * .55);
    mapa[o] = (.42 + .58 * suavizar(d, -.1, 1.7)) * 255; mapa[o + 1] = pisada * 255;
    mapa[o + 2] = (1 - suavizar(Math.abs(x - arroyoX(z)) + (g - .5) * 2.4, 2.4, 4.2)) * 255; mapa[o + 3] = Math.exp(-Math.max(d, 0) * .34) * 255;
  }
  const planoSuelo = new THREE.DataTexture(mapa, nm, nm); planoSuelo.magFilter = planoSuelo.minFilter = THREE.LinearFilter; planoSuelo.needsUpdate = true;

  const gs = new THREE.PlaneGeometry(230, 190, liviano ? 150 : 200, liviano ? 124 : 165); gs.rotateX(-Math.PI / 2);
  const pos = gs.attributes.position, seco = new Float32Array(pos.count), uvs = gs.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = alturaSuelo(x, z); pos.setY(i, y); uvs.setXY(i, x * .42, z * .42);
    seco[i] = suavizar(Math.max(y, 0) + Math.hypot(x, z) * .05 + ruido(x * .05, z * .05) * 2 - 1, 2, 4.6);
  }
  gs.setAttribute('seco', new THREE.BufferAttribute(seco, 1)); gs.computeVertexNormals();
  const matSuelo = volumen(new THREE.MeshLambertMaterial(S.pasto()), false);
  parche(matSuelo, 'suelo', (s) => {
    Object.assign(s.uniforms, { uSeco: { value: S.seco().map }, uGrava: { value: S.grava().map }, uPlano: { value: planoSuelo }, uNoche });
    s.vertexShader = 'attribute float seco; varying float vSeco; varying vec3 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSeco=seco; vM=position;');
    s.fragmentShader = 'varying float vSeco; varying vec3 vM; uniform sampler2D uSeco,uGrava,uPlano; uniform float uNoche;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 p = vM.xz; vec2 pl = p / ${LADO.toFixed(1)} + .5; vec4 m = all(lessThan(abs(pl - .5), vec2(.495))) ? texture2D(uPlano, pl) : vec4(1., 0., 0., 0.);
      float grande = texture2D(uSeco, p * .017).g, medio = texture2D(uSeco, p * .061 + .3).g;
      vec3 verde = mix(texture2D(map, p * .42).rgb, texture2D(map, p.yx * .13).rgb, .42) * (.72 + grande * 2.1) * mix(vec3(1.), vec3(1.22, 1.05, .8), smoothstep(.12, .34, medio));
      vec2 ld = vec2(p.x, p.y - vM.y * 1.1); vec3 arido = mix(texture2D(uSeco, ld * .33).rgb, texture2D(uSeco, ld.yx * .083 + .2).rgb, .5) * (.75 + medio * 1.3);
      arido = mix(arido, arido * vec3(.66, .72, .52), smoothstep(.13, .3, grande)) * vec3(1., .93, .84);
      vec3 canto = mix(texture2D(uGrava, p * .55).rgb, texture2D(uGrava, p.yx * .19).rgb, .35);
      vec3 piso = mix(verde * vec3(1.1, .95, 1.1), arido, clamp(vSeco + m.g * (1. - vSeco), 0., 1.)); piso = mix(piso, canto, m.b);
      diffuseColor.rgb *= piso * m.r;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .55, .2) * m.a * m.a * uNoche * .8;');
  });
  const suelo = new THREE.Mesh(gs, nevar(matSuelo, .96)); suelo.receiveShadow = true; E.add(suelo);

  // Cordón del Plata: crestas quebradas, nieve donde la pendiente la deja quedarse
  const gm = new THREE.PlaneGeometry(560, 120, liviano ? 180 : 260, liviano ? 38 : 56); gm.rotateX(-Math.PI / 2);
  const pm = gm.attributes.position, cm = new Float32Array(pm.count * 3), c1 = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i < pm.count; i++) {
    const x = pm.getX(i), z = pm.getZ(i), k = suavizar(60 - z, 0, 92); let cresta = 0, amp = .55, f = 1;
    for (let o = 0; o < 4; o++) { cresta += (1 - Math.abs(ruido(x * .0022 * f + o * .37, z * .0026 * f + o * .21) - .5) * 2) * amp; amp *= .48; f *= 2.1; }
    pm.setY(i, k * (20 + 44 * cresta ** 1.5 + 6 * Math.sin(x * .021 + .6)));
  }
  gm.computeVertexNormals(); const nn = gm.attributes.normal;
  for (let i = 0; i < pm.count; i++) {
    const y = pm.getY(i), v = ruido(pm.getX(i) * .02, pm.getZ(i) * .02 + y * .01); c1.set(0x6d7078).lerp(c2.set(0x8a7f76), v);
    c1.lerp(c2.set(0xf3f6fb), suavizar(y + (v - .5) * 26 + (nn.getY(i) - .72) * 40, 36, 45)); cm.set([c1.r, c1.g, c1.b], i * 3);
  }
  gm.setAttribute('color', new THREE.BufferAttribute(cm, 3)); for (let i = 0; i < pm.count; i++) gm.attributes.uv.setXY(i, pm.getX(i) * .05, (pm.getY(i) - pm.getZ(i)) * .05);
  const cordon = new THREE.Mesh(gm, nevar(volumen(new THREE.MeshLambertMaterial({ normalMap: S.piedra().normalMap, vertexColors: true, fog: false }), false), .6));
  // La distancia aclara y enfría la montaña
  const bruma = { value: new THREE.Color(0xb9d0e8) };
  parche(cordon.material, 'lejos', (s) => { s.uniforms.uBruma = bruma; s.fragmentShader = 'uniform vec3 uBruma;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uBruma, .34);\n#include <opaque_fragment>'); });
  cordon.position.set(0, -4, -150); E.add(cordon);

  // Solárium y dos piletas unidas por la cascada
  fijo.add(caja(17, .5, 11.4, M.muro, 0, .1, 0, 0), caja(16.8, .1, 11.2, M.loza, 0, .4, 0));
  const pileta = aguaPileta(SOL, 1.5), chica = aguaPileta(SOL, .7), borde = M.loza.clone(); borde.color.set(0xffffff); borde.userData.tam = [3.1, 3.1];
  const canto = nevar(material(0xf4efe6, S.piedra(), { roughness: .7, relieve: .3 }, [2, 2]), .9);
  for (const [w, d, x, z, m] of [[8.2, 5, -1.6, 1.4, pileta], [4, 2.7, -.4, -3.3, chica]]) {
    for (const s of [-1, 1]) fijo.add(caja(w + .7, .1, .36, canto, x, .49, z + s * (d / 2 + .17), .04), caja(.36, .1, d, canto, x + s * (w / 2 + .17), .49, z, .04));
    const a = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); a.rotation.x = -Math.PI / 2; a.position.set(x, .475, z); E.add(a);
  }
  const rocas = [3, 17, 29].map((k) => roca(k, M.piedra, liviano ? 3 : 5, .8));
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.283, q = r(), m = malla(rocas[i % 3], M.piedra, -.5 + Math.cos(a) * q * 1.15, .5 + (1 - q) * 1.35, -1.6 + Math.sin(a) * q * .6);
    m.scale.setScalar(.65 + r() * .75); m.rotation.set(r() * 6, r() * 6, r() * 6); fijo.add(m);
  }
  const caida = aguaCascada(), gc = new THREE.PlaneGeometry(.8, 1, 6, 14), pc = gc.attributes.position;
  for (let i = 0; i < pc.count; i++) { const k = .5 - pc.getY(i); pc.setXYZ(i, pc.getX(i) * (.7 + k * .45), 1.72 - 1.24 * k ** 1.7, -1.02 + k * .72 - Math.abs(pc.getX(i)) * .12); }
  const cascada = new THREE.Mesh(gc, caida); cascada.position.x = -.5; cascada.renderOrder = 2; E.add(cascada);
  // Baranda de madera en cruz sobre el muro de piedra
  for (let i = 0; i < 8; i++) {
    const x = -7.3 + i * 2.08; fijo.add(caja(.13, 1.05, .13, M.madera, x, .95, 5.45));
    if (i < 7) for (const s of [-1, 1]) { const b = caja(2.12, .09, .06, M.madera, x + 1.04, .9, 5.45 + s * .035); b.rotation.z = s * .36; fijo.add(b); }
  }
  fijo.add(caja(14.8, .09, .2, M.madera, 0, 1.49, 5.45), caja(14.7, .08, .08, M.madera, 0, .52, 5.45));

  // Las 25 reposeras de tablas
  const silla = new THREE.Group(), listones = 5;
  for (let i = 0; i < listones; i++) {
    const t = caja(.6, .03, .105, M.blanco, 0, .36 - i * .028, .3 - i * .125, 0); silla.add(t);
    const l = caja(.105, .86 - Math.abs(i - 2) * .06, .025, M.blanco, (i - 2) * .12, .66 - Math.abs(i - 2) * .03, -.39, 0); l.rotation.set(-.38, 0, -(i - 2) * .035); silla.add(l);
  }
  for (const x of [-1, 1]) silla.add(caja(.13, .03, .78, M.blanco, x * .38, .56, -.02, 0), caja(.05, .56, .09, M.blanco, x * .34, .28, .3, 0), caja(.05, .5, .08, M.blanco, x * .34, .27, -.3, 0), caja(.035, .11, .74, M.blanco, x * .29, .29, .02, 0));
  silla.add(caja(.7, .06, .04, M.blanco, 0, .5, -.36, 0));
  const rep = new THREE.InstancedMesh(fundir(silla).children[0].geometry, M.blanco, 25); rep.castShadow = rep.receiveShadow = true;
  for (let i = 0; i < 25; i++) {
    const f = i < 9 ? [4.2 + (i % 3) * 1.25, -3.8 + Math.floor(i / 3) * 1.5, .3] : i < 17 ? [-7.4, -4.4 + (i - 9) * 1.18, 1.57] : [-6 + (i - 17) * .02 + ((i - 17) % 4) * 1.2, -4.6 + Math.floor((i - 17) / 4) * 1.35, 0];
    T.position.set(f[0], .45, f[1]); T.rotation.set(0, f[2] + (r() - .5) * .25, 0); T.scale.setScalar(1.04); T.updateMatrix(); rep.setMatrixAt(i, T.matrix);
  }
  E.add(rep);

  // Camino de lajas irregulares, casi a ras del pasto
  const matLaja = nevar(material(0xffffff, S.piedra(), { roughness: .92 }, [1.4, 1.4]), .9); matLaja.color.set(0xf0e2cc);
  for (let v = 0; v < 3; v++) {
    const rl = azar(200 + v * 31), n = 7, f = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i + (rl() - .5) * .55) / n * 6.283, q = .62 + rl() * .22; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } f.closePath();
    const g = new THREE.ExtrudeGeometry(f, { depth: .06, bevelEnabled: true, bevelSize: .035, bevelThickness: .03, bevelSegments: 2 }); g.clearGroups(); g.rotateX(-Math.PI / 2);
    const mias = lajas.filter((_, i) => i % 3 === v), m = new THREE.InstancedMesh(uvCaja(g.index ? g.toNonIndexed() : g, matLaja), matLaja, mias.length), tono = new THREE.Color();
    mias.forEach((l, i) => { T.position.set(l.x, alturaSuelo(l.x, l.z) + .02, l.z); T.rotation.set(0, l.giro, 0); T.scale.set(l.t, 1, l.t); T.updateMatrix(); m.setMatrixAt(i, T.matrix); m.setColorAt(i, tono.setScalar(.78 + rl() * .3)); });
    m.receiveShadow = m.castShadow = true; E.add(m);
  }

  // Arroyo
  const ga = new THREE.PlaneGeometry(1, 1, 4, 140), pa = ga.attributes.position;
  for (let i = 0; i < pa.count; i++) { const z = -28 + (pa.getY(i) + .5) * 86; pa.setXYZ(i, arroyoX(z) + pa.getX(i) * 4.4, -.68 + suavizar(-z, 22, 30) * 1.4, z); }
  const rio = aguaArroyo(SOL), mrio = new THREE.Mesh(ga, rio); mrio.renderOrder = 1; E.add(mrio);
  rocas.forEach((g, v) => {
    const n = liviano ? 90 : 170, m = new THREE.InstancedMesh(roca([3, 17, 29][v], M.piedra, liviano ? 2 : 3, .8), M.piedra, n), rp = azar(500 + v * 13), tono = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const z = -28 + rp() * 80, medio = rp() < .13, x = arroyoX(z) + (medio ? (rp() - .5) * 2 : (rp() < .5 ? -1 : 1) * (1.35 + rp() * 2)), t = medio ? .3 + rp() * .5 : .25 + rp() ** 2.2 * 1.5;
      T.position.set(x, alturaSuelo(x, z) + t * .12, z); T.rotation.set((rp() - .5) * .8, rp() * 6, (rp() - .5) * .8); T.scale.set(t * (1 + rp() * .5), t, t * (1 + rp() * .4)); T.updateMatrix(); m.setMatrixAt(i, T.matrix);
      m.setColorAt(i, tono.setRGB(.74 + rp() * .4, .7 + rp() * .36, .62 + rp() * .34));
    }
    m.castShadow = m.receiveShadow = true; E.add(m);
  });

  // Vegetación: álamos, pinos y jarilla
  const libre = (x, z) => Math.hypot(x, z) > 13 && Math.abs(x - arroyoX(z)) > 4 && !(x > -24 && x < 3 && z < -8 && z > -26) && !(x > 8 && x < 25 && z > -18 && z < 19) && !(x < -5 && x > -18 && z > 0 && z < 20);
  function plantar(partes, n, ponga, tinte) {
    const ms = partes.map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = true; o.receiveShadow = true; E.add(o); return o; }), c = new THREE.Color(); let i = 0, vueltas = 0;
    while (i < n && vueltas++ < n * 40) { if (!ponga(i)) continue; T.updateMatrix(); if (tinte) tinte(c); for (const m of ms) { m.setMatrixAt(i, T.matrix); if (tinte) m.setColorAt(i, c); } i++; }
    ms.forEach((m) => { m.count = i; m.computeBoundingSphere(); }); return ms;
  }
  const tronco = (a, alto) => { const p = palo(a, alto, M.corteza, 8); p.geometry.translate(0, alto / 2 - .3, 0); return p.geometry; };
  const gAlamo = copa(liviano ? 90 : 130, 71, (i, n, q) => {
    const k = (i + q()) / n, a = q() * 6.283, y = 1.1 + k * 7.1, ancho = 1.05 * Math.sin(Math.min(1, k * 1.15 + .12) * 2.9) ** .7 + .12, d = Math.sqrt(q()) * ancho, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const t = 1.35 + q() * .6; return { p: V3(x, y, z), n: V3(x / ancho * 1.2, .35 + k * .35, z / ancho * 1.2).normalize(), w: t * .85, h: t * 1.25, giro: q() * 6.283, caida: (q() - .5) * .8, vuelta: (q() - .5) * .8, centro: true, luz: .3 + .7 * (d / ancho) * (.5 + k * .5) * (.75 + q() * .35) };
  });
  const matAlamo = follaje(ramas.hojas(), 0xffffff, .4), tonoHoja = (c) => c.setRGB(.88 + r() * .24, .92 + r() * .14, .8 + r() * .2);
  plantar([[gAlamo, matAlamo], [tronco(.16, 6.5), M.corteza]], 30, (i) => {
    // Una hilera junto al arroyo y otra detrás de la casona; el frente queda despejado
    const b = i < 17, z = b ? -26 + i * 2.1 : -36 + r() * 8; let x = b ? arroyoX(z) + 5.6 + r() * 1.2 : -24 + r() * 46;
    if (b && CABALLOS.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 3.2)) x += 3.4;
    T.position.set(x, alturaSuelo(x, z), z); T.rotation.set((r() - .5) * .06, r() * 6, (r() - .5) * .06); T.scale.setScalar(.75 + r() * .5); T.scale.y *= .92 + r() * .24; return true;
  }, tonoHoja);
  const gPino = copa(liviano ? 100 : 128, 83, (i, n, q) => {
    const k = i / n, a = i * 2.39996 + q() * .5, y = .7 + k * 5.7, l = (1 - k) ** .85 * 2.15 + .42, caida = 1.62 + (1 - k) * .22 - k * .75 + (q() - .5) * .5, n1 = V3(Math.sin(a) * .75, .75, Math.cos(a) * .75).normalize();
    return { p: V3(0, y, 0), n: n1, w: l * 1.02, h: l * 1.05, giro: a, caida, vuelta: (q() - .5) * .5, luz: .5 + .5 * k + (q() - .5) * .18 };
  });
  const matPino = follaje(ramas.aguja(), 0xf2f5ec, .8);
  plantar([[gPino, matPino], [tronco(.15, 6), M.corteza]], 46, () => {
    const x = -24 + r() * 62, z = -31 + r() * 52; if (!libre(x, z) || (x > 0 && z > 12)) return false;
    T.position.set(x, alturaSuelo(x, z), z); T.rotation.set(0, r() * 6, 0); T.scale.setScalar(.65 + r() * .8); return true;
  }, tonoHoja);
  const gMata = copa(liviano ? 7 : 9, 91, (i, n, q) => { const a = q() * 6.283, d = q() * .4, h = .55 + q() * .55; return { p: V3(Math.cos(a) * d, -.12, Math.sin(a) * d), n: V3(Math.cos(a) * .5, .85, Math.sin(a) * .5).normalize(), w: h * 1.25, h, giro: q() * 6.283, caida: (q() - .5) * .9, luz: .62 + q() * .4 }; });
  const matMata = follaje(ramas.hojas(), 0xbdac8c, .6);
  plantar([[gMata, matMata]], liviano ? 1100 : 2000, () => {
    const x = -90 + r() * 180, z = -78 + r() * 50, y = alturaSuelo(x, z); if (y < 1.4 || ruido(x * .04, z * .04) < .3 + r() * .25) return false;
    T.position.set(x, y, z); T.rotation.set(0, r() * 6, 0); const t = .6 + r() * 1.2; T.scale.set(t * 1.2, t * (.7 + r() * .4), t * 1.2); return true;
  }, (c) => { const k = r(); c.setRGB(.5 + k * .42, .5 + k * .2, .42 + k * .2); })[0].castShadow = false;

  // Matas de pasto sólo donde la cámara pasa cerca
  if (!liviano) {
    const rh = azar(909), p = [], n = [], col = [], hebra = 9;
    for (let i = 0; i < hebra; i++) { const a = rh() * 6.283, d = rh() * .13, x = Math.cos(a) * d, z = Math.sin(a) * d, g = rh() * 6.283, h = .09 + rh() * .13, w = .011, ix = Math.cos(g) * w, iz = Math.sin(g) * w, tx = x + Math.cos(a) * h * .5, tz = z + Math.sin(a) * h * .5; p.push(x - ix, 0, z - iz, x + ix, 0, z + iz, tx, h, tz); for (let k = 0; k < 3; k++) { n.push(0, 1, 0); const l = k === 2 ? 1.15 : .4; col.push(.17 * l, .22 * l, .06 * l); } }
    const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', p], ['normal', n], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
    const m = nevar(volumen(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), .8);
    const centros = [[10, 9, 10], [-24, 12, 7], [-7, -10, 7], [9, 25, 10], [22, 30, 12]];
    const [cesped] = plantar([[g, m]], 10000, (i) => {
      const [cx, cz, q] = centros[i % centros.length], a = r() * 6.283, d = Math.sqrt(r()) * q, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      const o = (Math.floor((z / LADO + .5) * nm) * nm + Math.floor((x / LADO + .5) * nm)) * 4; if (mapa[o + 1] > 90 || mapa[o + 2] > 60 || mapa[o] < 200) return false;
      T.position.set(x, alturaSuelo(x, z) - .01, z); T.rotation.set(0, r() * 6, 0); T.scale.setScalar(.7 + r() * .8); return true;
    }, (c) => { const k = r(); c.setRGB(.85 + k * .5, .85 + k * .25, .8 + k * .2); }); cesped.castShadow = false;
  }

  // Caballos junto al arroyo
  const pelo = [0x6b3517, 0x7d4120, 0x4a2612, 0xa87a4c].map((c) => { const m = material(c, { normalMap: S.tela().normalMap }, { roughness: .62, relieve: .25 }); return m; }), crin = material(0x1c1410, null, { roughness: .8 });
  const lomo = cuerpo([[1.3, -.86, .03, .04], [1.29, -.8, .19, .22], [1.27, -.58, .3, .33], [1.22, -.2, .29, .32], [1.2, .15, .3, .34], [1.24, .5, .27, .35], [1.3, .74, .17, .24], [1.33, .84, .03, .05]]);
  const cabeza = cuerpo([[-.22, -.16, .14, .24], [.1, 0, .13, .24], [.42, .14, .1, .18], [.68, .27, .085, .14], [.83, .4, .1, .135], [.8, .58, .088, .115], [.7, .76, .062, .08], [.62, .88, .058, .066], [.59, .93, .02, .025]]);
  const mano = cuerpo([[1.2, 0, .1, .15], [.95, .01, .09, .12], [.68, .01, .055, .065], [.58, .015, .056, .062], [.4, 0, .036, .042], [.17, 0, .042, .045], [.08, .02, .05, .055], [0, .035, .06, .07]], 9);
  const pata = cuerpo([[1.28, .06, .13, .24], [1, .02, .11, .18], [.72, -.06, .06, .085], [.58, -.12, .05, .065], [.36, -.09, .038, .045], [.16, -.06, .043, .046], [.08, -.03, .05, .055], [0, -.01, .06, .07]], 9);
  const cola = cuerpo([[1.36, -.82, .04, .04], [1.25, -.94, .06, .055], [.95, -1, .075, .06], [.6, -.98, .06, .05], [.42, -.96, .015, .015]], 8);
  const crines = cuerpo([[-.02, -.24, .03, .07], [.3, -.09, .035, .1], [.6, .08, .035, .1], [.84, .26, .03, .06], [.9, .36, .02, .03]], 7);
  const cabezas = [];
  CABALLOS.forEach(([x, z, g], i) => {
    const h = new THREE.Group(), q = new THREE.Group(), m = pelo[i % 4]; q.add(malla(lomo, m), malla(cola, crin));
    for (const s of [-1, 1]) q.add(malla(mano, m, s * .15, 0, .58), malla(pata, m, s * .16, 0, -.56), caja(.11, .08, .14, crin, s * .15, .04, .615, .02), caja(.11, .08, .14, crin, s * .16, .04, -.57, .02));
    h.add(fundir(q)); const c = new THREE.Group(); c.add(malla(cabeza, m), malla(crines, crin));
    for (const s of [-1, 1]) { const o = malla(new THREE.ConeGeometry(.04, .15, 6), m, s * .065, .97, .36); o.rotation.z = -s * .2; c.add(o); }
    c.position.set(0, 1.36, .66); c.userData.come = i % 5 !== 1 && i !== 3; c.rotation.x = c.userData.come ? 1.95 : .35; h.add(c); cabezas.push(c);
    h.position.set(x, alturaSuelo(x, z), z); h.rotation.y = g; h.scale.setScalar(1.02); E.add(h);
  });
  const obra = fundir(fijo); E.add(obra);
  // Primero lo que tapa, después el suelo y al final el cielo: así no se pinta dos veces lo que no se ve
  obra.children.forEach((m) => { m.renderOrder = -3; }); suelo.renderOrder = -1; cordon.renderOrder = -.5; cielo.renderOrder = 0;

  // Nieve que cae y humo de las chimeneas
  const nf = angosto() ? 700 : 1500, pf = new Float32Array(nf * 3); for (let i = 0; i < nf; i++) pf.set([(r() - .5) * 90, r() * 40, (r() - .5) * 90], i * 3);
  const copos = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pf, 3)), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, uNieve: nieve },
    vertexShader: 'uniform float t; void main(){ vec3 p=position; p.y=mod(p.y-t*2.6,40.); p.x+=sin(t*.6+position.z)*1.4; vec4 v=modelViewMatrix*vec4(p,1.); gl_PointSize=min(95./-v.z,9.); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform float uNieve; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,1.,1.,smoothstep(.5,.15,d)*uNieve*.9); }',
  })); copos.frustumCulled = false; E.add(copos);
  const lz = document.createElement('canvas'); lz.width = lz.height = 64; const gz = lz.getContext('2d'), dz = gz.createRadialGradient(32, 32, 0, 32, 32, 32); dz.addColorStop(0, 'rgba(255,255,255,.8)'); dz.addColorStop(1, 'rgba(255,255,255,0)'); gz.fillStyle = dz; gz.fillRect(0, 0, 64, 64);
  const humo = [], bocanada = new THREE.CanvasTexture(lz);
  for (const [x, z] of [[-15.5, -16], [13.9, -13], [20.6, 4]]) for (let i = 0; i < 6; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: bocanada, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.userData = { x, z, f: i / 6 }; E.add(m); humo.push(m);
  }

  // Estado
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let metaNieve = 0, metaNoche = 0, noche = 0, avance = 0, suave = 0, visible = true, raton = [0, 0], vuelo = quieto ? 1 : 0, vuela = false, escala = 1, W = 0, H = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), K = (h) => new THREE.Color(h);
  const paleta = { dia: [K(0x2f73bd), K(0xcfe3f5)], noche: [K(0x050f24), K(0x1a3358)], nevado: [K(0x7f9fc0), K(0xdfe8f1)] };
  const cur = (s, d) => s * s * (3 - 2 * s) * (1 - d) + s * d;

  function medir() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h;
    R.setPixelRatio(Math.min(devicePixelRatio, angosto() ? 1.5 : 1.75) * escala); R.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = w / h < .8 ? 58 : 42;
    // Corre la imagen para que el texto no tape lo que se está mostrando
    angosto() ? cam.setViewOffset(w, h, 0, h * .17, w, h) : cam.setViewOffset(w, h, -w * .15, 0, w, h);
    cam.updateProjectionMatrix();
  }

  function cuadro(t, dt) {
    const s = quieto ? 1 : 1 - Math.exp(-dt * 3);
    nieve.value += (metaNieve - nieve.value) * s; noche += (metaNoche - noche) * s; suave += (avance - suave) * (quieto ? 1 : 1 - Math.exp(-dt * 5));
    if (vuela) vuelo = Math.min(1, vuelo + dt / 2.6);
    const n = nieve.value, cU = cielo.material.uniforms;
    cU.arriba.value.copy(paleta.dia[0]).lerp(paleta.nevado[0], n * .7).lerp(paleta.noche[0], noche);
    cU.abajo.value.copy(paleta.dia[1]).lerp(paleta.nevado[1], n * .7).lerp(paleta.noche[1], noche);
    E.fog.color.copy(cU.abajo.value); E.fog.near = 60 - n * 22; E.fog.far = 230 - n * 60;
    cU.luz.value = 1 - noche * .97; bruma.value.copy(cU.abajo.value).multiplyScalar(1 - noche * .3);
    sol.intensity = 3.9 * (1 - noche * .87) * (1 - n * .3); sol.color.set(0xffe9c6).lerp(c2.set(0x86a9e8), noche);
    hemi.intensity = .35 - noche * .1; E.environmentIntensity = 1 * (1 - noche * .8) * (1 - n * .12); viento.value = quieto ? 0 : t; estrellas.material.opacity = noche * .95;
    M.vidrio.emissiveIntensity = noche * 1.5 + n * .12; uNoche.value = noche; M.ladrillo.emissiveIntensity = noche * .16; claridad.value.copy(cU.abajo.value).multiplyScalar((1 - noche * .75) * .42);
    matAlamo.color.set(0xd2c8ae).lerp(c2.set(0xd9b08c), n * .8);
    for (const m of [pileta, chica, rio, caida]) { m.uniforms.t.value = quieto ? 0 : t; m.uniforms.luz.value = 1 - noche * .78; m.uniforms.arriba.value.copy(cU.arriba.value); m.uniforms.abajo.value.copy(cU.abajo.value); }
    cascada.visible = n < .6; if (rep.visible !== n < .75) { rep.visible = n < .75; R.shadowMap.needsUpdate = true; } copos.visible = n > .02; copos.material.uniforms.t.value = t;
    humo.forEach((m) => { const f = (m.userData.f + t * .13) % 1; m.position.set(m.userData.x + f * 1.6 + Math.sin(t + f * 5) * .2, 6 + f * 5, m.userData.z); m.scale.setScalar(.7 + f * 2.6); m.material.opacity = Math.sin(f * Math.PI) * .42 * n; });
    if (!quieto) cabezas.forEach((c, i) => { c.rotation.x = c.userData.come ? 1.95 + Math.sin(t * .5 + i * 2) * .09 : .35 + Math.sin(t * .4 + i * 2) * .12; });

    const i = Math.min(PARADAS.length - 2, Math.floor(suave)), k = cur(THREE.MathUtils.clamp(suave - i, 0, 1), 0);
    P.fromArray(PARADAS[i].p).lerp(A.fromArray(PARADAS[i + 1].p), k); Q.fromArray(PARADAS[i].m).lerp(B.fromArray(PARADAS[i + 1].m), k);
    P.y += Math.sin(k * Math.PI) * 3.4;                    // sube un poco entre parada y parada
    const e = 1 - (1 - vuelo) ** 3;                        // vuelo de entrada, desde lejos
    P.x += (1 - e) * 24; P.y += (1 - e) * 26; P.z += (1 - e) * 34;
    if (!quieto) { P.x += raton[0] * 1.5 + Math.sin(t * .22) * .7; P.y -= raton[1] * .8; }
    P.y = Math.max(P.y, alturaSuelo(P.x, P.z) + 1.4);
    cam.position.copy(P); cam.lookAt(Q); R.render(E, cam);
  }

  let previo = 0, tiempo = 0, id = 0, cuenta = 0, lento = 0;
  // Si el equipo no llega, baja la definición en vez de trabarse
  function ritmo(ms) {
    if (ms > 250) return; cuenta++; lento += ms; if (cuenta < 45) return;
    if (lento / cuenta > 27 && escala > .55) { escala *= .8; W = 0; } cuenta = lento = 0;
  }
  function bucle(ms) { id = requestAnimationFrame(bucle); const paso = ms - previo, dt = Math.min(.05, paso / 1000); previo = ms; tiempo += dt; ritmo(paso); medir(); cuadro(tiempo, dt); }
  const marcha = () => { const debe = lista && visible && !document.hidden && canvas.clientWidth > 0; if (debe && !id) { previo = performance.now(); id = requestAnimationFrame(bucle); } if (!debe && id) { cancelAnimationFrame(id); id = 0; } };
  let lista = false; new IntersectionObserver((e) => { visible = e[0].isIntersecting; marcha(); }).observe(canvas);
  document.addEventListener('visibilitychange', marcha);
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { raton = [raton[0] + ((e.clientX / innerWidth - .5) * 2 - raton[0]) * .08, raton[1] + ((e.clientY / innerHeight - .5) * 2 - raton[1]) * .08]; }, { passive: true });
  // Prepara todos los materiales en paralelo, sin congelar la pantalla de carga
  medir(); await R.compileAsync(E, cam); cuadro(0, .016); lista = true; marcha();

  return {
    avanzar(v) { avance = v; }, entrar() { vuela = true; },
    epoca(inv) { metaNieve = inv ? 1 : 0; }, noche(si) { metaNoche = si ? 1 : 0; },
  };
}
