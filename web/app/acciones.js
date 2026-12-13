// Botones y campos: un solo oyente por tipo de evento, guiado por los atributos data-* del marcado.
import {
  cargarAportes, guardarAportes, leerBorrador, guardarBorrador, borrarBorrador,
  leerAsignacion, guardarAsignacion, borrarAsignacion, leerUmbrales, guardarUmbrales
} from './datos.js';
import { DEST, mensajeDestino } from '/core/dominio.js';
import { crearAporte, agregarEvento, conCarga, asegurarRed } from './conexion.js';
import { mostrar, mostrarDespues, mostrarError } from './ui.js';

const repintar = () => dispatchEvent(new HashChangeEvent('hashchange'));
const ir = ruta => { location.hash = ruta; };
const esperar = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Asistente: nueva donación ---------- */
function agregarItem() {
  const b = leerBorrador();
  b.items.push({ tipo: 'mercado', cantidad: 1, unidad: 'unidades' });
  guardarBorrador(b); repintar();
}
function quitarItem(indice) {
  const b = leerBorrador();
  if (b.items.length > 1) b.items.splice(indice, 1);
  guardarBorrador(b); repintar();
}
function siguiente(paso) {
  const b = leerBorrador();
  if (paso === 1 && b.avisar && !b.contacto.trim()) {
    return mostrar('error', 'Falta el contacto', 'Escribe el correo o WhatsApp para poder avisarle, o desmarca la casilla.');
  }
  if (paso === 2) {
    const malo = b.items.find(i => !(i.cantidad >= 1) || !i.unidad.trim());
    if (malo) return mostrar('error', 'Revisa los ítems', 'Cada ítem necesita una cantidad de 1 o más y una unidad.');
  }
  ir(`#/recepcion/nueva/${paso + 1}`);
}
async function registrar() {
  try {
    await asegurarRed(); // si el servidor o la cuenta no están listos, se avisa antes de empezar
  } catch (e) {
    return mostrarError(e);
  }
  ir('#/recepcion/registrando');
  await esperar(80);
  const mostrarProgreso = texto => { const p = document.querySelector('#progreso'); if (p) p.textContent = texto; };
  try {
    const aporte = await crearAporte(leerBorrador(), mostrarProgreso);
    guardarAportes([...cargarAportes(), aporte]);
    borrarBorrador();
    mostrarDespues('ok', 'Aporte registrado en Stellar', 'Entrega el comprobante al donante.');
    ir(`#/recepcion/comprobante/${aporte.recibo.id}`);
  } catch (e) {
    ir('#/recepcion/nueva/3'); // se vuelve a la revisión con todo lo escrito, y se explica qué pasó
    await esperar(200);
    mostrarError(e);
  }
}

// Salida siempre disponible (Nielsen 3): la persona puede abandonar el asistente, pero se le pregunta antes de perder lo escrito.
function descartarBorrador() {
  if (!confirm('¿Descartar lo que escribiste? No se puede recuperar.')) return;
  borrarBorrador();
  mostrarDespues('info', 'Borrador descartado', 'Puedes empezar una nueva donación cuando quieras.');
  ir('#/recepcion');
}

/* ---------- Inventario y asistente: asignar destino ---------- */
async function aInventario(id) {
  const todos = cargarAportes();
  const a = todos.find(x => x.recibo.id === id);
  const ok = await conCarga('Pasando a inventario en Stellar…', async () => {
    await asegurarRed();
    await agregarEvento(a, 'en_inventario', 'ninguno', 0);
    return true;
  });
  if (ok) { guardarAportes(todos); mostrarDespues('ok', 'Aporte en inventario', 'Ya aparece en Administración para asignarle un destino.'); }
  repintar();
}
function siguienteAsignar(paso) {
  const s = leerAsignacion();
  if (paso === 1 && !s.ids.length) return mostrar('error', 'Elige un aporte', 'Marca al menos un aporte para destinar.');
  if (paso === 2 && !(s.beneficiarios >= 1)) return mostrar('error', 'Falta el número de beneficiarios', 'Indica a cuántos niños o personas llega (1 o más).');
  ir(`#/admin/asignar/${paso + 1}`);
}
async function asignar() {
  const s = leerAsignacion();
  const d = DEST[s.destino];
  const beneficiarios = s.destino === 'un_nino' ? 1 : s.beneficiarios;
  const tipo = d.grupo === 'interno' ? 'uso_interno' : 'entregado';
  const todos = cargarAportes();
  const ok = await conCarga(`Firmando ${s.ids.length} aporte(s) en Stellar…`, async () => {
    await asegurarRed();
    for (const id of s.ids) await agregarEvento(todos.find(x => x.recibo.id === id), tipo, s.destino, beneficiarios);
    return true;
  });
  if (!ok) return; // el error ya se explicó en pantalla y los datos escritos se conservan
  guardarAportes(todos);
  borrarAsignacion();
  const avisos = s.ids.map(id => todos.find(x => x.recibo.id === id)).filter(a => a.contacto)
    .map(a => `Notificación (simulada) a ${a.contacto}: ${mensajeDestino(a)}`);
  mostrarDespues('ok', 'Destino registrado en Stellar', avisos.length ? avisos.join(' · ') : 'Ningún donante pidió que se le avisara.');
  ir('#/admin/impacto');
}

/* ---------- Comprobante ---------- */
async function copiarEnlace(boton) {
  try { await navigator.clipboard.writeText(boton.dataset.url); boton.textContent = 'Copiado'; }
  catch { prompt('Copia el enlace:', boton.dataset.url); }
}

const ACCIONES = {
  'agregar-item': () => agregarItem(),
  'quitar-item': b => quitarItem(Number(b.dataset.indice)),
  'siguiente': b => siguiente(Number(b.dataset.paso)),
  'registrar': () => registrar(),
  'a-inventario': b => aInventario(b.dataset.id),
  'siguiente-asignar': b => siguienteAsignar(Number(b.dataset.paso)),
  'asignar': () => asignar(),
  'imprimir': () => window.print(),
  'copiar-enlace': b => copiarEnlace(b),
  'cerrar-aviso': b => b.closest('.aviso').remove(),
  'descartar-borrador': () => descartarBorrador(),
  'reconsultar': () => repintar() // la pantalla Red Stellar vuelve a preguntar al servidor al dibujarse
};

document.addEventListener('click', e => {
  const boton = e.target.closest('[data-accion]');
  if (boton && ACCIONES[boton.dataset.accion]) ACCIONES[boton.dataset.accion](boton);
});

// Atajo para quien usa teclado (Nielsen 7): Enter en un campo de un asistente avanza al siguiente paso.
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.matches('input:not([type=checkbox]):not([type=radio]), select')) return;
  const avanzar = document.querySelector('[data-accion=siguiente], [data-accion=siguiente-asignar]');
  if (avanzar) { e.preventDefault(); avanzar.click(); }
});

/* ---------- Campos: guardan lo escrito en el borrador o en la selección ---------- */
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.campo) {
    const b = leerBorrador();
    b[t.dataset.campo] = t.type === 'checkbox' ? t.checked : t.value;
    guardarBorrador(b);
  }
  if (t.dataset.campoItem) {
    const b = leerBorrador();
    const i = Number(t.closest('[data-item]').dataset.item);
    b.items[i][t.dataset.campoItem] = t.dataset.campoItem === 'cantidad' ? Number(t.value) : t.value;
    guardarBorrador(b);
  }
  if (t.dataset.campoAsignar) {
    const s = leerAsignacion();
    s[t.dataset.campoAsignar] = Math.max(1, parseInt(t.value, 10) || 1);
    guardarAsignacion(s);
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.campo === 'avisar') { const b = leerBorrador(); b.avisar = t.checked; guardarBorrador(b); }
  if (t.dataset.sel) {
    const s = leerAsignacion();
    s.ids = t.checked ? [...new Set([...s.ids, t.dataset.sel])] : s.ids.filter(x => x !== t.dataset.sel);
    guardarAsignacion(s);
    t.closest('.opcion').classList.toggle('on', t.checked);
  }
  if (t.dataset.destino) {
    const s = leerAsignacion();
    s.destino = t.dataset.destino;
    if (s.destino === 'un_nino') s.beneficiarios = 1;
    guardarAsignacion(s); repintar();
  }
  if (t.dataset.umbral) {
    const u = leerUmbrales();
    u[t.dataset.umbral] = Math.max(0, parseInt(t.value, 10) || 0);
    guardarUmbrales(u); repintar();
  }
});
