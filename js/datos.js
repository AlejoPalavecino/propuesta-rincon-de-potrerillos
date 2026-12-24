// Contenido del sitio y datos de ejemplo. Nada de esto sale del navegador de quien mira.
export const foto = (n) => `https://www.welcomeargentina.com/plantillas/webp/grandes/65491-${String(n).padStart(2, '0')}Gr.webp`;

export const FOTOS = [
  [12, 'Comedor y planta alta', 'Comedor con vigas azules, ladrillo a la vista y techo de madera'],
  [7, 'Estar con hogar', 'Estar con sillones, mesa de madera y hogar en la esquina'],
  [8, 'Cocina', 'Cocina con mesada de granito, microondas y heladera'],
  [11, 'Dormitorio', 'Cama matrimonial con toallas y cortina roja'],
  [10, 'Living con ventanal', 'Living con sillones de cuero y ventanal al cerro'],
  [9, 'Dos camas', 'Habitación con dos camas individuales'],
];

export const TIPOS = {
  casona: {
    nombre: 'La casona', art: 'la casona', max: 12, img: 4, alt: 'Mesa larga de madera servida, con la cocina de ladrillo detrás',
    titulo: 'La casona, para doce en la misma mesa', bajada: '400 m² para juntar a toda la familia o a los amigos sin repartirse en dos casas.',
    tiene: ['Hasta 12 personas', '400 m²', 'Ventanales grandes', 'Ropa de cama', 'Wifi gratis', 'TV por cable', 'Estacionamiento gratis', 'Piletas en verano'],
    fotos: [10, 2, 15],
  },
  cabana: {
    nombre: 'Cabaña', art: 'una cabaña', max: 6, img: 6, alt: 'Galería de una cabaña con pérgola de troncos y vigas azules',
    titulo: 'Las cabañas, con el cerro en la ventana', bajada: 'De dos plantas, para 2 a 6 personas, con dormitorio cerrado abajo y dos camas arriba.',
    tiene: ['De 2 a 6 personas', 'Dormitorio con cama king', 'Dos camas en planta alta', 'Dos sillones cama en el estar', 'Desayunador y living comedor', 'Hogar a leña', 'Parrilla individual', 'Ropa de cama', 'Wifi gratis', 'Estacionamiento gratis'],
    fotos: [12, 7, 8, 11, 9, 2],
  },
};

export const TEMPORADAS = { verano: ['Verano', 'Diciembre a febrero, con piletas'], invierno: ['Invierno', 'Junio a agosto, temporada de nieve'], resto: ['Resto del año', 'Marzo a mayo y septiembre a noviembre'] };

export const DIA = {
  verano: [
    ['Mañana', 'Bajar al arroyo', 'Pasa por la propiedad. Se llega caminando, sin sacar el auto.', 14],
    ['Mediodía', 'Asado en la parrilla', 'Cada cabaña tiene la suya. La proveeduría queda cerca.', 3],
    ['Tarde', 'Pileta y reposera', 'O rafting, tirolesa y cabalgatas en la zona, para el que no se queda quieto.', 0],
    ['Noche', 'Mesa larga', 'Cenar todos juntos, con la montaña en silencio.', 4],
  ],
  invierno: [
    ['Mañana', 'Despertar con nieve', 'El cerro y el parque amanecen blancos.', 15],
    ['Mediodía', 'Subir a Vallecitos', 'La nieve del Cordón del Plata, sin alejarse de la zona.', 13],
    ['Tarde', 'Termas en Cacheuta', 'Están a 12 km del complejo.', 2],
    ['Noche', 'Prender el hogar', 'Leña, vino y sobremesa larga.', 7],
  ],
};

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
