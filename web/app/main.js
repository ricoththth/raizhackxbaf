// Arranque de la aplicación: dibuja la barra de roles, el menú del rol y la pantalla de la ruta actual.
// acciones.js registra los oyentes de botones y campos; aquí solo se importa.
import { resolver, ROLES, MENU } from './router.js';
import { esc } from './comun.js';
import { tomarMensaje } from './ui.js';
import { iniciarEstado } from './estado-red.js';
import './acciones.js';

const $ = selector => document.querySelector(selector);

function pintarNavegacion(rol, ruta) {
  $('#roles').innerHTML = Object.entries(ROLES)
    .map(([clave, r]) => `<a href="${r.inicio}" class="${clave === rol ? 'on' : ''}" ${clave === rol ? 'aria-current="true"' : ''}>${r.nombre}</a>`).join('');
  const enlaces = MENU[rol].map(([href, texto]) => {
    const activo = ruta.startsWith(href.slice(1).replace(/\/\d$/, ''));
    return `<a href="${href}" class="${activo ? 'on' : ''}" ${activo ? 'aria-current="page"' : ''}>${texto}</a>`;
  });
  // Siempre hay una salida clara al inicio; en el inicio mismo no hay menú lateral.
  $('#menu').innerHTML = enlaces.length ? `<a class="volver" href="#/">← Inicio</a>${enlaces.join('')}` : '';
  document.body.classList.toggle('sin-menu', enlaces.length === 0);
}

export async function render() {
  const ruta = location.hash.slice(1) || '/';
  const { rol, pantalla } = resolver(ruta);
  pintarNavegacion(rol, ruta);
  const mensaje = tomarMensaje(); // un aviso de una sola vez, por ejemplo la notificación simulada al donante
  $('#vista').innerHTML = '<p class="vacio" role="status">Cargando…</p>';
  try {
    $('#vista').innerHTML = mensaje + await pantalla();
  } catch (e) {
    $('#vista').innerHTML = `${mensaje}<p class="mal">No se pudo mostrar la pantalla: ${esc(e.message)}</p>`;
  }
  document.title = `${$('#vista h1')?.textContent || 'Inicio'} · Aporte en especie verificable`;
}

addEventListener('hashchange', render);
iniciarEstado();
render();
