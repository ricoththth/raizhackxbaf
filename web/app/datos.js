// Datos del prototipo: localStorage hace de base de datos (los recibos completos viven fuera de la cadena)
// y sessionStorage guarda los borradores de los asistentes. Misma clave que el prototipo de una pantalla.
const CLAVE = 'aportes_v3';

export const cargarAportes = () => JSON.parse(localStorage.getItem(CLAVE) || '[]');
export const guardarAportes = aportes => localStorage.setItem(CLAVE, JSON.stringify(aportes));
export const buscarAporte = id => cargarAportes().find(a => a.recibo.id === id);

export const leerUmbrales = () => JSON.parse(localStorage.getItem('umbrales') || '{}');
export const guardarUmbrales = u => localStorage.setItem('umbrales', JSON.stringify(u));

const leer = (clave, vacio) => JSON.parse(sessionStorage.getItem(clave) || 'null') || vacio();
const guardar = (clave, valor) => sessionStorage.setItem(clave, JSON.stringify(valor));

// Asistente "Nueva donación"
const borradorVacio = () => ({
  alias: '', contacto: '', avisar: false, observaciones: '',
  items: [{ tipo: 'mercado', cantidad: 1, unidad: 'unidades' }]
});
export const leerBorrador = () => leer('borrador', borradorVacio);
export const guardarBorrador = b => guardar('borrador', b);
export const borrarBorrador = () => sessionStorage.removeItem('borrador');

// Asistente "Asignar destino"
const asignacionVacia = () => ({ ids: [], destino: 'alimentacion', beneficiarios: 1 });
export const leerAsignacion = () => leer('asignacion', asignacionVacia);
export const guardarAsignacion = a => guardar('asignacion', a);
export const borrarAsignacion = () => sessionStorage.removeItem('asignacion');
