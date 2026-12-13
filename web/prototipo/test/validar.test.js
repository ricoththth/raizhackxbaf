const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validarAporte, validarEvento, origenPermitido, DESTINOS_OK } = require('../validar');

const h = c => c.repeat(64);
const aporte = (o = {}) => ({ recibo_hash: h('a'), cantidades: [3, 20], ...o });
const evento = (o = {}) => ({
  fn: 'mover_a_inventario', recibo_hash: h('a'), hash_previo: h('b'), evento_hash: h('c'), item: 0, cantidad: 3, ...o
});
const entrega = (o = {}) => evento({ fn: 'registrar_entrega', destino: 'un_nino', beneficiarios: 1, ...o });

test('un aporte válido no devuelve problemas', () => {
  assert.equal(validarAporte(aporte()), null);
});

test('el aporte rechaza cuerpos que no son objetos', () => {
  for (const cuerpo of [null, undefined, [], 'texto', 7]) assert.match(validarAporte(cuerpo), /objeto/);
});

test('el aporte exige un hash de 64 hexadecimales en minúscula', () => {
  for (const malo of ['corto', h('A'), h('g'), undefined, 123]) {
    assert.match(validarAporte(aporte({ recibo_hash: malo })), /recibo_hash/);
  }
});

test('el aporte limita cuántos ítems y qué cantidades acepta', () => {
  assert.match(validarAporte(aporte({ cantidades: [] })), /entre 1 y 50/);
  assert.match(validarAporte(aporte({ cantidades: new Array(51).fill(1) })), /entre 1 y 50/);
  assert.equal(validarAporte(aporte({ cantidades: new Array(50).fill(1) })), null);
  for (const malo of [[0], [-1], [1.5], ['3'], [1000001], [NaN]]) {
    assert.match(validarAporte(aporte({ cantidades: malo })), /cantidad/);
  }
});

test('un evento de inventario válido no pide destino', () => {
  const r = validarEvento(evento());
  assert.equal(r.error, null);
  assert.equal(r.conDestino, false);
});

test('entrega y uso interno sí llevan destino', () => {
  assert.deepEqual(validarEvento(entrega()), { error: null, conDestino: true });
  const interno = evento({ fn: 'registrar_uso_interno', destino: 'alimentacion', beneficiarios: 60 });
  assert.deepEqual(validarEvento(interno), { error: null, conDestino: true });
});

test('solo se aceptan las tres funciones del contrato', () => {
  assert.match(validarEvento(evento({ fn: 'inicializar' })).error, /fn/);
  assert.match(validarEvento(evento({ fn: undefined })).error, /fn/);
});

test('los tres hashes del evento se validan por separado', () => {
  assert.match(validarEvento(evento({ recibo_hash: 'x' })).error, /recibo_hash/);
  assert.match(validarEvento(evento({ hash_previo: 'x' })).error, /hash_previo/);
  assert.match(validarEvento(evento({ evento_hash: 'x' })).error, /evento_hash/);
});

test('item y cantidad tienen límites', () => {
  assert.match(validarEvento(evento({ item: -1 })).error, /item/);
  assert.match(validarEvento(evento({ item: 50 })).error, /item/);
  assert.match(validarEvento(evento({ cantidad: 0 })).error, /cantidad/);
  assert.equal(validarEvento(evento({ item: 49, cantidad: 1000000 })).error, null);
});

test('el destino debe ser una categoría genérica: un nombre propio se rechaza (ADR 0003)', () => {
  assert.match(validarEvento(entrega({ destino: 'Mateo' })).error, /destino/);
  assert.match(validarEvento(entrega({ destino: undefined })).error, /destino/);
  for (const d of DESTINOS_OK) assert.equal(validarEvento(entrega({ destino: d })).error, null);
});

test('los beneficiarios son un número, no una lista de personas', () => {
  assert.match(validarEvento(entrega({ beneficiarios: ['Ana'] })).error, /beneficiarios/);
  assert.match(validarEvento(entrega({ beneficiarios: -1 })).error, /beneficiarios/);
  assert.equal(validarEvento(entrega({ beneficiarios: 0 })).error, null);
});

test('un evento de inventario ignora destino y beneficiarios', () => {
  assert.equal(validarEvento(evento({ destino: 'Mateo', beneficiarios: 'x' })).error, null);
});

test('el evento rechaza cuerpos que no son objetos', () => {
  for (const cuerpo of [null, [], 'x']) assert.match(validarEvento(cuerpo).error, /objeto/);
});

test('el origen solo se acepta si es esta misma página o no viene', () => {
  assert.equal(origenPermitido(undefined, 5173), true);
  assert.equal(origenPermitido('http://localhost:5173', 5173), true);
  assert.equal(origenPermitido('http://127.0.0.1:5173', 5173), true);
  assert.equal(origenPermitido('http://localhost:9999', 5173), false);
  assert.equal(origenPermitido('https://malicioso.example', 5173), false);
  assert.equal(origenPermitido('http://localhost:5173.malicioso.example', 5173), false);
});
