// Superficies dibujadas por código: cada una lleva color y relieve, y sabe cuántos metros cubre.
import * as THREE from 'three';

// Azar repetible: el complejo se ve igual en cada visita
export function azar(semilla) {
  let s = semilla;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export const liviano = innerWidth < 820;
const mezcla = (a, b, k) => a + (b - a) * k;
const escalon = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Ruido que se repite sin costura, calculado una sola vez
const N = 256, tabla = (() => {
  const t = new Float32Array(N * N); let suma = 0;
  for (let oct = 0, p = 4, amp = 1; oct < 6; oct++, p *= 2, amp *= .55) {
    const r = azar(11 + oct * 97), g = Float32Array.from({ length: p * p }, () => r()); suma += amp;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * p, v = y / N * p, i = u | 0, j = v | 0, a = escalon(0, 1, u - i), b = escalon(0, 1, v - j), i1 = (i + 1) % p, j1 = (j + 1) % p;
      t[y * N + x] += amp * mezcla(mezcla(g[j * p + i], g[j * p + i1], a), mezcla(g[j1 * p + i], g[j1 * p + i1], a), b);
    }
  }
  for (let i = 0; i < t.length; i++) t[i] = Math.min(1, Math.max(0, (t[i] / suma - .5) * 1.9 + .5));
  return t;
})();
export function ruido(u, v) {
  const x = (u - Math.floor(u)) * N, y = (v - Math.floor(v)) * N, i = x | 0, j = y | 0, a = x - i, b = y - j, i1 = (i + 1) & 255, j1 = (j + 1) & 255, i0 = i & 255, j0 = j & 255;
  return mezcla(mezcla(tabla[j0 * N + i0], tabla[j0 * N + i1], a), mezcla(tabla[j1 * N + i0], tabla[j1 * N + i1], a), b);
}

function textura(datos, n, color) {
  const t = new THREE.DataTexture(datos, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = liviano ? 4 : 8; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}

// f(u, v, o) deja en o: rojo, verde, azul (0 a 1) y altura
function superficie(lado, relieve, f) {
  const n = liviano ? lado / 2 : lado, alto = new Float32Array(n * n), col = new Uint8Array(n * n * 4), nor = new Uint8Array(n * n * 4), o = [0, 0, 0, 0];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    f(x / n, y / n, o); const i = y * n + x; alto[i] = o[3];
    for (let k = 0; k < 3; k++) col[i * 4 + k] = Math.min(255, Math.max(0, o[k] * 255)); col[i * 4 + 3] = 255;
  }
  const f2 = relieve * n / 256;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, dx = (alto[y * n + (x + 1) % n] - alto[y * n + (x + n - 1) % n]) * f2, dy = (alto[((y + 1) % n) * n + x] - alto[((y + n - 1) % n) * n + x]) * f2, l = 1 / Math.hypot(dx, dy, 1);
    nor[i * 4] = (-dx * l * .5 + .5) * 255; nor[i * 4 + 1] = (-dy * l * .5 + .5) * 255; nor[i * 4 + 2] = (l * .5 + .5) * 255; nor[i * 4 + 3] = 255;
  }
  return { map: textura(col, n, true), normalMap: textura(nor, n, false) };
}
const pinta = (o, c, k, h) => { o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; o[3] = h; };

// Piezas irregulares encajadas (piedra, canto rodado): celdas con junta
function celdas(cant, semilla) {
  const r = azar(semilla), p = Array.from({ length: cant * cant }, () => [r(), r(), r()]);
  return (u, v) => {
    const x = u * cant, y = v * cant, i = Math.floor(x), j = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const q = p[((j + b + cant) % cant) * cant + (i + a + cant) % cant], d = Math.hypot(i + a + .12 + q[0] * .76 - x, j + b + .12 + q[1] * .76 - y);
      if (d < d1) { d2 = d1; d1 = d; id = q[2]; } else if (d < d2) d2 = d;
    }
    return [d2 - d1, id];
  };
}

const guardadas = {};
const una = (nombre, hace) => () => (guardadas[nombre] ??= hace());

export const S = {
  // Ladrillo visto: hiladas trabadas, piezas quemadas y junta hundida
  ladrillo: una('ladrillo', () => {
    const r = azar(7), piezas = Array.from({ length: 16 * 7 }, () => [r(), r(), r()]);
    return superficie(512, 2.6, (u, v, o) => {
      const fila = Math.floor(v * 16), x = u * 6 + (fila % 2) * .5, c = Math.floor(x) % 6, [a, b, q] = piezas[fila * 7 + c];
      const g = ruido(u * 3, v * 3), fino = ruido(u * 9 + .3, v * 9), fx = Math.abs(x % 1 - .5) * 2, fy = Math.abs(v * 16 % 1 - .5) * 2;
      const borde = Math.min((1 - fx) * .25 / .075 * 1.0, 1 - fy) + (g - .5) * .14, dentro = escalon(.13, .3, borde);
      const quemado = q > .8 ? .62 : 1, k = (.76 + a * .32) * quemado * (.8 + fino * .42);
      const L = [mezcla(.76, .66, b), mezcla(.58, .43, b), mezcla(.44, .32, b)], J = .72 + g * .2;
      for (let i = 0; i < 3; i++) o[i] = mezcla([.72, .67, .59][i] * J, L[i] * k, dentro);
      o[3] = dentro * (.8 + a * .2) + fino * .22;
    });
  }),
  // Veta de madera a lo largo de u; clara, para teñirla con el color del material
  madera: una('madera', () => superficie(256, 1.7, (u, v, o) => {
    const onda = ruido(u, v * 2) * 1.6, veta = ruido(u, v * 8 + onda * .12), fibra = ruido(u * 2, v * 24), raja = escalon(.78, .92, ruido(u + .4, v * 13));
    const k = .62 + veta * .34 + fibra * .16 - raja * .4; pinta(o, [1, .97, .93], k, veta * .4 + fibra * .5 - raja * 1.1);
  })),
  // Chapa acanalada: la onda corre hacia el alero
  chapa: una('chapa', () => superficie(256, 5, (u, v, o) => {
    const onda = Math.cos(v * 6.2832 * 6), sucio = ruido(u, v * 4), mancha = ruido(u * 2 + .2, v * 2), solape = escalon(.02, 0, u) + escalon(.975, 1, u) * .4;
    const k = .60 + sucio * .2 + mancha * .1 - (1 - onda) * .07 - solape * .22, ox = escalon(.72, .95, sucio) * .28;
    o[0] = k * mezcla(.95, 1.02, ox); o[1] = k * mezcla(.98, .82, ox); o[2] = k * mezcla(1.03, .66, ox); o[3] = onda * .5 - solape * .3 + mancha * .06;
  })),
  piedra: una('piedra', () => superficie(256, 2.4, (u, v, o) => {
    const g = ruido(u, v), f = ruido(u * 4, v * 4), m = ruido(u * 13, v * 13), liquen = escalon(.66, .8, ruido(u * 2 + .37, v * 2 + .1));
    const k = .42 + g * .3 + f * .2 + (m - .5) * .22; o[0] = k * mezcla(1.02, 1.03, liquen); o[1] = k * mezcla(.98, 1.05, liquen); o[2] = k * mezcla(.92, .78, liquen); o[3] = g * 1.2 + f + m * .4;
  })),
  // Muro de piedra partida
  muro: una('muro', () => { const c = celdas(6, 31); return superficie(256, 3, (u, v, o) => {
    const [d, id] = c(u, v), f = ruido(u * 5, v * 5), dentro = escalon(.03, .16, d + (f - .5) * .06), k = (.44 + id * .3) * (.74 + f * .5);
    pinta(o, id > .6 ? [1.02, .93, .82] : [.96, .95, .93], mezcla(.27, k, dentro), dentro + f * .5);
  }); }),
  // Solado de la pileta: lajas claras con junta
  loza: una('loza', () => { const r = azar(5), t = Array.from({ length: 16 }, () => r()); return superficie(512, 1.8, (u, v, o) => {
    const x = u * 4, y = v * 4, id = t[(Math.floor(y) % 4) * 4 + Math.floor(x) % 4], b = Math.min(.5 - Math.abs(x % 1 - .5), .5 - Math.abs(y % 1 - .5)), dentro = escalon(.012, .035, b), g = ruido(u * 2, v * 2), f = ruido(u * 11, v * 11);
    const k = (.76 + id * .13) * (.84 + g * .2 + f * .1); pinta(o, [1, .925, .81], mezcla(.44, k, dentro), dentro * .8 + f * .25);
  }); }),
  baldosa: una('baldosa', () => { const r = azar(9), t = Array.from({ length: 16 }, () => r()); return superficie(256, 1.5, (u, v, o) => {
    const x = u * 4, y = v * 4, id = t[(Math.floor(y) % 4) * 4 + Math.floor(x) % 4], b = Math.min(.5 - Math.abs(x % 1 - .5), .5 - Math.abs(y % 1 - .5)), dentro = escalon(.015, .05, b), g = ruido(u * 3, v * 3);
    const k = (.78 + id * .24) * (.8 + g * .3); pinta(o, dentro > .5 ? [.72, .42, .28] : [.72, .64, .55], mezcla(.75, k, dentro), dentro + g * .15);
  }); }),
  revoque: una('revoque', () => superficie(256, .9, (u, v, o) => { const g = ruido(u * 2, v * 2), f = ruido(u * 9, v * 9); pinta(o, [1, .95, .84], .84 + g * .1 + f * .05, g * .7 + f * .5); })),
  tela: una('tela', () => superficie(256, 1.3, (u, v, o) => {
    const trama = (Math.sin(u * 6.2832 * 40) + Math.sin(v * 6.2832 * 40)) * .25, plie = ruido(u, v * 2); pinta(o, [1, 1, 1], .84 + plie * .14 + trama * .03, plie * 5 + trama * .2);
  })),
  // Los tres suelos se mezclan en el terreno
  pasto: una('pasto', () => {
    const n = 512, r = azar(77), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#39461f'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
    for (let i = 0; i < 15000; i++) {
      const x = r() * n, y = r() * n, a = r() * 6.283, l = 5 + r() * 11, seco = r() > .9, luz = 19 + (i / 15000) * 17 + r() * 9;
      g.strokeStyle = seco ? `hsl(${48 + r() * 8} 34% ${luz + 12}%)` : `hsl(${72 + r() * 24} ${32 + r() * 18}% ${luz}%)`; g.lineWidth = .9 + r() * 1.3;
      for (const dx of [0, x < 16 ? n : x > n - 16 ? -n : 0]) for (const dy of [0, y < 16 ? n : y > n - 16 ? -n : 0]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); }
    }
    const d = g.getImageData(0, 0, n, n).data;
    return superficie(512, 2, (u, v, o) => { const i = (Math.floor(v * n) * n + Math.floor(u * n)) * 4; o[0] = d[i] / 255; o[1] = d[i + 1] / 255; o[2] = d[i + 2] / 255; o[3] = (o[0] + o[1]) * 1.3; });
  }),
  seco: una('seco', () => superficie(256, 2.4, (u, v, o) => {
    const g = ruido(u, v), f = ruido(u * 5, v * 5), m = ruido(u * 17, v * 17), mata = escalon(.55, .7, ruido(u * 3 + .5, v * 3)), k = .4 + g * .22 + f * .2 + (m - .5) * .3;
    o[0] = k * mezcla(1.08, .74, mata); o[1] = k * mezcla(.92, .76, mata); o[2] = k * mezcla(.70, .50, mata); o[3] = f + m * .8 + mata * .5;
  })),
  grava: una('grava', () => { const c = celdas(13, 63); return superficie(256, 2.8, (u, v, o) => {
    const [d, id] = c(u, v), f = ruido(u * 7, v * 7), dentro = escalon(0, .4, d), k = (.34 + id * .42) * (.78 + f * .4);
    pinta(o, id > .7 ? [1.03, .92, .8] : [.97, .97, .96], mezcla(.17, k, escalon(0, .16, d)), Math.sqrt(dentro) * 1.2);
  }); }),
  ondas: una('ondas', () => superficie(256, 3.2, (u, v, o) => pinta(o, [1, 1, 1], ruido(u, v), ruido(u, v) * 2 + ruido(u * 3, v * 2 + .3) * .5))),
};

// Ramas con hojas: el color va entero y el recorte aparte, así los bordes no quedan con halo
export const ramas = {
  hojas: una('r-hojas', () => rama((g, m, r) => {
    for (let i = 0; i < 210; i++) {
      const a = r() * 6.283, q = Math.sqrt(r()) * 108, x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q, t = 7 + r() * 8, giro = r() * 6.283, luz = 24 + i / 210 * 20 + r() * 10;
      for (const [k, tinta] of [[g, `hsl(${70 + r() * 22} ${38 + r() * 16}% ${luz}%)`], [m, '#fff']]) { k.fillStyle = tinta; k.beginPath(); k.ellipse(x, y, t, t * .6, giro, 0, 7); k.fill(); }
    }
  }, '#5a6b2c')),
  aguja: una('r-aguja', () => rama((g, m, r) => {
    for (const k of [g, m]) { k.lineCap = 'round'; }
    const trazo = (x, y, x2, y2, an, tinta) => { for (const [k, c] of [[g, tinta], [m, '#fff']]) { k.strokeStyle = c; k.lineWidth = an; k.beginPath(); k.moveTo(x, y); k.lineTo(x2, y2); k.stroke(); } };
    trazo(128, 254, 128, 20, 5, '#4a3b26');
    for (let s = 0; s < 24; s++) for (const lado of [-1, 1]) {
      const y = 246 - s * 9.6, l = (1 - s / 25) * 100 + 14, x2 = 128 + lado * l, y2 = y - l * .42; trazo(128, y, x2, y2, 3, '#46421f');
      for (let i = 0; i < 26; i++) { const k = r(), x = 128 + (x2 - 128) * k, yy = y + (y2 - y) * k, a = -1.57 + lado * (.4 + r() * 1.3) + (r() - .5), t = 9 + r() * 9; trazo(x, yy, x + Math.cos(a) * t, yy + Math.sin(a) * t + 3, 1.9, `hsl(${92 + r() * 30} ${20 + r() * 16}% ${17 + r() * 22}%)`); }
    }
  }, '#38482a')),
};
function rama(dibuja, fondo) {
  const [c, a] = [0, 1].map(() => { const k = document.createElement('canvas'); k.width = k.height = 256; return k; }), g = c.getContext('2d'), m = a.getContext('2d');
  g.fillStyle = fondo; g.fillRect(0, 0, 256, 256); m.fillStyle = '#000'; m.fillRect(0, 0, 256, 256); dibuja(g, m, azar(19));
  const map = new THREE.CanvasTexture(c), alphaMap = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return { map, alphaMap };
}
