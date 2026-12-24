// Piezas compartidas por las dos escenas: materiales, texturas dibujadas y cabañas.
import * as THREE from 'three';

export const C = { viga: 0x155a9e, vigaHonda: 0x0b3051, guarda: 0xe7b648, madera: 0x5c2c17, chapa: 0x93a1ad, pasto: 0x6f9a45 };

// Azar repetible: el complejo se ve igual en cada visita
export function azar(semilla) {
  let s = semilla;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function lienzo(w, h, dibuja, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibuja(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}

const ladrillo = (rx, ry) => lienzo(256, 256, (g, w, h) => {
  const r = azar(7);
  g.fillStyle = '#a8927d'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 16; y++) for (let x = -1; x < 6; x++) {
    const l = 60 + r() * 16;
    g.fillStyle = `hsl(${22 + r() * 9} ${24 + r() * 14}% ${l}%)`;
    g.fillRect(x * 48 + (y % 2) * 24 + 1, y * 16 + 1, 46, 14);
  }
}, rx, ry);

const chapa = () => lienzo(64, 64, (g) => {
  const d = g.createLinearGradient(0, 0, 64, 0);
  d.addColorStop(0, '#7f8d99'); d.addColorStop(.3, '#c2ccd4'); d.addColorStop(.55, '#9aa7b2'); d.addColorStop(1, '#7f8d99');
  g.fillStyle = d; g.fillRect(0, 0, 64, 64);
}, 12, 1);

// La nieve se mezcla en el shader: una sola perilla para todo el complejo
export const nieve = { value: 0 };
export function nevar(mat, cuanto) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNieve = nieve;
    s.fragmentShader = 'uniform float uNieve;\n' + s.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.90,.94,.98), uNieve*${cuanto.toFixed(2)});`);
  };
  mat.customProgramCacheKey = () => 'nieve' + cuanto;
  return mat;
}

const L = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
export function materiales() {
  return {
    ladrillo: L(0xffffff, { map: ladrillo(2, 1) }),
    viga: L(C.viga), madera: L(C.madera), tronco: L(0x8a5a34),
    chapa: nevar(L(0xffffff, { map: chapa(), side: THREE.DoubleSide }), .88),
    vidrio: new THREE.MeshLambertMaterial({ color: 0x9cc4e4, emissive: 0xffb545, emissiveIntensity: 0 }),
    piedra: nevar(new THREE.MeshLambertMaterial({ color: 0x8d8a86, flatShading: true }), .45),
    hierro: L(0x2b3139), blanco: L(0xf6f7f4),
  };
}

export function caja(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  return m;
}

// Triángulo de ladrillo que cierra el techo a dos aguas
export function hastial(w, alto, mat, prof = .16) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, alto); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: false });
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .35, uv.getY(i) * .35);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}

export function techo(w, d, alto, mat, alero = .55) {
  const g = new THREE.Group(), medio = w / 2, ang = Math.atan2(alto, medio), largo = Math.hypot(medio, alto) + alero;
  for (const s of [-1, 1]) {
    const p = caja(largo, .12, d + alero * 2, mat);
    p.rotation.z = -s * ang;
    p.position.set(s * Math.cos(ang) * largo / 2, alto - Math.sin(ang) * largo / 2 + .08, 0);
    g.add(p);
  }
  return g;
}

export function cabana(M, { w = 5, d = 5.4, h = 2.5, alto = 1.9, galeria = true, chimenea = true } = {}) {
  const g = new THREE.Group();
  g.add(caja(w, h, d, M.ladrillo, 0, h / 2, 0));
  const t = techo(w, d, alto, M.chapa); t.position.y = h; g.add(t);
  for (const z of [d / 2 - .08, -d / 2 - .08]) { const a = hastial(w, alto, M.ladrillo); a.position.set(0, h, z); g.add(a); }
  // Entramado azul: postes en las esquinas y viga a la altura del techo
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) g.add(caja(.26, h, .26, M.viga, x, h / 2, z));
  for (const z of [-d / 2, d / 2]) g.add(caja(w + .28, .24, .28, M.viga, 0, h, z));
  for (const x of [-w / 2, w / 2]) g.add(caja(.28, .24, d, M.viga, x, h, 0));
  g.add(caja(.2, alto * .8, .2, M.viga, 0, h + alto * .4, d / 2 + .05));
  const ventana = (x, y, z, vw, vh, lado) => {
    const v = new THREE.Group();
    v.add(caja(vw + .26, vh + .26, .1, M.madera), caja(vw, vh, .14, M.vidrio));
    v.position.set(x, y, z); if (lado) v.rotation.y = Math.PI / 2; g.add(v);
  };
  ventana(w * .2, 1.35, d / 2 + .03, w * .36, 1.1);
  ventana(w / 2 + .03, 1.35, -d * .1, d * .32, 1.05, true);
  ventana(-w / 2 - .03, 1.35, -d * .1, d * .32, 1.05, true);
  ventana(0, 1.35, -d / 2 - .03, w * .42, 1.1);
  g.add(caja(.95, 1.9, .14, M.madera, -w * .27, .95, d / 2 + .03));
  if (galeria) {
    for (const x of [-w / 2, w * .02]) g.add(caja(.18, 2.1, .18, M.madera, x, 1.05, d / 2 + 1.7));
    for (let i = 0; i < 9; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 2.1, 5), M.tronco);
      p.rotation.x = Math.PI / 2; p.position.set(-w / 2 + i * w * .065, 2.18, d / 2 + .95); p.castShadow = true; g.add(p);
    }
  }
  if (chimenea) g.add(caja(.42, 2.3, .42, M.hierro, -w * .28, h + 1.5, -d * .2));
  return g;
}
