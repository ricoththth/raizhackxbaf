import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarRecibo, validarPaso } from '../validar.js';

const recibo = () => ({
  version: 0, id: '11111111-1111-4111-8111-111111111111', fecha: '2026-12-13T20:00:00.000Z',
  fundacion: { nombre: 'Fundación de prueba' },
  items: [{ tipo: 'mercado', cantidad: 3, unidad: 'bolsas' }], salt: '00'.repeat(16)
});
const paso = (o = {}) => ({
  tipo: 'uso_interno', fecha: '2026-12-13T21:00:00.000Z', destino: 'alimentacion',
  beneficiarios: 60, item: 0, cantidad: 3, prev: 'aa'.repeat(32), ...o
});

test('un recibo válido no devuelve errores', () => {
  assert.deepEqual(validarRecibo(recibo()), []);
});

test('el recibo exige ítems, salt y cantidades válidas', () => {
  assert.ok(validarRecibo({ ...recibo(), items: [] }).length > 0);
  assert.ok(validarRecibo({ ...recibo(), salt: 'xyz' }).length > 0);
  assert.ok(validarRecibo({ ...recibo(), items: [{ tipo: 'mercado', cantidad: 0, unidad: 'u' }] }).length > 0);
});

test('el recibo rechaza campos desconocidos como el nombre de un niño', () => {
  const errores = validarRecibo({ ...recibo(), nombre_nino: 'Mateo' });
  assert.ok(errores.some(e => e.includes('nombre_nino')));
});

test('los ítems rechazan campos desconocidos', () => {
  const r = recibo(); r.items[0].beneficiario = 'Ana';
  assert.ok(validarRecibo(r).some(e => e.includes('beneficiario')));
});

test('un paso válido de uso interno no devuelve errores', () => {
  assert.deepEqual(validarPaso(paso()), []);
});

test('en_inventario solo admite destino ninguno y 0 beneficiarios', () => {
  assert.deepEqual(validarPaso(paso({ tipo: 'en_inventario', destino: 'ninguno', beneficiarios: 0 })), []);
  assert.ok(validarPaso(paso({ tipo: 'en_inventario', destino: 'alimentacion' })).length > 0);
});

test('el destino debe corresponder al tipo de paso', () => {
  assert.ok(validarPaso(paso({ tipo: 'uso_interno', destino: 'un_nino', beneficiarios: 1 })).length > 0);
  assert.ok(validarPaso(paso({ tipo: 'entregado', destino: 'alimentacion' })).length > 0);
  assert.deepEqual(validarPaso(paso({ tipo: 'entregado', destino: 'una_familia', beneficiarios: 4 })), []);
});

test('un_nino implica exactamente un beneficiario', () => {
  assert.ok(validarPaso(paso({ tipo: 'entregado', destino: 'un_nino', beneficiarios: 2 })).length > 0);
  assert.deepEqual(validarPaso(paso({ tipo: 'entregado', destino: 'un_nino', beneficiarios: 1 })), []);
});

test('el paso rechaza nombres de beneficiarios y hashes mal formados', () => {
  assert.ok(validarPaso({ ...paso(), nombre: 'Mateo' }).some(e => e.includes('nombre')));
  assert.ok(validarPaso(paso({ prev: 'corto' })).length > 0);
});
