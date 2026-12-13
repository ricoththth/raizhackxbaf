// Mensajes en pantalla. Reemplazan a alert(): no tapan lo que se está haciendo, se leen con lector de
// pantalla (role=alert / status), explican qué pasó y qué hacer, y se pueden cerrar.
import { esc } from './comun.js';
import { explicarError } from '/core/red.js';

const ROLES_ARIA = { error: 'alert', ok: 'status', info: 'status' };
const ICONOS = { error: '✘', ok: '✔', info: 'ℹ' };

export function htmlMensaje(tipo, titulo, detalle = '') {
  return `<div class="aviso ${tipo} vivo" role="${ROLES_ARIA[tipo] || 'status'}">
    <b>${ICONOS[tipo] || ''} ${esc(titulo)}</b>${detalle ? `<br>${esc(detalle)}` : ''}
    <button class="chico cerrar" data-accion="cerrar-aviso" aria-label="Cerrar mensaje">✕</button></div>`;
}

// Muestra el mensaje arriba de la pantalla actual.
export function mostrar(tipo, titulo, detalle = '') {
  const vista = document.querySelector('#vista');
  vista.querySelector('.aviso.vivo')?.remove();
  vista.insertAdjacentHTML('afterbegin', htmlMensaje(tipo, titulo, detalle));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Muestra el mensaje en la pantalla a la que se va a navegar (se guarda y main.js lo pinta una sola vez).
export function mostrarDespues(tipo, titulo, detalle = '') {
  sessionStorage.setItem('mensaje', JSON.stringify({ tipo, titulo, detalle }));
}
export function tomarMensaje() {
  const guardado = sessionStorage.getItem('mensaje');
  sessionStorage.removeItem('mensaje');
  if (!guardado) return '';
  const { tipo, titulo, detalle } = JSON.parse(guardado);
  return htmlMensaje(tipo, titulo, detalle);
}

// Convierte cualquier error en un mensaje que una persona entienda. Si el error ya trae
// su texto amigable (por ejemplo, el de la red caída) se usa tal cual.
export function textoDeError(e) {
  return e?.amigable ?? explicarError(e?.message ?? e);
}
export function mostrarError(e) {
  const { titulo, detalle } = textoDeError(e);
  mostrar('error', titulo, detalle);
}
