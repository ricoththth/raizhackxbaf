// Pantallas de Administración: inventario, asistente de asignar destino e impacto.
import { cargarAportes, leerUmbrales, leerAsignacion, buscarAporte } from '../datos.js';
import {
  DEST, estadoActual, mensajeDestino, calcularInventario, faltantes, calcularImpacto, TIPOS_ITEM
} from '/core/dominio.js';
import { esc, fmt, enlace, nota, indicadorPasos, resumenItems, intro, chip } from '../comun.js';

const ETAPAS = ['Aportes', 'Destino', 'Confirmar'];
const AYUDA = [
  'Aquí aparecen los aportes que ya están en inventario. Marca los que se van a destinar juntos al mismo fin.',
  '"Se queda en la fundación" es para lo que usa la fundación misma (comida diaria, actividades). "Va directo a beneficiarios" es para lo que se entrega a niños o a una familia. Solo se registra cuántos son, nunca sus nombres.',
  'Este es el último paso: al firmar se escribe en Stellar y no se puede deshacer. El mensaje de abajo es el que verá el donante.'
];

export function inventario() {
  const inv = calcularInventario(cargarAportes());
  const um = leerUmbrales();
  const tipos = [...new Set([...TIPOS_ITEM, ...Object.keys(inv)])];
  const faltan = faltantes(inv, um).map(f => f.tipo);
  // Una tarjeta por tipo: la cifra que importa (cuánto hay disponible), si alcanza, y el detalle en una línea.
  const tarjetas = tipos.map(t => {
    const r = inv[t] || { recibido: 0, porIngresar: 0, disponible: 0, entregado: 0, interno: 0 };
    const umbral = um[t] ?? 5;
    const falta = r.disponible <= umbral;
    const sinAnotar = r.porIngresar ? ` · Sin anotar ${r.porIngresar}` : '';
    return `<div class="inv-tarjeta ${falta ? 'falta' : ''}">
      <h3>${esc(t)}</h3>
      <div class="inv-cifra"><b>${r.disponible}</b><span>disponibles</span></div>
      ${chip(falta ? 'Hace falta' : 'Suficiente', falta ? 'alerta' : 'ok')}
      <p class="inv-detalle">Recibidos ${r.recibido} · Entregados ${r.entregado} · Uso interno ${r.interno}${sinAnotar}</p>
      <label class="inv-umbral">Avisar cuando queden
        <input type="number" min="0" data-umbral="${esc(t)}" value="${umbral}"> o menos</label></div>`;
  }).join('');
  return `<h1>Inventario</h1>
    ${intro('Lo que la fundación tiene guardado, por tipo de cosa. "Disponibles" es lo que ya está en el inventario y todavía no tiene destino.')}
    <div class="caja"><h3>Lo que hace falta</h3>
      ${faltan.length ? `<p>${faltan.map(f => chip(f, 'alerta')).join(' ')}</p>` : '<p class="vacio">Por ahora no falta nada.</p>'}</div>
    <div class="inv-grid">${tarjetas}</div>
    <details class="ayuda"><summary>¿Cómo se cuentan las cantidades?</summary>
      <p>Se suman las cantidades de cada tipo sin distinguir la unidad (bolsas, kits, unidades). En el producto real se leerán del contrato en Stellar.</p></details>
    <div class="acciones">${enlace('#/admin/asignar/1', 'Decidir destino de lo que hay', 'principal')}</div>`;
}

export function asignarPaso(paso) {
  const s = leerAsignacion();
  const cuerpo = [asignar1, asignar2, asignar3][paso - 1](s);
  const atras = paso > 1 ? enlace(`#/admin/asignar/${paso - 1}`, 'Atrás') : enlace('#/admin/inventario', 'Cancelar');
  const siguiente = paso < 3
    ? `<button class="principal" data-accion="siguiente-asignar" data-paso="${paso}">Siguiente</button>`
    : `<button class="principal" data-accion="asignar">Firmar y registrar</button>`;
  return `<h1>Asignar destino</h1>
    ${intro('Decide a dónde va lo que ya está en el inventario. Son tres pasos y al final verás el mensaje que recibirá el donante.')}
    ${indicadorPasos(paso, ETAPAS)}
    <div class="caja">${cuerpo}</div><div class="acciones">${atras}${siguiente}</div>
    <details class="ayuda"><summary>¿Necesitas ayuda con este paso?</summary><p>${esc(AYUDA[paso - 1])}</p></details>`;
}

function asignar1(s) {
  const listos = cargarAportes().filter(a => estadoActual(a) === 'en_inventario');
  if (!listos.length) return `<h2>Aportes en inventario</h2><p class="vacio">No hay aportes en inventario para asignar.</p>`;
  return `<h2>¿Qué aportes se van a destinar?</h2>` + listos.map(a => `
    <label class="opcion ${s.ids.includes(a.recibo.id) ? 'on' : ''}">
      <input type="checkbox" data-sel="${a.recibo.id}" ${s.ids.includes(a.recibo.id) ? 'checked' : ''}>
      <span>${resumenItems(a)}<br><span class="mono">${fmt(a.recibo.fecha)}</span></span></label>`).join('');
}

function asignar2(s) {
  const grupo = g => Object.entries(DEST).filter(([, d]) => d.grupo === g).map(([k, d]) => `
    <label class="opcion ${s.destino === k ? 'on' : ''}"><input type="radio" name="destino" data-destino="${k}" ${s.destino === k ? 'checked' : ''}>
      <span>${esc(d.texto)}</span></label>`).join('');
  return `<h2>¿Para qué es?</h2>
    <h3>Se queda en la fundación</h3>${grupo('interno')}
    <h3>Va directo a beneficiarios</h3>${grupo('directo')}
    <label for="ben">¿A cuántos niños o personas beneficia?</label>
    <input id="ben" type="number" min="1" data-campo-asignar="beneficiarios" value="${s.beneficiarios}" style="width:120px">
    ${nota('Solo se registra un número. Nunca nombres de niños ni de familias.')}`;
}

function asignar3(s) {
  const aportes = s.ids.map(buscarAporte).filter(Boolean);
  const d = DEST[s.destino];
  const n = d && s.destino === 'un_nino' ? 1 : s.beneficiarios;
  const ejemplo = aportes[0]
    ? mensajeDestino({ ...aportes[0], eventos: [...aportes[0].eventos, { tipo: d.grupo === 'interno' ? 'uso_interno' : 'entregado', destino: s.destino, beneficiarios: n }] })
    : '';
  return `<h2>Confirma antes de firmar</h2>
    <p><b>Aportes:</b> ${aportes.length ? aportes.map(resumenItems).map(x => `<br>• ${x}`).join('') : '<span class="vacio">ninguno</span>'}</p>
    <p><b>Destino:</b> ${esc(d?.texto)} · ${n} ${n === 1 ? 'beneficiario' : 'beneficiarios'}</p>
    <p><b>Mensaje que recibirá el donante:</b></p><p class="mensaje">${esc(ejemplo)}</p>
    ${nota('Al firmar se escribe en la cadena y no se puede deshacer.')}`;
}

export function impacto() {
  const imp = calcularImpacto(cargarAportes());
  const max = Math.max(1, ...Object.values(imp.porDestino));
  const barras = Object.entries(imp.porDestino).map(([k, n]) => `
    <div class="barra-dato"><span style="width:200px">${esc(DEST[k]?.texto || k)}</span>
      <div class="relleno" style="width:${Math.round((n / max) * 220)}px"></div><b>${n}</b></div>`).join('');
  return `<h1>Impacto</h1>
    ${intro('A cuántas personas llegó lo donado y en qué se usó. Son solo números: nunca se muestran nombres.')}
    <div class="tarjetas">
      <div class="tarjeta"><b>${imp.beneficiarios}</b><span>personas alcanzadas</span></div>
      <div class="tarjeta"><b>${imp.aportes}</b><span>aportes registrados</span></div>
      <div class="tarjeta"><b>${imp.porEstado.entregado + imp.porEstado.uso_interno}</b><span>aportes ya con destino</span></div>
    </div>
    <div class="caja"><h3>Personas alcanzadas, según el destino</h3>${barras || '<p class="vacio">Aún no hay destinos registrados. Decide el destino de un aporte para verlo aquí.</p>'}</div>
    <div class="caja"><h3>Dónde está cada aporte</h3>
      <p>${chip(`Sin anotar: ${imp.porEstado.recibido}`)} ${chip(`En inventario: ${imp.porEstado.en_inventario}`)}
      ${chip(`Entregados: ${imp.porEstado.entregado}`)} ${chip(`Uso interno: ${imp.porEstado.uso_interno}`)}</p></div>`;
}
