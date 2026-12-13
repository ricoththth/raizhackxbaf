import { test } from 'node:test';
import assert from 'node:assert/strict';
import { intro, rastro, chip, flujo } from '../comun.js';

test('intro escapa el texto y lo pone en un párrafo con su clase', () => {
  assert.equal(intro('Aquí ves <todo>'), '<p class="intro">Aquí ves &lt;todo&gt;</p>');
});

test('el avance de un aporte recién recibido está en la primera parada', () => {
  const html = rastro('recibido');
  assert.match(html, /<li class="actual" aria-current="step">Recibido<\/li>/);
  assert.match(html, /<li class="">En inventario<\/li>/);
  assert.match(html, /aria-label="Avance del aporte: Recibido"/);
});

test('en inventario, lo recibido queda hecho y el inventario es la parada actual', () => {
  const html = rastro('en_inventario');
  assert.match(html, /<li class="hecho">Recibido<\/li>/);
  assert.match(html, /<li class="actual" aria-current="step">En inventario<\/li>/);
});

test('con destino final, las dos primeras paradas están hechas, venga el destino de donde venga', () => {
  for (const estado of ['entregado', 'uso_interno']) {
    const html = rastro(estado);
    assert.equal((html.match(/class="hecho"/g) || []).length, 2, estado);
    assert.match(html, /<li class="actual" aria-current="step">Con destino<\/li>/);
  }
});

test('un estado desconocido no rompe: se muestra como recién recibido', () => {
  assert.match(rastro('inventado'), /aria-label="Avance del aporte: Recibido"/);
});

test('chip pone un símbolo para que el significado no dependa solo del color', () => {
  assert.equal(chip('Suficiente', 'ok'), '<span class="chip ok">✔ Suficiente</span>');
  assert.equal(chip('Hace falta', 'alerta'), '<span class="chip alerta">! Hace falta</span>');
  assert.equal(chip('Nuevo'), '<span class="chip neutro">Nuevo</span>');
});

test('chip escapa el texto', () => {
  assert.match(chip('<b>x</b>'), /&lt;b&gt;x&lt;\/b&gt;/);
});

test('flujo numera los pasos y escapa su contenido', () => {
  const html = flujo([{ titulo: 'Llega', detalle: 'una <donación>' }, { titulo: 'Se guarda', detalle: 'en bodega' }]);
  assert.match(html, /<b aria-hidden="true">1<\/b>/);
  assert.match(html, /<b aria-hidden="true">2<\/b>/);
  assert.match(html, /una &lt;donación&gt;/);
  assert.equal((html.match(/<li>/g) || []).length, 2);
});
