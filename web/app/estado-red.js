// Estado de la conexión con el servidor y con Stellar, siempre visible en la cabecera (Nielsen 1).
import { nivelDeEstado } from '/core/red.js';

const ICONOS = { ok: '✔', alerta: '!', error: '✘' };
let ultimo = { datos: null, resultado: nivelDeEstado(null), hora: null };

function pintarPastilla() {
  const pastilla = document.querySelector('#estado-red');
  if (!pastilla) return;
  const { nivel, titulo, detalle } = ultimo.resultado;
  pastilla.className = `estado ${nivel}`;
  pastilla.textContent = `${ICONOS[nivel]} ${titulo}`;
  pastilla.title = detalle; // el detalle y qué hacer aparecen al pasar el mouse y en la pantalla Red Stellar
}

// Pregunta al servidor y actualiza la pastilla. Nunca lanza: si no responde, el estado es "sin conexión".
export async function consultarEstado() {
  let datos = null;
  try {
    const r = await fetch('/api/estado', { signal: AbortSignal.timeout(7000) });
    if (r.ok) datos = await r.json();
  } catch {
    datos = null;
  }
  ultimo = { datos, resultado: nivelDeEstado(datos), hora: new Date() };
  pintarPastilla();
  return ultimo;
}

export const estadoReciente = () => ultimo;

export function iniciarEstado() {
  consultarEstado();
  setInterval(consultarEstado, 30000);
}
