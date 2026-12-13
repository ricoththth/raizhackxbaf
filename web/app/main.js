// Arranque de la aplicación: dibuja la barra de roles, el menú del rol y la pantalla de la ruta actual.
// acciones.js registra los oyentes de botones y campos; aquí solo se importa.
import { resolver, ROLES, MENU } from './router.js';
import { esc } from './comun.js';
import './acciones.js';

const $ = selector => document.querySelector(selector);

function pintarNavegacion(rol, ruta) {
  $('#roles').innerHTML = Object.entries(ROLES)
    .map(([clave, r]) => `<a href="${r.inicio}" class="${clave === rol ? 'on' : ''}">${r.nombre}</a>`).join('');
  $('#menu').innerHTML = MENU[rol]
    .map(([href, texto]) => `<a href="${href}" class="${ruta.startsWith(href.slice(1).replace(/\/\d$/, '')) ? 'on' : ''}">${texto}</a>`).join('');
}

// Un aviso de una sola vez (por ejemplo, la notificación simulada al donante) se muestra arriba de la pantalla.
function tomarAviso() {
  const texto = sessionStorage.getItem('aviso');
  sessionStorage.removeItem('aviso');
  return texto ? `<div class="nota" role="status">${esc(texto)}</div>` : '';
}

export async function render() {
  const ruta = location.hash.slice(1) || '/recepcion';
  const { rol, pantalla } = resolver(ruta);
  pintarNavegacion(rol, ruta);
  const aviso = tomarAviso();
  $('#vista').innerHTML = '<p class="vacio">Cargando…</p>';
  try {
    $('#vista').innerHTML = aviso + await pantalla();
  } catch (e) {
    $('#vista').innerHTML = `${aviso}<p class="mal">No se pudo mostrar la pantalla: ${esc(e.message)}</p>`;
  }
}

addEventListener('hashchange', render);
render();
