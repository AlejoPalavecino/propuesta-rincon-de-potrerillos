// Contenido del sitio y datos de ejemplo. Nada de esto sale del navegador de quien mira.
export const foto = (n) => `https://www.welcomeargentina.com/plantillas/webp/grandes/65491-${String(n).padStart(2, '0')}Gr.webp`;

// Todas las fotos del visor, en orden de recorrido: número, título y descripción
export const FOTOS = [
  [13, 'El complejo desde arriba', 'Vista aérea del complejo con las piletas en el centro'],
  [2, 'La entrada', 'Casa de piedra y madera detrás de los pinos del parque'],
  [6, 'Galería de una cabaña', 'Galería de una cabaña con pérgola de troncos y vigas azules'],
  [12, 'Comedor y planta alta', 'Comedor con vigas azules, ladrillo a la vista y techo de madera'],
  [7, 'Estar con hogar', 'Estar con sillones, mesa de madera y hogar en la esquina'],
  [8, 'Cocina', 'Cocina con mesada de granito, microondas y heladera'],
  [11, 'Dormitorio', 'Cama matrimonial con toallas y cortina roja'],
  [9, 'Dos camas', 'Habitación con dos camas individuales'],
  [10, 'Living con ventanal', 'Living con sillones de cuero y ventanal al cerro'],
  [4, 'Mesa larga', 'Mesa larga de madera servida, con la cocina de ladrillo detrás'],
  [3, 'Asado a leña', 'Un huésped cocina en la parrilla, a leña'],
  [0, 'La pileta y el cerro', 'Pileta con cascada de piedra y reposeras, con el cerro detrás'],
  [1, 'Junto a la cascada', 'Una mujer toma algo al borde de la pileta, junto a la cascada de piedra'],
  [5, 'Tarde de pileta', 'Un grupo en la pileta'],
  [14, 'Caballos en el arroyo', 'Caballos pastando junto al arroyo'],
  [15, 'El complejo nevado', 'El parque y las cabañas cubiertos de nieve'],
];

// Las tres maneras de venir. La cabaña es la misma para dos o para seis.
export const GRUPOS = [
  { t: 'En pareja', d: 'Una cabaña para los dos, con cama king en el dormitorio y hogar a leña.', tipo: 'cabana', n: 2, ver: 'Ver la cabaña', img: 11, alt: 'Cama matrimonial con cortina roja de guarda amarilla' },
  { t: 'En familia, hasta 6', d: 'Dos plantas, con dormitorio cerrado abajo, dos camas arriba y parrilla propia.', tipo: 'cabana', n: 4, ver: 'Ver la cabaña', img: 6, alt: 'Galería de una cabaña con pérgola de troncos y vigas azules' },
  { t: 'Todo el grupo, hasta 12', d: 'La casona tiene 400 m² para que nadie duerma en otra casa.', tipo: 'casona', n: 10, ver: 'Ver la casona', img: 2, alt: 'Casa de piedra y madera detrás de los pinos del parque' },
];

// Paseo lateral: foto, ancho en celular, proporción y alto relativo
export const PASEO = [[12, 460, '4/3', 1], [7, 330, '4/5', .84], [8, 420, '4/3', .72], [11, 340, '4/5', 1], [9, 420, '4/3', .78], [10, 480, '3/2', .92], [4, 460, '4/3', .8]];

export const PLANES = [
  ['Bajar al arroyo', 'Cruza la propiedad y se llega caminando.', 14, 'Caballos pastando junto al arroyo'],
  ['Hacer un asado', 'Cada cabaña tiene su parrilla. La proveeduría queda cerca.', 3, 'Un huésped cocina en la parrilla, a leña'],
  ['Pasar la tarde en la pileta', 'Son dos, unidas por una cascada de piedra. Abren en verano.', 0, 'Pileta con cascada de piedra y reposeras'],
  ['Prender el hogar', 'Para la noche, con leña y sobremesa larga.', 7, 'Estar con mesa de madera y hogar en la esquina'],
  ['Despertar con nieve', 'En invierno el parque suele amanecer blanco.', 15, 'El parque y las cabañas cubiertos de nieve'],
];

export const TIPOS = {
  casona: {
    nombre: 'La casona', art: 'la casona', max: 12, img: 2, alt: 'Casa de piedra y madera detrás de los pinos del parque',
    titulo: 'La casona, para doce en la misma mesa', bajada: '400 m² para juntar a toda la familia o a los amigos sin repartirse en dos casas.',
    tiene: ['Hasta 12 personas', '400 m²', 'Ventanales grandes', 'Ropa de cama', 'Wifi gratis', 'TV por cable', 'Estacionamiento gratis', 'Piletas en verano'],
    fotos: [13, 0, 15], aviso: 'Las fotos muestran el complejo. Las de la casona se suman con ustedes.',
  },
  cabana: {
    nombre: 'Cabaña', art: 'una cabaña', max: 6, img: 6, alt: 'Galería de una cabaña con pérgola de troncos y vigas azules',
    titulo: 'Las cabañas, con el cerro en la ventana', bajada: 'De dos plantas, para 2 a 6 personas, con dormitorio cerrado abajo y dos camas arriba.',
    tiene: ['De 2 a 6 personas', 'Dormitorio con cama king', 'Dos camas en planta alta', 'Dos sillones cama en el estar', 'Desayunador y living comedor', 'Hogar a leña', 'Parrilla individual', 'Ropa de cama', 'Wifi gratis', 'Estacionamiento gratis'],
    fotos: [12, 7, 8, 11, 9, 3],
  },
};

export const TEMPORADAS = { verano: ['Verano', 'Diciembre a febrero, con piletas'], invierno: ['Invierno', 'Junio a agosto, temporada de nieve'], resto: ['Resto del año', 'Marzo a mayo y septiembre a noviembre'] };

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fecha = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
export const mas = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
export const hoy = () => iso(new Date());
export const noches = (a, b) => { const r = []; for (let d = a; d < b; d = mas(d, 1)) r.push(d); return r; };
export const larga = (s) => fecha(s).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
export const corta = (s) => fecha(s).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
export const pesos = (n) => '$ ' + Number(n).toLocaleString('es-AR');
export const temporada = (s) => { const m = fecha(s).getMonth(); return [11, 0, 1].includes(m) ? 'verano' : [5, 6, 7].includes(m) ? 'invierno' : 'resto'; };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const CLAVE = 'rdp-maqueta-1';
const ejemplo = () => {
  const h = hoy(), a = mas(h, 23);
  return {
    tarifas: { verano: {}, invierno: {}, resto: {} },
    ocupadas: { casona: noches(mas(h, 9), mas(h, 13)), cabana: noches(mas(h, 7), mas(h, 9)) },
    consultas: [{ id: 1, nombre: 'Familia de ejemplo', tipo: 'casona', cant: 1, n: 10, a, b: mas(a, 4), hora: 'Entre las 14 y las 18', nota: 'Vamos con dos nenes.', estado: 'nueva' }],
  };
};
export let db;
try { db = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* sin almacenamiento */ }
if (!db?.tarifas || !db?.ocupadas || !db?.consultas) db = ejemplo();
export function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch { /* sigue en memoria */ } }
export function reiniciar() { db = ejemplo(); guardar(); }
export const libre = (tipo, a, b) => noches(a, b).every((d) => !db.ocupadas[tipo].includes(d));
export function total(tipo, cant, a, b) {
  let t = 0; for (const d of noches(a, b)) { const v = db.tarifas[temporada(d)][tipo]; if (!v) return null; t += v * cant; } return t;
}
