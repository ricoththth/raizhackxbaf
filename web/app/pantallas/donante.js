// Pantallas del donante: elegir aporte (simula escanear el QR), recorrido, explicación y necesidades.
import { cargarAportes, buscarAporte, leerUmbrales } from '../datos.js';
import { estadoActual, ESTADOS, FINALES, mensajeDestino, destinoTexto, calcularInventario, faltantes } from '/core/dominio.js';
import { verificarAporte } from '../verificacion.js';
import { esc, fmt, enlace, nota, txUrl, resumenItems } from '../comun.js';

export function seleccionarAporte() {
  const todos = cargarAportes().slice().reverse();
  return `<h1>Mis aportes</h1>
    ${nota('Aquí se llega escaneando el QR. Elige un aporte para simularlo.')}
    <div class="caja">${todos.length
      ? todos.map(a => `<p><a href="#/donante/${a.recibo.id}">${resumenItems(a)} · ${fmt(a.recibo.fecha)}</a></p>`).join('')
      : '<p class="vacio">No hay aportes. Registra uno desde Recepción.</p>'}</div>`;
}

export async function miAporte(id) {
  const a = buscarAporte(id);
  if (!a) return `<h1>Tu aporte</h1><p class="mal">No se encontró este aporte.</p>${enlace('#/donante', 'Volver')}`;
  const v = await verificarAporte(a);
  const est = estadoActual(a);
  const eventos = v.eventos.map(({ ev, ok }) => `
    <div class="evento ${ok ? '' : 'mal'}"><b>${ESTADOS[ev.tipo]}</b> · ${fmt(ev.fecha)}<br>
      ${destinoTexto(ev) ? esc(destinoTexto(ev)) + '<br>' : ''}
      <span class="${ok ? 'ok' : 'mal'}">${ok ? 'huella coincide' : 'huella NO coincide'}</span></div>`).join('');
  return `<h1>Tu aporte</h1>
    <div class="veredicto ${v.ok ? 'ok' : 'mal'}">${v.ok
      ? '✔ Verificado: los datos coinciden con lo registrado.'
      : '✘ No verificado: ' + esc(v.motivo)}</div>
    <div class="caja">
      <p><b>${resumenItems(a)}</b><br>Recibido el ${fmt(a.recibo.fecha)} por ${esc(a.recibo.fundacion.nombre)}</p>
      <p><span class="tag ${FINALES.includes(est) ? 'final' : ''}">${ESTADOS[est]}</span></p>
      <p class="mensaje">${esc(mensajeDestino(a))}</p>
      <h3>Recorrido</h3><div class="linea">${eventos}</div>
      ${nota('No se muestran fotos ni nombres de los niños. Solo el destino general.')}</div>
    <div class="acciones">${enlace(`#/donante/${id}/verificar`, '¿Cómo sé que es real?')}
      ${enlace('#/donante/necesidades', 'Lo que hace falta hoy', 'principal')}</div>`;
}

export async function comoSeSabe(id) {
  const a = buscarAporte(id);
  if (!a) return `<h1>¿Cómo sé que es real?</h1><p class="mal">No se encontró este aporte.</p>`;
  const v = await verificarAporte(a);
  const txs = v.eventos.map(({ ev }) => ev.tx || ev.pasos[0]?.tx).filter(Boolean);
  return `<h1>¿Cómo sé que es real?</h1>
    <div class="caja">
      <p>Cuando la fundación registra tu aporte, se calcula una <b>huella</b> del recibo: un código que cambia por completo si se altera una sola letra.</p>
      <p>Esa huella se guarda en <b>Stellar</b>, una red pública que nadie puede reescribir. Cada cambio posterior (inventario, destino) guarda su propia huella y la enlaza con la anterior.</p>
      <p>Al abrir esta página recalculamos todo y lo comparamos con lo guardado. Si algo se alteró, aparece "No verificado".</p>
      ${nota('En la cadena no hay nombres: solo huellas, cantidades y un destino general.')}</div>
    <div class="caja"><h3>Tu aporte en la red</h3>
      <p class="mono">Huella del recibo: ${esc(v.reciboHash)}</p>
      ${txs.length ? txs.map((t, i) => `<p><a href="${txUrl(t)}" target="_blank" rel="noopener">Ver transacción ${i + 1} en Stellar (testnet)</a></p>`).join('') : '<p class="vacio">Sin transacciones.</p>'}</div>
    ${enlace(`#/donante/${id}`, 'Volver a mi aporte')}`;
}

export function queHaceFalta() {
  const inv = calcularInventario(cargarAportes());
  const faltan = faltantes(inv, leerUmbrales());
  return `<h1>Lo que hace falta hoy</h1>
    <div class="caja">${faltan.length
      ? `<p>La fundación necesita especialmente:</p><ul>${faltan.map(f => `<li><b>${esc(f.tipo)}</b> <span class="vacio">(quedan ${f.disponible})</span></li>`).join('')}</ul>`
      : '<p>Por ahora la fundación tiene lo necesario. ¡Gracias!</p>'}
      <p class="mensaje">Cada aporte riega una semilla. Gracias por seguir sembrando.</p></div>
    ${nota('Se calcula con las existencias del inventario y los umbrales que define la administración.')}
    ${enlace('#/donante', 'Volver a mis aportes')}`;
}
