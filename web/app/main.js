// Arranque de la aplicación: dibuja la barra de roles, el menú del rol y la pantalla de la ruta actual.
import { resolver, ROLES, MENU } from './router.js';

const $ = selector => document.querySelector(selector);

function pintarNavegacion(rol, ruta) {
  $('#roles').innerHTML = Object.entries(ROLES)
    .map(([clave, r]) => `<a href="${r.inicio}" class="${clave === rol ? 'on' : ''}">${r.nombre}</a>`).join('');
  $('#menu').innerHTML = MENU[rol]
    .map(([href, texto]) => `<a href="${href}" class="${ruta.startsWith(href.slice(1).replace(/\/\d$/, '')) ? 'on' : ''}">${texto}</a>`).join('');
}

export async function render() {
  const ruta = location.hash.slice(1) || '/recepcion';
  const { rol, pantalla } = resolver(ruta);
  pintarNavegacion(rol, ruta);
  $('#vista').innerHTML = '<p class="vacio">Cargando…</p>';
  try {
    $('#vista').innerHTML = await pantalla();
  } catch (e) {
    $('#vista').innerHTML = `<p class="mal">No se pudo mostrar la pantalla: ${e.message}</p>`;
  }
}

addEventListener('hashchange', render);
render();
