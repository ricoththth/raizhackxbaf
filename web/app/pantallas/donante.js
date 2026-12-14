// Pantallas del donante: elegir aporte (simula escanear el QR), recorrido, explicación y necesidades.
import { cargarAportes, buscarAporte, leerUmbrales } from '../datos.js';
import { estadoActual, ESTADOS, FINALES, mensajeDestino, destinoTexto, calcularInventario, faltantes } from '/core/dominio.js';
import { verificarAporte } from '../verificacion.js';
import { esc, fmt, enlace, nota, txUrl, resumenItems, intro, rastro, flujo } from '../comun.js';

export function seleccionarAporte() {
  const todos = cargarAportes().slice().reverse();
  const tarjeta = a => `<a class="aporte-tarjeta" href="#/donante/${a.recibo.id}">
      <strong>${resumenItems(a)}</strong>
      <span class="mono">${fmt(a.recibo.fecha)}</span>
      ${rastro(estadoActual(a))}
      <span class="rol-ir">Ver qué pasó con este aporte →</span></a>`;
  return `<h1>Mis aportes</h1>
    ${intro('Elige un aporte para ver qué pasó con lo que se donó.')}
    ${nota('En el producto real, el donante llega aquí escaneando el QR de su comprobante. Para probarlo, elige uno.')}
    <div class="aportes-lista">${todos.length
      ? todos.map(tarjeta).join('')
      : '<p class="vacio">Aún no hay aportes. Registra uno desde Recepción.</p>'}</div>`;
}

export async function miAporte(id) {
  const a = buscarAporte(id);
  if (!a) return `<h1>Tu aporte</h1><p class="mal">No se encontró este aporte.</p>${enlace('#/donante', 'Volver')}`;
  const v = await verificarAporte(a);
  const est = estadoActual(a);
  // Palabras simples: "registro sin cambios" en vez de "huella coincide".
  const eventos = v.eventos.map(({ ev, ok }) => `
    <div class="evento ${ok ? '' : 'mal'}"><b>${ESTADOS[ev.tipo]}</b> · ${fmt(ev.fecha)}<br>
      ${destinoTexto(ev) ? esc(destinoTexto(ev)) + '<br>' : ''}
      <span class="${ok ? 'ok' : 'mal'}">${ok ? '✔ Registro sin cambios' : '✘ Este paso no coincide con lo guardado'}</span></div>`).join('');
  // Qué significa el resultado, dicho en una frase.
  const significado = v.ok
    ? 'Verificado significa que el registro de tu aporte no ha cambiado desde que se guardó en Stellar.'
    : 'No verificado significa que algo no coincide con lo que se guardó en Stellar. Pregunta a la fundación antes de confiar en estos datos.';
  return `<h1>Tu aporte</h1>
    ${intro('Aquí ves qué se hizo con lo que donaste y puedes comprobar que el registro es real.')}
    <div class="caja aporte-principal">
      <p class="mensaje">${esc(mensajeDestino(a))}</p>
      <p><b>${resumenItems(a)}</b><br>Recibido el ${fmt(a.recibo.fecha)} por ${esc(a.recibo.fundacion.nombre)}</p>
      ${rastro(est)}
    </div>
    <div class="veredicto ${v.ok ? 'ok' : 'mal'}">${v.ok
      ? '✔ Verificado: los datos coinciden con lo registrado.'
      : '✘ No verificado: ' + esc(v.motivo)}
      <p class="explica">${esc(significado)}</p></div>
    <div class="caja"><h3>Recorrido de tu aporte</h3><div class="linea">${eventos}</div>
      ${nota('No se muestran fotos ni nombres de los niños. Solo el destino general.')}</div>
    <div class="acciones">${enlace(`#/donante/${id}/verificar`, '¿Cómo sé que es real?')}
      ${enlace('#/donante/necesidades', 'Lo que hace falta hoy', 'principal')}</div>`;
}

const PASOS_VERIFICACION = [
  { titulo: 'Se calcula una huella', detalle: 'Es un código del recibo que cambia por completo si se altera una sola letra.' },
  { titulo: 'Se guarda en Stellar', detalle: 'Una red pública que nadie puede reescribir. Cada cambio (inventario, destino) guarda su propia huella.' },
  { titulo: 'Se compara al abrir esta página', detalle: 'Recalculamos todo y lo comparamos con lo guardado. Si algo cambió, aparece "No verificado".' }
];

export async function comoSeSabe(id) {
  const a = buscarAporte(id);
  if (!a) return `<h1>¿Cómo sé que es real?</h1><p class="mal">No se encontró este aporte.</p>`;
  const v = await verificarAporte(a);
  const txs = v.eventos.map(({ ev }) => ev.tx || ev.pasos[0]?.tx).filter(Boolean);
  return `<h1>¿Cómo sé que es real?</h1>
    ${intro('Tres pasos que cualquiera puede comprobar, sin tener que confiar en nadie.')}
    ${flujo(PASOS_VERIFICACION)}
    ${nota('En Stellar no hay nombres: solo huellas, cantidades y un destino general.')}
    <div class="caja"><h3>Tu aporte en la red</h3>
      <p class="mono">Huella del recibo: ${esc(v.reciboHash)}</p>
      ${txs.length ? txs.map((t, i) => `<p><a href="${txUrl(t)}" target="_blank" rel="noopener">Ver transacción ${i + 1} en Stellar (testnet)</a></p>`).join('') : '<p class="vacio">Sin transacciones.</p>'}</div>
    ${enlace(`#/donante/${id}`, 'Volver a mi aporte')}`;
}

export function queHaceFalta() {
  const inv = calcularInventario(cargarAportes());
  const faltan = faltantes(inv, leerUmbrales());
  return `<h1>Lo que hace falta hoy</h1>
    ${intro('Estas son las cosas que más ayudarían hoy a la fundación. Si quieres donar, empieza por ahí.')}
    <div class="caja">${faltan.length
      ? `<p>La fundación necesita especialmente:</p><ul>${faltan.map(f => `<li><b>${esc(f.tipo)}</b> <span class="vacio">(quedan ${f.disponible})</span></li>`).join('')}</ul>`
      : '<p>Por ahora la fundación tiene lo necesario. ¡Gracias!</p>'}
      <p class="mensaje">Cada aporte riega una semilla. Gracias por seguir sembrando.</p></div>
    ${nota('Se calcula con las existencias del inventario y los umbrales que define la administración.')}
    ${enlace('#/donante', 'Volver a mis aportes')}`;
}
