// El complejo en 3D: recreación ilustrativa hecha a partir de sus fotos.
import * as THREE from 'three';
import { azar, cabana, caja, materiales, nevar, nieve } from './piezas3d.js';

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
  const ruido = Math.sin(x * .31 + z * .17) * .5 + Math.sin(x * .13 - z * .29) * .7;
  const cerro = THREE.MathUtils.smoothstep(-z, 27, 66) * (21 + 5 * Math.sin(x * .07 + 1) + 3 * Math.sin(x * .19));
  const costado = THREE.MathUtils.smoothstep(-x, 36, 66) * 9;
  const cauce = -1.5 * Math.exp(-(((x - arroyoX(z)) / 2.6) ** 2));
  const lejos = THREE.MathUtils.smoothstep(Math.hypot(x, z), 26, 60);
  return Math.max(cerro, costado) + cauce + ruido * (.12 + lejos * .9);
}

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
function agua(color, claro, corre) {
  return new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: new THREE.Color(color) }, b: { value: new THREE.Color(claro) }, luz: { value: 1 }, corre: { value: corre }, uNieve: nieve },
    vertexShader: VERT,
    fragmentShader: `varying vec2 vUv; uniform float t,luz,corre,uNieve; uniform vec3 a,b;
      void main(){
        vec2 p=vUv*vec2(7.,corre>0.?46.:7.); p.y-=t*corre*3.;
        float n=0.; vec2 q=p;
        for(int i=0;i<4;i++){ q+=vec2(sin(q.y*1.3+t*.7),cos(q.x*1.2-t*.6))*.6; n+=abs(sin(q.x+q.y)); }
        n=pow(clamp(1.-n/4.,0.,1.),2.2);
        vec3 c=mix(a,b,n*1.5);
        c=mix(c,vec3(.66,.78,.86),uNieve*(corre>0.?.25:.7));
        gl_FragColor=vec4(c*luz,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function crearComplejo(canvas) {
  const angosto = () => innerWidth < 820;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const E = new THREE.Scene(); E.fog = new THREE.Fog(0xcfe2f5, 60, 210);
  const cam = new THREE.PerspectiveCamera(42, 1, .3, 420);
  const M = materiales(), r = azar(42), T = new THREE.Object3D();

  // Cielo
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { arriba: { value: new THREE.Color() }, abajo: { value: new THREE.Color() } },
    vertexShader: 'varying float h; void main(){ h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float h; uniform vec3 arriba,abajo; void main(){ gl_FragColor=vec4(mix(abajo,arriba,smoothstep(0.,.42,h)),1.);\n#include <colorspace_fragment>\n}',
  }));
  E.add(cielo);
  const est = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) { const a = r() * 6.283, y = .08 + r() * .9, q = Math.sqrt(1 - y * y); est.set([Math.cos(a) * q * 280, y * 280, Math.sin(a) * q * 280], i * 3); }
  const estrellas = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(est, 3)),
    new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  E.add(estrellas);

  // Luz
  const hemi = new THREE.HemisphereLight(0xdcecff, 0x7a8a55, 1.6); E.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff0d2, 3.1); sol.position.set(34, 46, 26); sol.castShadow = true;
  sol.shadow.mapSize.setScalar(angosto() ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 5, far: 130 });
  sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; E.add(sol);
  const faroles = [[-10, 3, -9], [0, 2.5, 5], [15, 3, 4]].map(([x, y, z]) => { const l = new THREE.PointLight(0xffb65c, 0, 26, 1.6); l.position.set(x, y, z); E.add(l); return l; });

  // Suelo, con pasto, cerro con jarilla y cauce de piedra
  const gs = new THREE.PlaneGeometry(230, 190, 150, 124); gs.rotateX(-Math.PI / 2);
  const pos = gs.attributes.position, col = new Float32Array(pos.count * 3), c1 = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = alturaSuelo(x, z); pos.setY(i, y);
    const v = r();
    c1.set(0x76a545).lerp(c2.set(0x8db858), v);
    c1.lerp(c2.set(v > .5 ? 0x5f7540 : 0x7d7d4a), THREE.MathUtils.smoothstep(Math.max(y, 0) + Math.hypot(x, z) * .05, 2.2, 6));
    c1.lerp(c2.set(0xa09a8e), Math.exp(-(((x - arroyoX(z)) / 3) ** 2)) * .95);
    col.set([c1.r, c1.g, c1.b], i * 3);
  }
  gs.setAttribute('color', new THREE.BufferAttribute(col, 3)); gs.computeVertexNormals();
  const suelo = new THREE.Mesh(gs, nevar(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), .86));
  suelo.receiveShadow = true; E.add(suelo);

  // Cordón del Plata, al fondo
  const gm = new THREE.PlaneGeometry(520, 90, 96, 18), pm = gm.attributes.position, cm = new Float32Array(pm.count * 3);
  for (let i = 0; i < pm.count; i++) {
    const x = pm.getX(i), k = (pm.getY(i) + 45) / 90;
    const perfil = 44 + 13 * Math.sin(x * .024 + .6) + 9 * Math.sin(x * .061) + 6 * Math.sin(x * .13 + 2) + r() * 5;
    const y = k * perfil; pm.setXYZ(i, x, y, -k * 46 + (r() - .5) * 9);
    c1.set(0x6e7f96).lerp(c2.set(0xffffff), THREE.MathUtils.smoothstep(y + r() * 7, 31, 42));
    cm.set([c1.r, c1.g, c1.b], i * 3);
  }
  gm.setAttribute('color', new THREE.BufferAttribute(cm, 3)); gm.computeVertexNormals();
  const cordon = new THREE.Mesh(gm, nevar(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, fog: false }), .5));
  cordon.position.set(0, 0, -112); E.add(cordon);

  // La casona, al fondo a la izquierda
  const casona = new THREE.Group();
  const cuerpo = cabana(M, { w: 7, d: 15, h: 2.9, alto: 2.3, galeria: false }); cuerpo.rotation.y = Math.PI / 2; casona.add(cuerpo);
  const ala = cabana(M, { w: 6.4, d: 8, h: 3.1, alto: 2.5, galeria: false, chimenea: false }); ala.position.set(4.2, 0, 3.4); casona.add(ala);
  casona.add(caja(3, 6.6, 3, M.ladrillo, -3.4, 3.3, -1.5), caja(3.7, .16, 3.7, M.chapa, -3.4, 6.7, -1.5));
  for (const x of [-4.9, -1.9]) casona.add(caja(.24, 6.6, .24, M.viga, x, 3.3, 0));
  for (const x of [-6.1]) casona.add(caja(1.7, 1.35, .16, M.madera, x, 1.5, 3.52), caja(1.45, 1.1, .2, M.vidrio, x, 1.5, 3.53));
  casona.position.set(-11, 0, -17); casona.rotation.y = .22; E.add(casona);

  // Las cabañas, alrededor de las piletas
  [[13, -13, -.35], [20.5, -5, -.85], [19.5, 5.5, -1.25], [12.5, 14.5, -2.3], [-13, 5, 1.2], [-9.5, 15.5, 2.3]].forEach(([x, z, g], i) => {
    const c = cabana(M, { w: 5.2 + (i % 2) * .6, alto: 2 + (i % 3) * .22 }); c.position.set(x, 0, z); c.rotation.y = g; E.add(c);
  });

  // Solárium y dos piletas unidas por la cascada
  const loza = new THREE.MeshLambertMaterial({ color: 0xe9dfd0 }); nevar(loza, .8);
  E.add(caja(17, .5, 11.4, M.piedra, 0, .12, 0), caja(16.6, .12, 11, loza, 0, .4, 0));
  const pileta = agua(0x0f86b4, 0x8ff0f5, 0), chica = agua(0x159bc0, 0xa4f5f5, 0);
  for (const [w, d, x, z, m] of [[8.2, 5, -1.6, 1.4, pileta], [4, 2.7, -.4, -3.3, chica]]) {
    E.add(caja(w + .5, .1, d + .5, new THREE.MeshLambertMaterial({ color: 0x2d6f93 }), x, .43, z));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); s.rotation.x = -Math.PI / 2; s.position.set(x, .5, z); E.add(s);
  }
  const roca = new THREE.DodecahedronGeometry(.5, 0);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(roca, M.piedra), a = r() * 6.283, q = r(), y = (1 - q) * 1.35;
    m.position.set(-.5 + Math.cos(a) * q * 1.15, .55 + y, -1.6 + Math.sin(a) * q * .6);
    m.scale.setScalar(.6 + r() * .75); m.rotation.set(r() * 6, r() * 6, r() * 6); m.castShadow = true; E.add(m);
  }
  const caida = agua(0x9edcf0, 0xffffff, .35);
  const cascada = new THREE.Mesh(new THREE.PlaneGeometry(.85, 1.6), caida); cascada.position.set(-.5, 1.15, -.78); cascada.rotation.x = -.32; E.add(cascada);
  // Baranda de madera en cruz sobre el muro de piedra
  for (let i = 0; i < 8; i++) {
    const x = -7.3 + i * 2.08;
    E.add(caja(.12, 1, .12, M.madera, x, .95, 5.5));
    if (i < 7) for (const s of [-1, 1]) { const b = caja(2.15, .08, .08, M.madera, x + 1.04, .92, 5.5); b.rotation.z = s * .36; E.add(b); }
  }
  E.add(caja(14.7, .1, .14, M.madera, 0, 1.42, 5.5));

  // Las 25 reposeras
  const rep = new THREE.Group();
  for (let i = 0; i < 25; i++) {
    const s = new THREE.Group();
    s.add(caja(.62, .09, .7, M.blanco, 0, .36, 0)); const res = caja(.62, .85, .08, M.blanco, 0, .72, -.38); res.rotation.x = -.35; s.add(res);
    for (const x of [-.3, .3]) s.add(caja(.07, .5, .6, M.blanco, x, .25, .02));
    const fila = i < 9 ? [4.2 + (i % 3) * 1.25, -3.8 + Math.floor(i / 3) * 1.5, .3] : i < 17 ? [-7.4, -4.4 + (i - 9) * 1.18, 1.57] : [-6 + (i - 17) * .02 + ((i - 17) % 4) * 1.2, -4.6 + Math.floor((i - 17) / 4) * 1.35, 0];
    s.position.set(fila[0], .46, fila[1]); s.rotation.y = fila[2] + (r() - .5) * .25; rep.add(s);
  }
  E.add(rep);

  // Camino de lajas
  const laja = new THREE.InstancedMesh(new THREE.CylinderGeometry(.75, .8, .12, 6), nevar(new THREE.MeshLambertMaterial({ color: 0xcabfae, flatShading: true }), .75), 90);
  for (let i = 0; i < 90; i++) {
    const k = i / 89, x = 7 + 9 * Math.sin(k * 3.3) - k * 9, z = 34 - k * 48;
    T.position.set(x + (r() - .5) * 1.5, .1, z + (r() - .5)); T.rotation.set(0, r() * 3, 0); T.scale.setScalar(.7 + r() * .55);
    if (Math.abs(T.position.x) < 9.4 && Math.abs(T.position.z) < 6.6) T.position.x = 9.8 + r();
    T.updateMatrix(); laja.setMatrixAt(i, T.matrix);
  }
  laja.receiveShadow = true; E.add(laja);

  // Arroyo
  const ga = new THREE.PlaneGeometry(1, 1, 1, 70), pa = ga.attributes.position;
  for (let i = 0; i < pa.count; i++) { const z = -28 + (pa.getY(i) + .5) * 86; pa.setXYZ(i, arroyoX(z) + pa.getX(i) * 3.3, -.62 + THREE.MathUtils.smoothstep(-z, 22, 30) * 1.4, z); }
  const rio = agua(0x2d7d96, 0xe6fbff, .5), mrio = new THREE.Mesh(ga, rio); rio.side = THREE.DoubleSide; E.add(mrio);
  const piedras = new THREE.InstancedMesh(roca, M.piedra, 230);
  for (let i = 0; i < 230; i++) {
    const z = -28 + r() * 80, lado = r() < .5 ? -1 : 1, x = arroyoX(z) + lado * (1 + r() * 2.6);
    T.position.set(x, alturaSuelo(x, z) + .1, z); T.rotation.set(r() * 6, r() * 6, 0); T.scale.set(.4 + r() * 1.3, .3 + r() * .8, .4 + r()); T.updateMatrix(); piedras.setMatrixAt(i, T.matrix);
  }
  piedras.castShadow = piedras.receiveShadow = true; E.add(piedras);

  // Vegetación: álamos, pinos y arbustos del cerro
  const libre = (x, z) => Math.hypot(x, z) > 13 && Math.abs(x - arroyoX(z)) > 4 && !(x > -24 && x < 3 && z < -8 && z > -26) && !(x > 8 && x < 25 && z > -18 && z < 19) && !(x < -5 && x > -18 && z > 0 && z < 20);
  function plantar(geo, mat, n, ponga) {
    const m = new THREE.InstancedMesh(geo, mat, n); let i = 0, vueltas = 0;
    while (i < n && vueltas++ < n * 40) { if (!ponga(i)) continue; T.updateMatrix(); m.setMatrixAt(i++, T.matrix); }
    m.count = i; m.castShadow = true; E.add(m); return m;
  }
  const alamo = new THREE.IcosahedronGeometry(1, 1); alamo.scale(1, 3.6, 1); alamo.translate(0, 4.2, 0);
  const matAlamo = nevar(new THREE.MeshLambertMaterial({ color: 0x6fa33a, flatShading: true }), .6);
  const alamos = plantar(alamo, matAlamo, 58, (i) => {
    const borde = i < 30; const z = borde ? -24 + i * 2.1 : 24 + r() * 14, x = borde ? arroyoX(z) + 5.4 + r() * 1.2 : -20 + r() * 62;
    if (!borde && (!libre(x, z) || (x > 14 && x < 46))) return false;
    T.position.set(x, alturaSuelo(x, z), z); T.rotation.set(0, r() * 6, 0); T.scale.setScalar(.75 + r() * .55); return borde ? !(x > -18 && z > 0 && z < 20) : true;
  });
  const pino = new THREE.ConeGeometry(1.5, 6, 7); pino.translate(0, 3.4, 0);
  plantar(pino, nevar(new THREE.MeshLambertMaterial({ color: 0x2f6242, flatShading: true }), .5), 46, () => {
    const x = -24 + r() * 62, z = -31 + r() * 52; if (!libre(x, z) || (x > 0 && z > 12)) return false;
    T.position.set(x, alturaSuelo(x, z), z); T.scale.setScalar(.55 + r() * .75); return true;
  });
  const mata = new THREE.IcosahedronGeometry(.7, 0);
  plantar(mata, nevar(new THREE.MeshLambertMaterial({ color: 0x55703a, flatShading: true }), .6), angosto() ? 500 : 900, () => {
    const x = -90 + r() * 180, z = -78 + r() * 50; if (alturaSuelo(x, z) < 1.4) return false;
    T.position.set(x, alturaSuelo(x, z) + .15, z); T.scale.set(.7 + r() * 1.3, .5 + r() * .8, .7 + r() * 1.3); return true;
  }).castShadow = false;

  // Caballos junto al arroyo
  const pelo = [0x7a3f1f, 0x8c4a26, 0x5b2f18, 0xb98a5a].map((c) => new THREE.MeshLambertMaterial({ color: c }));
  const cabezas = [];
  [[-23, -8, .6], [-24.6, -3, 2.2], [-32.5, -11, 1], [-33.5, -5, -.6], [-22.6, 2, 3.8]].forEach(([x, z, g], i) => {
    const h = new THREE.Group(), m = pelo[i % 4];
    h.add(caja(.6, .75, 1.6, m, 0, 1.3, 0));
    for (const a of [-.2, .2]) for (const b of [-.62, .62]) h.add(caja(.15, 1, .15, m, a, .5, b));
    h.add(caja(.1, .8, .12, M.hierro, 0, 1.2, -.86));
    const c = new THREE.Group(); const cu = caja(.3, 1, .36, m, 0, .38, .2); cu.rotation.x = .6; c.add(cu, caja(.28, .32, .7, m, 0, .8, .68)); c.position.set(0, 1.45, .68); h.add(c); cabezas.push(c);
    h.position.set(x, alturaSuelo(x, z), z); h.rotation.y = g; E.add(h);
  });

  // Nieve que cae y humo de las chimeneas
  const nf = angosto() ? 700 : 1500, pf = new Float32Array(nf * 3); for (let i = 0; i < nf; i++) pf.set([(r() - .5) * 90, r() * 40, (r() - .5) * 90], i * 3);
  const copos = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pf, 3)), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, uNieve: nieve },
    vertexShader: 'uniform float t; void main(){ vec3 p=position; p.y=mod(p.y-t*2.6,40.); p.x+=sin(t*.6+position.z)*1.4; vec4 v=modelViewMatrix*vec4(p,1.); gl_PointSize=min(95./-v.z,9.); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform float uNieve; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,1.,1.,smoothstep(.5,.15,d)*uNieve*.9); }',
  })); copos.frustumCulled = false; E.add(copos);
  const humo = [];
  for (const [x, z] of [[-15.5, -16], [13.9, -13], [20.6, 4]]) for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(mata, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.userData = { x, z, f: i / 6 }; E.add(m); humo.push(m);
  }

  // Estado
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let metaNieve = 0, metaNoche = 0, noche = 0, avance = 0, suave = 0, visible = true, raton = [0, 0], vuelo = quieto ? 1 : 0, vuela = false, W = 0, H = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), K = (h) => new THREE.Color(h);
  const paleta = { dia: [K(0x3f86cf), K(0xd8e9f8)], noche: [K(0x050f24), K(0x1d3a63)], nevado: [K(0x7f9fc0), K(0xe6edf4)] };
  const cur = (s, d) => s * s * (3 - 2 * s) * (1 - d) + s * d;

  function medir() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h;
    R.setPixelRatio(Math.min(devicePixelRatio, angosto() ? 1.5 : 1.75)); R.setSize(w, h, false);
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
    sol.intensity = 3.1 * (1 - noche * .86) * (1 - n * .25); sol.color.set(0xfff0d2).lerp(c2.set(0x86a9e8), noche);
    hemi.intensity = 1.6 - noche * 1.15; estrellas.material.opacity = noche * .95;
    M.vidrio.emissiveIntensity = noche * 1.9 + n * .25; faroles.forEach((f) => { f.intensity = noche * 60; });
    matAlamo.color.set(0x6fa33a).lerp(c2.set(0xa78f63), n * .8);
    for (const m of [pileta, chica, rio, caida]) { m.uniforms.t.value = quieto ? 0 : t; m.uniforms.luz.value = 1 - noche * .55; }
    cascada.visible = n < .6; rep.visible = n < .75; copos.visible = n > .02; copos.material.uniforms.t.value = t;
    humo.forEach((m) => { const f = (m.userData.f + t * .13) % 1; m.position.set(m.userData.x + f * 1.6 + Math.sin(t + f * 5) * .2, 6 + f * 5, m.userData.z); m.scale.setScalar(.4 + f * 1.5); m.material.opacity = Math.sin(f * Math.PI) * .42 * n; });
    if (!quieto) cabezas.forEach((c, i) => { c.rotation.x = .95 + Math.sin(t * .5 + i * 2) * .35; });

    const i = Math.min(PARADAS.length - 2, Math.floor(suave)), k = cur(THREE.MathUtils.clamp(suave - i, 0, 1), 0);
    P.fromArray(PARADAS[i].p).lerp(A.fromArray(PARADAS[i + 1].p), k); Q.fromArray(PARADAS[i].m).lerp(B.fromArray(PARADAS[i + 1].m), k);
    P.y += Math.sin(k * Math.PI) * 3.4;                    // sube un poco entre parada y parada
    const e = 1 - (1 - vuelo) ** 3;                        // vuelo de entrada, desde lejos
    P.x += (1 - e) * 24; P.y += (1 - e) * 26; P.z += (1 - e) * 34;
    if (!quieto) { P.x += raton[0] * 1.5 + Math.sin(t * .22) * .7; P.y -= raton[1] * .8; }
    P.y = Math.max(P.y, alturaSuelo(P.x, P.z) + 1.4);
    cam.position.copy(P); cam.lookAt(Q); R.render(E, cam);
  }

  let previo = 0, tiempo = 0, id = 0;
  function bucle(ms) { id = requestAnimationFrame(bucle); const dt = Math.min(.05, (ms - previo) / 1000); previo = ms; tiempo += dt; medir(); cuadro(tiempo, dt); }
  const marcha = () => { const debe = visible && !document.hidden && canvas.clientWidth > 0; if (debe && !id) { previo = performance.now(); id = requestAnimationFrame(bucle); } if (!debe && id) { cancelAnimationFrame(id); id = 0; } };
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; marcha(); }).observe(canvas);
  document.addEventListener('visibilitychange', marcha);
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { raton = [raton[0] + ((e.clientX / innerWidth - .5) * 2 - raton[0]) * .08, raton[1] + ((e.clientY / innerHeight - .5) * 2 - raton[1]) * .08]; }, { passive: true });
  medir(); cuadro(0, .016); marcha();

  return {
    avanzar(v) { avance = v; }, entrar() { vuela = true; },
    epoca(inv) { metaNieve = inv ? 1 : 0; }, noche(si) { metaNoche = si ? 1 : 0; },
  };
}
