// Pantalla "Red Stellar": estado de la conexión en palabras simples, datos de la cuenta y últimas transacciones.
// Muestra el estado del sistema (Nielsen 1), usa el lenguaje de las personas (Nielsen 2) y trae ayuda a mano (Nielsen 10).
import { consultarEstado } from '../estado-red.js';
import { cargarAportes } from '../datos.js';
import { ESTADOS } from '/core/dominio.js';
import { esc, fmt, txUrl, nota, intro } from '../comun.js';

const EXPLORADOR = 'https://stellar.expert/explorer/testnet';
const ICONOS = { ok: '✔', alerta: '!', error: '✘' };
const corto = texto => (texto ? `${texto.slice(0, 6)}…${texto.slice(-6)}` : '—');

// Todas las transacciones que esta aplicación hizo, de la más reciente a la más antigua.
function transaccionesDe(aportes) {
  const filas = [];
  for (const a of aportes) {
    for (const ev of a.eventos) {
      if (ev.tx) filas.push({ fecha: ev.fecha, texto: `${ESTADOS[ev.tipo]} · registro del aporte`, tx: ev.tx });
      for (const p of ev.pasos) filas.push({ fecha: ev.fecha, texto: `${ESTADOS[ev.tipo]} · ítem ${p.item + 1}`, tx: p.tx });
    }
  }
  return filas.filter(f => f.tx).sort((x, y) => y.fecha.localeCompare(x.fecha));
}

export async function redStellar() {
  const { datos, resultado, hora } = await consultarEstado();
  const txs = transaccionesDe(cargarAportes());
  const saldo = typeof datos?.saldoXLM === 'number'
    ? `${datos.saldoXLM.toLocaleString('es-CO', { maximumFractionDigits: 2 })} XLM` : 'No disponible';
  const fila = (nombre, valor) => `<tr><th scope="row">${nombre}</th><td>${valor}</td></tr>`;
  return `<h1>Red Stellar</h1>
    ${intro('Aquí ves si la aplicación está conectada a Stellar. Si algo falla, te decimos por qué y qué hacer.')}
    <div class="aviso ${resultado.nivel === 'ok' ? 'ok' : resultado.nivel === 'error' ? 'error' : ''}" role="status">
      <b>${ICONOS[resultado.nivel]} ${esc(resultado.titulo)}</b><br>${esc(resultado.detalle)}
      <p><button class="chico" data-accion="reconsultar">Volver a comprobar</button>
      <span class="vacio">Última comprobación: ${fmt(hora.toISOString())}</span></p></div>
    <div class="caja"><h2>Conexión</h2><table>
      ${fila('Red', 'Stellar testnet (red de prueba, sin dinero real)')}
      ${fila('Cuenta de la fundación', datos?.cuenta
        ? `<span class="mono">${esc(corto(datos.cuenta))}</span> <a href="${EXPLORADOR}/account/${esc(datos.cuenta)}" target="_blank" rel="noopener">Ver en Stellar</a>` : '—')}
      ${fila('Saldo para firmar', esc(saldo))}
      ${fila('Contrato', datos?.contrato
        ? `<span class="mono">${esc(corto(datos.contrato))}</span>
           <button class="chico" data-accion="copiar-enlace" data-url="${esc(datos.contrato)}">Copiar</button>
           <a href="${EXPLORADOR}/contract/${esc(datos.contrato)}" target="_blank" rel="noopener">Ver en Stellar</a>` : '—')}
      ${fila('Transacciones hechas aquí', String(txs.length))}
    </table></div>
    <div class="caja"><h2>Últimas transacciones</h2>${txs.length
      ? `<table>${txs.slice(0, 8).map(t => `<tr><td>${fmt(t.fecha)}</td><td>${esc(t.texto)}</td>
          <td><a href="${txUrl(t.tx)}" target="_blank" rel="noopener">Ver en Stellar</a></td></tr>`).join('')}</table>`
      : '<p class="vacio">Aún no hay transacciones. Registra un aporte desde Recepción.</p>'}</div>
    <details class="ayuda"><summary>¿Qué es Stellar y por qué lo usamos?</summary>
      <p>Stellar es una red pública donde se guardan registros que nadie puede cambiar después.</p>
      <p>Cada vez que la fundación registra un aporte o cambia su estado, se guarda ahí una <b>huella</b>: un código que cambia por completo si se altera una sola letra. Así el donante puede comprobar que su registro es el original.</p>
      <p>Esto es una <b>red de prueba</b>: no mueve dinero real y no se guarda ningún nombre de niños ni de familias.</p>
    </details>
    ${nota('El saldo paga las comisiones de la red. En testnet se recarga gratis.')}`;
}
