import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc, txUrl, urlDonante, resumenItems, enlace, nota, indicadorPasos, qrSvg } from '../comun.js';

test('esc neutraliza el HTML para que lo escrito por una persona no rompa la pantalla', () => {
  assert.equal(esc('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  assert.equal(esc(`Pérez & "Hijos" 'S.A.'`), 'Pérez &amp; &quot;Hijos&quot; &#39;S.A.&#39;');
});

test('esc tolera valores vacíos y números', () => {
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
  assert.equal(esc(42), '42');
});

test('txUrl apunta al explorador de testnet', () => {
  assert.equal(txUrl('ab12'), 'https://stellar.expert/explorer/testnet/tx/ab12');
});

test('urlDonante arma el enlace que va dentro del QR', () => {
  globalThis.location = { origin: 'http://localhost:5173' };
  assert.equal(urlDonante('abc'), 'http://localhost:5173/app/#/donante/abc');
});

test('resumenItems describe los ítems y escapa su contenido', () => {
  const aporte = { recibo: { items: [{ cantidad: 3, unidad: 'bolsas', tipo: 'mercado' }, { cantidad: 1, unidad: '<b>x</b>', tipo: 'otro' }] } };
  assert.equal(resumenItems(aporte), '3 bolsas de mercado, 1 &lt;b&gt;x&lt;/b&gt; de otro');
});

test('enlace y nota escapan el texto', () => {
  assert.equal(enlace('#/a', 'Ir <ya>', 'principal'), '<a class="boton principal" href="#/a">Ir &lt;ya&gt;</a>');
  assert.equal(nota('A & B'), '<div class="nota">A &amp; B</div>');
});

test('indicadorPasos marca el paso actual y los anteriores', () => {
  const html = indicadorPasos(2, ['Donante', 'Ítems', 'Revisión']);
  assert.match(html, /<li class="hecho">1\. Donante<\/li>/);
  assert.match(html, /<li class="on">2\. Ítems<\/li>/);
  assert.match(html, /<li class="">3\. Revisión<\/li>/);
});

const HASH = 'ba52f531ee0cb718ff92a1b2c3d4e5f60718293a4b5c6d7e8f9011223344556677'.slice(0, 64);

test('el QR simulado es determinista: el mismo hash da el mismo dibujo', () => {
  assert.equal(qrSvg(HASH), qrSvg(HASH));
});

test('el QR simulado cambia cuando cambia el hash', () => {
  assert.notEqual(qrSvg(HASH), qrSvg('0'.repeat(64)));
});

test('el QR simulado incluye los tres buscadores de las esquinas y su texto accesible', () => {
  const svg = qrSvg(HASH);
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="Código QR simulado"/);
  // esquinas superior izquierda, superior derecha e inferior izquierda (celdas de 6 px en una cuadrícula de 21)
  for (const rect of ['x="0" y="0"', 'x="90" y="0"', 'x="0" y="90"']) assert.ok(svg.includes(`<rect ${rect}`), rect);
  const celdas = (svg.match(/<rect /g) || []).length;
  assert.ok(celdas > 60 && celdas < 441, `celdas: ${celdas}`);
});
