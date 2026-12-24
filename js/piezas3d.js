// Piezas compartidas por las dos escenas: materiales, formas y cabañas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { S, azar, ruido } from './superficies.js';
export { azar } from './superficies.js';

export const C = { viga: 0x1a5a9c, guarda: 0xe7b648 };

// La nieve se mezcla en el shader: una sola perilla para todo el complejo. Se apoya donde la cara mira al cielo.
export const nieve = { value: 0 };
export function parche(mat, clave, fn) {
  const antes = mat.onBeforeCompile, k = mat.userData.clave || '';
  mat.onBeforeCompile = (s, R) => { antes?.call(mat, s, R); fn(s); };
  mat.userData.clave = k + clave; mat.customProgramCacheKey = () => mat.userData.clave;
  return mat;
}
export const nevar = (mat, cuanto, hoja) => parche(mat, 'nieve' + cuanto + (hoja || ''), (s) => {
  s.uniforms.uNieve = nieve;
  s.fragmentShader = 'uniform float uNieve;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    float cielito = inverseTransformDirection(nonPerturbedNormal, viewMatrix).y;
    float manto = smoothstep(.95 - uNieve, 1.25 - uNieve, cielito * .8 + .28) * uNieve * ${cuanto.toFixed(2)};
    ${hoja ? 'manto *= smoothstep(.02, .13, diffuseColor.g) * smoothstep(.25, .85, vMapUv.y * .5 + cielito * .55);' : ''}
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84,.88,.94), manto); normal = normalize(mix(normal, nonPerturbedNormal, manto * .7));`);
});

const P = (color, sup, extra = {}, tam = [1, 1], veta = false) => {
  const { relieve = 1, ...resto } = extra, m = new THREE.MeshStandardMaterial({ color, roughness: .85, ...(sup || {}), ...resto });
  if (sup) m.normalScale.setScalar(relieve); m.userData.tam = tam; m.userData.veta = veta; return m;
};
export const material = P;

export function materiales() {
  return {
    ladrillo: P(0xfff4e6, S.ladrillo(), { roughness: .93, emissive: 0xff9a45, emissiveMap: S.ladrillo().map, emissiveIntensity: 0 }, [1.6, 1.28]),
    viga: nevar(P(C.viga, S.madera(), { roughness: .55, relieve: .6 }, [1.6, .5], true), .5),
    madera: nevar(P(0x66452e, S.madera(), { roughness: .72 }, [1.6, .5], true), .5),
    tronco: nevar(P(0xa9835a, S.madera(), { roughness: .9 }, [1.6, .5], true), .7),
    corteza: P(0x8d8272, S.madera(), { roughness: 1, relieve: 1.8 }, [1, .4], true),
    chapa: nevar(P(0xbfc0bf, S.chapa(), { roughness: .52, metalness: .4, side: THREE.DoubleSide }, [2.4, 1.2]), 1),
    vidrio: new THREE.MeshStandardMaterial({ color: 0x5d6f7b, roughness: .07, metalness: .92, emissive: 0xffa53c, emissiveIntensity: 0 }),
    piedra: nevar(P(0xe8dcc8, S.piedra(), { roughness: .95 }, [1.5, 1.5]), .95),
    muro: nevar(P(0xffffff, S.muro(), { roughness: .95 }, [1.7, 1.7]), .9),
    loza: nevar(P(0xf2ece2, S.loza(), { roughness: .8 }, [2.4, 2.4]), .95),
    hierro: P(0x23272c, null, { roughness: .5, metalness: .6 }), blanco: P(0xe9e8e2, S.madera(), { roughness: .6, relieve: .4 }, [1.2, .4], true),
  };
}

// Reparte la textura en metros reales, mirando hacia dónde apunta cada triángulo
export function uvCaja(g, mat, w = 1, h = 1, d = 1) {
  const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), [tu, tv] = mat.userData.tam || [1, 1], lados = [w, h, d];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), corre = mat.userData.veta ? (w * 7.3 + h * 3.1 + d * 5.7) % 1 : 0;
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z); let u = 0, v = 1;
    if (y >= x && y >= z) v = 2; else if (x > z) { u = 2; }
    if (mat.userData.veta && lados[v] > lados[u]) [u, v] = [v, u];
    for (let k = 0; k < 3; k++) { uv[(i + k) * 2] = p.array[(i + k) * 3 + u] / tu + corre; uv[(i + k) * 2 + 1] = p.array[(i + k) * 3 + v] / tv + corre * .7; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function malla(g, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }

// Caja con el canto apenas gastado: el brillo del borde es lo que la vuelve un objeto
export function caja(w, h, d, mat, x = 0, y = 0, z = 0, canto) {
  const r = canto ?? Math.min(.035, Math.min(w, h, d) * .16);
  const g = r > .004 ? new RoundedBoxGeometry(w, h, d, r > .06 ? 3 : 1, r) : new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.clearGroups(); return malla(uvCaja(g, mat, w, h, d), mat, x, y, z);
}
export function palo(r, largo, mat, lados = 8) {
  const g = new THREE.CylinderGeometry(r * .88, r, largo, lados).toNonIndexed(), uv = g.attributes.uv; g.clearGroups();
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * largo / 1.6 + r * 9, uv.getX(i) * .6); return malla(g, mat);
}

// Cuerpo continuo que engorda y afina a lo largo de una línea (caballos). Cada estación: [y, z, medio ancho, medio alto]
export function cuerpo(est, lados = 14) {
  const curva = [0, 1, 2, 3].map((k) => new THREE.CatmullRomCurve3(est.map((e) => new THREE.Vector3(e[k], 0, 0)), false, 'catmullrom', .5)), pasos = est.length * 4, v = [], idx = [];
  const en = (k, t) => curva[k].getPoint(t).x;
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos, y = en(0, t), z = en(1, t), e = .01, dy = en(0, Math.min(1, t + e)) - en(0, Math.max(0, t - e)), dz = en(1, Math.min(1, t + e)) - en(1, Math.max(0, t - e)), l = Math.hypot(dy, dz) || 1;
    for (let j = 0; j <= lados; j++) { const a = j / lados * 6.2832, q = Math.sin(a) * Math.max(.004, en(3, t)); v.push(Math.cos(a) * Math.max(.004, en(2, t)), y + q * dz / l, z - q * dy / l); }
  }
  for (let i = 0; i < pasos; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx);
  const u = mergeVertices(g, 1e-4); u.computeVertexNormals(); return uvCaja(u.toNonIndexed(), { userData: { tam: [.6, .6] } });
}

// Piedra: una esfera golpeada, con caras partidas y vértices suaves
export function roca(semilla, mat, detalle = 4, chata = 1) {
  const g0 = new THREE.IcosahedronGeometry(1, detalle), r = azar(semilla), cortes = Array.from({ length: 11 }, () => new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(.58 + r() * .3));
  g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-4), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let l = 1; for (const c of cortes) { const k = v.dot(c) / c.length(); if (k > 0) l = Math.min(l, c.length() / k); }
    l += (ruido(v.x * .3 + v.y * .2 + semilla * .13, v.z * .3 - v.y * .17) - .5) * .26; v.multiplyScalar(l * .55); p.setXYZ(i, v.x, v.y * chata, v.z);
  }
  g.computeVertexNormals(); return uvCaja(g.toNonIndexed(), mat);
}

// Junta todo lo quieto en una sola malla por material: mucho detalle con pocas órdenes de dibujo
export function fundir(grupo) {
  grupo.updateMatrixWorld(true); const inv = grupo.matrixWorld.clone().invert(), por = new Map(), fuera = new THREE.Group();
  grupo.traverse((o) => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); por.has(o.material) ? por.get(o.material).push(g) : por.set(o.material, [g]); });
  for (const [mat, gs] of por) { fuera.add(malla(mergeGeometries(gs), mat)); gs.forEach((g) => g.dispose()); }
  return fuera;
}

// Triángulo que cierra el techo a dos aguas
export function hastial(w, alto, mat, prof = .16) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, alto); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: false }); g.clearGroups(); return malla(uvCaja(g.index ? g.toNonIndexed() : g, mat), mat);
}

export function techo(w, d, alto, M, alero = .55) {
  const g = new THREE.Group(), medio = w / 2, ang = Math.atan2(alto, medio), largo = Math.hypot(medio, alto) + alero, fondo = d + alero * 2;
  for (const s of [-1, 1]) {
    const f = new THREE.Group(); f.rotation.z = -s * ang; f.position.set(s * Math.cos(ang) * largo / 2, alto - Math.sin(ang) * largo / 2 + .1, 0);
    f.add(caja(largo, .05, fondo, M.chapa, 0, .05, 0), caja(largo - .06, .05, fondo - .08, M.madera, 0, -.01, 0));
    for (const z of [-1, 1]) f.add(caja(largo, .22, .06, M.madera, 0, -.06, z * (fondo / 2 - .03)));        // cenefa
    const n = Math.round(fondo / .8); for (let i = 0; i <= n; i++) f.add(caja(alero + .5, .13, .09, M.madera, s * (largo / 2 - (alero + .5) / 2 - .05), -.1, -fondo / 2 + .15 + i * (fondo - .3) / n)); // cabios a la vista
    f.add(caja(.4, .035, fondo + .04, M.chapa, -s * (largo / 2 - .17), .09, 0));                              // cumbrera
    g.add(f);
  }
  return g;
}

export function ventana(M, w, h) {
  const v = new THREE.Group(), m = .11;
  v.add(caja(w, h, .05, M.vidrio, 0, 0, -.02, 0));
  for (const s of [-1, 1]) v.add(caja(w + m * 2, m, .15, M.madera, 0, s * (h + m) / 2, 0), caja(m, h, .15, M.madera, s * (w + m) / 2, 0, 0));
  const hojas = Math.max(2, Math.round(w / .85)); for (let i = 1; i < hojas; i++) v.add(caja(.07, h, .1, M.madera, -w / 2 + i * w / hojas, 0, 0));
  v.add(caja(w + .4, .07, .26, M.loza, 0, -h / 2 - m - .03, .05)); return v;
}
function puerta(M, w, h) {
  const g = new THREE.Group(), n = 5; g.add(caja(w + .2, h + .1, .1, M.madera, 0, .05, 0));
  for (let i = 0; i < n; i++) g.add(caja(w / n - .012, h - .06, .06, M.madera, -w / 2 + (i + .5) * w / n, -.01, .06));
  g.add(caja(.04, .2, .06, M.hierro, w * .36, 0, .12)); return g;
}

export function cabana(M, { w = 5, d = 5.4, h = 2.5, alto = 1.9, galeria = true, chimenea = true } = {}) {
  const g = new THREE.Group(), pon = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); };
  g.add(caja(w, h, d, M.ladrillo, 0, h / 2, 0, 0), caja(w + .14, .7, d + .14, M.muro, 0, -.08, 0));
  pon(techo(w, d, alto, M), 0, h, 0);
  for (const z of [d / 2 - .16, -d / 2]) { const a = hastial(w, alto, M.ladrillo); a.position.set(0, h, z); g.add(a); }
  // Entramado azul: postes en las esquinas y viga a la altura del techo
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) g.add(caja(.26, h, .26, M.viga, x, h / 2, z));
  for (const z of [-d / 2, d / 2]) g.add(caja(w + .3, .24, .3, M.viga, 0, h, z));
  for (const x of [-w / 2, w / 2]) g.add(caja(.28, .23, d - .2, M.viga, x, h - .01, 0));
  g.add(caja(.2, alto * .8, .2, M.viga, 0, h + alto * .4, d / 2 + .02));
  pon(ventana(M, w * .36, 1.1), w * .2, 1.35, d / 2 + .03);
  pon(ventana(M, d * .32, 1.05), w / 2 + .03, 1.35, -d * .1, Math.PI / 2); pon(ventana(M, d * .32, 1.05), -w / 2 - .03, 1.35, -d * .1, -Math.PI / 2);
  pon(ventana(M, w * .42, 1.1), 0, 1.35, -d / 2 - .03, Math.PI);
  pon(puerta(M, .95, 1.95), -w * .27, 1.05, d / 2 + .03);
  if (galeria) {
    const r = azar(Math.round(w * 100 + alto * 10)), x0 = -w / 2, x1 = w * .06, z = d / 2 + 1.75;
    for (const x of [x0, x1]) { const p = palo(.1, 2.2, M.tronco, 9); p.position.set(x, 1.1, z); g.add(p); }
    const v = palo(.09, x1 - x0 + .7, M.tronco, 9); v.rotation.z = Math.PI / 2; v.position.set((x0 + x1) / 2, 2.24, z); g.add(v);
    for (let i = 0; i < 26; i++) { const p = palo(.03 + r() * .025, 2.25 + r() * .35, M.tronco, 6); p.rotation.set(Math.PI / 2 + (r() - .5) * .03, 0, (r() - .5) * .07); p.position.set(x0 - .15 + i * (x1 - x0 + .3) / 25, 2.36 + r() * .03, d / 2 + 1.05 + r() * .12); g.add(p); }
    g.add(caja(x1 - x0 + .9, .16, 2.1, M.loza, (x0 + x1) / 2, .02, d / 2 + 1.05));
  }
  if (chimenea) { const c = palo(.17, 2.1, M.hierro, 14); c.position.set(-w * .28, h + 1.55, -d * .2); const t = palo(.27, .1, M.hierro, 14); t.position.set(-w * .28, h + 2.72, -d * .2); g.add(c, t); }
  return g;
}

// Luz barata para hojas y pasto: normal sin dar vuelta y un poco de cielo
export const claridad = { value: new THREE.Color() };
export const volumen = (m, hoja = true) => parche(m, 'volumen' + hoja, (s) => {
  s.uniforms.uClaro = claridad; s.fragmentShader = 'uniform vec3 uClaro;\n' + s.fragmentShader
    .replace(hoja ? '#include <normal_fragment_begin>' : '#no', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += uClaro * diffuseColor.rgb;');
});

// Copas hechas con ramas recortadas. La luz las lee como un volumen, no como láminas sueltas.
export function follaje(rama, color, nevado) {
  const m = new THREE.MeshLambertMaterial({ ...rama, color, alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, vertexColors: true });
  parche(m, 'hoja', (s) => {
    s.uniforms.uT = viento; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float fase = instanceMatrix[3].x * .4 + instanceMatrix[3].z * .3, mece = position.y * .011;
        transformed.x += sin(uT * 1.1 + fase + position.y * .35) * mece; transformed.z += cos(uT * .9 + fase * 1.3 + position.x) * mece * .7;
      #endif`);
  });
  return nevar(volumen(m), nevado, 'h');
}
export const viento = { value: 0 };

// lugar(i, n, r) devuelve { p, n: normal, w, h, giro, caida, luz }
export function copa(n, semilla, lugar) {
  const r = azar(semilla), pos = [], nor = [], uv = [], col = [], idx = [], T = new THREE.Object3D(), v = new THREE.Vector3(); T.rotation.order = 'YXZ';
  for (let i = 0; i < n; i++) {
    const q = lugar(i, n, r); T.position.copy(q.p); T.rotation.set(q.caida, q.giro, q.vuelta || 0); T.updateMatrix(); const b = i * 4;
    for (const [x, y] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) {
      v.set(x * q.w, (y - (q.centro ? .5 : 0)) * q.h, 0).applyMatrix4(T.matrix); pos.push(v.x, v.y, v.z); nor.push(q.n.x, q.n.y, q.n.z); uv.push(x + .5, y); col.push(q.luz, q.luz, q.luz);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, t] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, t)); g.setIndex(idx); return g;
}

// Cielo con nubes finas. De acá sale también la luz de ambiente que se refleja en vidrios, chapa y agua.
export function crearCielo() {
  return new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { arriba: { value: new THREE.Color(0x2f73bd) }, abajo: { value: new THREE.Color(0xcfe3f5) }, sol: { value: new THREE.Vector3(.6, .5, .5) }, uSuelo: { value: 0 }, luz: { value: 1 }, nubes: { value: S.ondas().map } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 arriba,abajo,sol; uniform float luz,uSuelo; uniform sampler2D nubes; void main(){
      vec3 v=normalize(d); vec3 c=mix(abajo,arriba,pow(clamp(v.y*1.7,0.,1.),.6)); vec2 q=v.xz/(max(v.y,0.)+.22);
      float n=texture2D(nubes,q*.11).r*.62+texture2D(nubes,q*.31+.4).r*.38; n=smoothstep(.2,.62,n)*smoothstep(.03,.3,v.y);
      c=mix(c,vec3(1.)*luz+c*(1.-luz),n*.72); float s=max(dot(v,normalize(sol)),0.); c+=vec3(1.,.86,.62)*(pow(s,9.)*.22+pow(s,600.)*3.)*luz;
      if(uSuelo>.5) c=mix(vec3(.17,.17,.11),c,smoothstep(-.06,.04,v.y)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  }));
}
export function ambiente(R, sol) {
  const E = new THREE.Scene(), c = crearCielo(), p = new THREE.PMREMGenerator(R); c.material.uniforms.uSuelo.value = 1; c.material.uniforms.sol.value.copy(sol); E.add(c);
  const t = p.fromScene(E, 0, .1, 600).texture; c.geometry.dispose(); c.material.dispose(); p.dispose(); return t;
}
