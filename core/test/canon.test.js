import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canon } from '../canon.js';

test('el orden de las claves no cambia el resultado', () => {
  assert.equal(canon({ b: 1, a: 2 }), canon({ a: 2, b: 1 }));
  assert.equal(canon({ b: 1, a: 2 }), '{"a":2,"b":1}');
});

test('no deja espacios ni saltos de línea', () => {
  assert.equal(canon({ a: [1, { c: 'x y' }] }), '{"a":[1,{"c":"x y"}]}');
});

test('ignora claves undefined pero conserva null', () => {
  assert.equal(canon({ a: undefined, b: null, c: 0 }), '{"b":null,"c":0}');
});

test('canonicaliza objetos anidados ordenando en todos los niveles', () => {
  const x = { z: { y: 1, x: [{ b: 1, a: 2 }] }, a: true };
  assert.equal(canon(x), '{"a":true,"z":{"x":[{"a":2,"b":1}],"y":1}}');
});

test('los arrays conservan su orden', () => {
  assert.equal(canon([3, 1, 2]), '[3,1,2]');
});

test('rechaza números no finitos', () => {
  assert.throws(() => canon({ a: NaN }), /no finito/);
  assert.throws(() => canon(Infinity), /no finito/);
});

test('rechaza valores no serializables', () => {
  assert.throws(() => canon(undefined), /no serializable/);
  assert.throws(() => canon({ f() {} }), /no serializable/);
});

test('escapa comillas y saltos de línea como JSON y deja pasar unicode', () => {
  assert.equal(canon({ k: 'a"b\né' }), '{"k":"a\\"b\\né"}');
});
