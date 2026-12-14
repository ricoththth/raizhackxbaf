// Pantallas de Recepción: panel del día, asistente de nueva donación, progreso y comprobante.
// Aquí solo hay marcado. Los botones llevan data-accion y se conectan en acciones.js.
import { cargarAportes, buscarAporte, leerBorrador } from '../datos.js';
import { estadoActual, ESTADOS, TIPOS_ITEM } from '/core/dominio.js';
import { esc, fmt, enlace, nota, indicadorPasos, qrSvg, urlDonante, resumenItems, intro, rastro } from '../comun.js';

const ETAPAS = ['Donante', 'Ítems', 'Revisión'];
const AYUDA = [
  'Escribe el nombre o alias y un contacto solo si el donante quiere que se le avise qué se hizo con su aporte. Puedes dejarlo todo vacío.',
  'Agrega un ítem por cada tipo de cosa recibida. La cantidad es cuántas unidades, bolsas o kits llegaron.',
  'Revisa que todo esté bien. Al registrar se guarda una huella en Stellar y no se puede borrar; si algo falla, tus datos se conservan.'
];

export function panelDia() {
  const todos = cargarAportes();
  const porAnotar = todos.filter(a => estadoActual(a) === 'recibido');
  const hoy = new Date().toDateString();
  const deHoy = todos.filter(a => new Date(a.recibo.fecha).toDateString() === hoy);
  const recientes = todos.slice(-5).reverse();
  const encabezado = '<tr><th>Qué llegó y en qué paso va</th><th></th></tr>';
  // Cada aporte ocupa una fila con lo que llegó, cuándo y su avance debajo; la acción queda a la derecha.
  const fila = (a, accion) => `<tr>
      <td><b>${resumenItems(a)}</b><br><span class="mono">${fmt(a.recibo.fecha)}</span>${rastro(estadoActual(a))}</td>
      <td class="derecha">${accion}</td></tr>`;
  // La caja "Qué sigue" le dice a la persona cuál es su próxima acción, sin que tenga que deducirla de los números.
  const siguiente = porAnotar.length
    ? `<b>Qué sigue:</b> hay ${porAnotar.length} ${porAnotar.length === 1 ? 'aporte' : 'aportes'} sin anotar en el inventario. Cuando ya esté guardado, pulsa "Pasar a inventario".`
    : '<b>Todo al día.</b> Cuando llegue una donación, pulsa "Nueva donación" para registrarla.';
  return `
  <h1>Panel del día</h1>
  ${intro('Aquí registras lo que llega y ves en qué paso va cada aporte.')}
  <div class="caja siguiente"><p>${siguiente}</p>${enlace('#/recepcion/nueva/1', '+ Nueva donación', 'principal grande')}</div>
  <div class="tarjetas">
    <div class="tarjeta"><b>${porAnotar.length}</b><span>sin anotar en el inventario</span></div>
    <div class="tarjeta"><b>${deHoy.length}</b><span>registrados hoy</span></div>
    <div class="tarjeta"><b>${todos.length}</b><span>aportes en total</span></div>
  </div>
  <h2>Sin anotar en el inventario</h2>
  <div class="caja">${porAnotar.length
    ? `<table>${encabezado}${porAnotar.map(a => fila(a, `<button class="chico" data-accion="a-inventario" data-id="${a.recibo.id}"
        title="Anota que este aporte ya está guardado en el inventario de la fundación">Pasar a inventario</button>`)).join('')}</table>`
    : '<p class="vacio">No hay aportes pendientes.</p>'}</div>
  <h2>Últimos registrados</h2>
  <div class="caja">${recientes.length
    ? `<table>${encabezado}${recientes.map(a => fila(a, enlace(`#/recepcion/comprobante/${a.recibo.id}`, 'Ver comprobante', 'chico'))).join('')}</table>`
    : '<p class="vacio">Aún no hay aportes. Registra el primero con "Nueva donación".</p>'}</div>`;
}

export function nuevaDonacion(paso) {
  const b = leerBorrador();
  const cuerpo = [paso1, paso2, paso3][paso - 1](b);
  const atras = paso > 1 ? enlace(`#/recepcion/nueva/${paso - 1}`, 'Atrás') : enlace('#/recepcion', 'Cancelar');
  const siguiente = paso < 3
    ? `<button class="principal" data-accion="siguiente" data-paso="${paso}">Siguiente</button>`
    : `<button class="principal" data-accion="registrar">Registrar en Stellar</button>`;
  const ayuda = AYUDA[paso - 1];
  return `<h1>Nueva donación</h1>
    ${intro('Registra lo que llegó en tres pasos. Lo que escribes se conserva si sales y vuelves.')}
    ${indicadorPasos(paso, ETAPAS)}
    <div class="caja">${cuerpo}</div>
    <div class="acciones">${atras}${siguiente}
      <button class="chico" data-accion="descartar-borrador">Descartar borrador</button></div>
    <details class="ayuda"><summary>¿Necesitas ayuda con este paso?</summary><p>${esc(ayuda)}</p></details>`;
}

function paso1(b) {
  return `<h2>¿Quién dona?</h2>
    <label for="alias">Nombre o alias (opcional)</label>
    <input id="alias" data-campo="alias" value="${esc(b.alias)}" placeholder="Ej: Familia Pérez / Empresa X">
    <label for="contacto">Correo o WhatsApp para avisarle el destino (opcional)</label>
    <input id="contacto" data-campo="contacto" value="${esc(b.contacto)}" placeholder="No se guarda en la cadena ni en el recibo">
    <label class="opcion"><input type="checkbox" data-campo="avisar" ${b.avisar ? 'checked' : ''}>
      <span>El donante acepta que le avisemos qué se hizo con su aporte.</span></label>
    ${nota('El contacto es un dato personal: queda fuera de la cadena y fuera del recibo anclado.')}`;
}

function paso2(b) {
  const opciones = t => TIPOS_ITEM.map(x => `<option ${x === t ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const filas = b.items.map((it, i) => `<div class="fila" data-item="${i}">
      <div><label>Tipo</label><select data-campo-item="tipo">${opciones(it.tipo)}</select></div>
      <div><label>Cantidad</label><input type="number" min="1" data-campo-item="cantidad" value="${it.cantidad}"></div>
      <div><label>Unidad</label><input data-campo-item="unidad" value="${esc(it.unidad)}"></div>
      <button class="chico" data-accion="quitar-item" data-indice="${i}" aria-label="Quitar ítem">✕</button></div>`).join('');
  return `<h2>¿Qué se recibe?</h2>${filas}
    <button class="chico" data-accion="agregar-item">+ Agregar ítem</button>
    <label for="obs">Observaciones</label>
    <textarea id="obs" rows="2" data-campo="observaciones">${esc(b.observaciones)}</textarea>`;
}

function paso3(b) {
  const lista = b.items.map(i => `<li>${i.cantidad} ${esc(i.unidad)} de ${esc(i.tipo)}</li>`).join('');
  return `<h2>Revisa antes de registrar</h2>
    <p><b>Donante:</b> ${esc(b.alias) || '<span class="vacio">anónimo</span>'}</p>
    <p><b>Aviso:</b> ${b.avisar && b.contacto ? esc(b.contacto) : '<span class="vacio">sin aviso</span>'}</p>
    <p><b>Ítems:</b></p><ul>${lista}</ul>
    ${b.observaciones ? `<p><b>Observaciones:</b> ${esc(b.observaciones)}</p>` : ''}
    ${nota('Al registrar se escribe una huella en Stellar. Lo que se escribe en la cadena no se puede borrar.')}`;
}

export function registrando() {
  return `<h1>Registrando en Stellar</h1>
    ${intro('No cierres esta página mientras se firma. Tarda unos segundos.')}
    <div class="caja"><p id="progreso">Preparando el registro…</p>
    <ul id="pasos-progreso"><li>Calcular la huella del recibo</li><li>Firmar y enviar la transacción</li><li>Confirmar en la red</li></ul></div>
    ${nota('Cada paso es una transacción real en testnet y tarda unos segundos.')}`;
}

export function comprobante(id) {
  const a = buscarAporte(id);
  if (!a) return `<h1>Comprobante</h1><p class="mal">No se encontró este aporte.</p>${enlace('#/recepcion', 'Volver al panel')}`;
  const url = urlDonante(id);
  const texto = encodeURIComponent(`Gracias por regar con amor esta semilla. Aquí puedes ver qué se hizo con tu aporte: ${url}`);
  return `<h1>Comprobante</h1>
    ${intro('El aporte quedó registrado. Entrega este comprobante al donante para que pueda ver qué pasa con lo que dio.')}
    <div class="caja siguiente">
      <p><b>Qué sigue:</b></p>
      <ol class="pasos-lista">
        <li>Entrega el QR al donante: imprímelo, copia el enlace o mándalo por WhatsApp.</li>
        <li>Cuando el aporte esté guardado, pulsa "Pasar a inventario" en el Panel del día.</li>
      </ol>
    </div>
    <div class="caja centro">
      <p class="mensaje">Gracias por regar con amor esta semilla.</p>
      ${qrSvg(a.reciboHash)}
      <p class="mono">${esc(url)}</p>
      <p>${resumenItems(a)} · ${fmt(a.recibo.fecha)}</p>
    </div>
    <div class="acciones">
      <button data-accion="imprimir">Imprimir</button>
      <button data-accion="copiar-enlace" data-url="${esc(url)}">Copiar enlace</button>
      <a class="boton" href="https://wa.me/?text=${texto}" target="_blank" rel="noopener">Enviar por WhatsApp</a>
      ${enlace('#/recepcion', 'Ir al panel del día')}
      ${enlace('#/recepcion/nueva/1', 'Registrar otra donación', 'principal')}
    </div>
    ${nota('El QR es simulado. En el producto real abre la página del donante.')}`;
}
