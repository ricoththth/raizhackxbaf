// Piezas de HTML y utilidades que comparten todas las pantallas.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = iso => new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
export const txUrl = tx => `https://stellar.expert/explorer/testnet/tx/${tx}`;
export const urlDonante = id => `${location.origin}/app/#/donante/${id}`;
export const resumenItems = a => a.recibo.items.map(i => `${i.cantidad} ${esc(i.unidad)} de ${esc(i.tipo)}`).join(', ');

export const enlace = (href, texto, clase = '') => `<a class="boton ${clase}" href="${href}">${esc(texto)}</a>`;
export const nota = texto => `<div class="nota">${esc(texto)}</div>`;

// Indicador de pasos de un asistente: el actual resaltado y los anteriores marcados como hechos.
export function indicadorPasos(actual, etiquetas) {
  const items = etiquetas.map((e, i) => {
    const clase = i + 1 === actual ? 'on' : i + 1 < actual ? 'hecho' : '';
    return `<li class="${clase}">${i + 1}. ${esc(e)}</li>`;
  });
  return `<ol class="pasos">${items.join('')}</ol>`;
}

// QR SIMULADO: parece un QR pero no codifica nada. En el producto real será un QR de verdad.
export function qrSvg(hash) {
  const N = 21, c = 6;
  const esquinas = [[0, 0], [0, N - 7], [N - 7, 0]];
  const enBuscador = (i, j) => esquinas.some(([a, b]) => i >= a && i < a + 7 && j >= b && j < b + 7);
  const buscadorOn = (i, j) => esquinas.some(([a, b]) => {
    const x = i - a, y = j - b;
    if (x < 0 || y < 0 || x > 6 || y > 6) return false;
    return x === 0 || y === 0 || x === 6 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
  });
  let celdas = '';
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const on = enBuscador(i, j) ? buscadorOn(i, j) : (parseInt(hash[(i * N + j) % 64], 16) >> ((i * j) % 4)) & 1;
      if (on) celdas += `<rect x="${j * c}" y="${i * c}" width="${c}" height="${c}"/>`;
    }
  }
  return `<svg viewBox="0 0 ${N * c} ${N * c}" width="170" height="170" role="img" aria-label="Código QR simulado"
    style="background:#fff;border:6px solid #fff;outline:2px solid #666">${celdas}</svg>`;
}

/* ---------- Lectura rápida: cada pantalla dice para qué sirve y en qué paso va el aporte ---------- */

// Frase corta bajo el título: para qué sirve la pantalla y qué hacer ahora.
export const intro = texto => `<p class="intro">${esc(texto)}</p>`;

// Avance de un aporte en tres paradas: Recibido → En inventario → Con destino.
const PARADAS = ['Recibido', 'En inventario', 'Con destino'];
const PARADA_DE = { recibido: 0, en_inventario: 1, entregado: 2, uso_interno: 2 };
export function rastro(estado) {
  const actual = PARADA_DE[estado] ?? 0;
  const paradas = PARADAS.map((nombre, i) => {
    const clase = i < actual ? 'hecho' : i === actual ? 'actual' : '';
    return `<li class="${clase}"${i === actual ? ' aria-current="step"' : ''}>${nombre}</li>`;
  });
  return `<ol class="rastro" aria-label="Avance del aporte: ${PARADAS[actual]}">${paradas.join('')}</ol>`;
}

// Etiqueta corta con símbolo, para que el significado no dependa solo del color.
const SIMBOLOS = { ok: '✔ ', alerta: '! ', neutro: '' };
export const chip = (texto, tipo = 'neutro') => `<span class="chip ${tipo}">${SIMBOLOS[tipo] ?? ''}${esc(texto)}</span>`;

// Lista numerada de pasos: [{ titulo, detalle }].
export const flujo = pasos => `<ol class="flujo">${pasos.map((p, i) =>
  `<li><b aria-hidden="true">${i + 1}</b><span><strong>${esc(p.titulo)}</strong><br>${esc(p.detalle)}</span></li>`).join('')}</ol>`;
