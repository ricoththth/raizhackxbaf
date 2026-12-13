import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sha256Hex, hashRecibo, hashPaso, ultimoHash } from '../hash.js';

const recibo = {
  version: 0, id: '11111111-1111-4111-8111-111111111111', fecha: '2026-12-13T20:00:00.000Z',
  fundacion: { nombre: 'Fundación de prueba' },
  items: [{ tipo: 'mercado', cantidad: 3, unidad: 'bolsas' }], salt: '00'.repeat(16)
};
const paso = { tipo: 'en_inventario', fecha: '2026-12-13T21:00:00.000Z', destino: 'ninguno', beneficiarios: 0, item: 0, cantidad: 3 };

test('sha256Hex coincide con el vector conocido de "abc"', async () => {
  assert.equal(await sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('el hash tiene 64 caracteres hexadecimales', async () => {
  assert.match(await hashRecibo(recibo), /^[0-9a-f]{64}$/);
});

test('hashRecibo no depende del orden de las claves', async () => {
  const otro = { salt: recibo.salt, items: recibo.items, fundacion: recibo.fundacion, fecha: recibo.fecha, id: recibo.id, version: 0 };
  assert.equal(await hashRecibo(otro), await hashRecibo(recibo));
});

test('hashRecibo cambia si cambia cualquier dato', async () => {
  const base = await hashRecibo(recibo);
  assert.notEqual(await hashRecibo({ ...recibo, items: [{ ...recibo.items[0], cantidad: 4 }] }), base);
  assert.notEqual(await hashRecibo({ ...recibo, salt: '01'.repeat(16) }), base);
});

test('hashPaso encadena: cambiar prev o un campo cambia el hash', async () => {
  const a = await hashPaso('aa'.repeat(32), paso);
  assert.notEqual(await hashPaso('bb'.repeat(32), paso), a);
  assert.notEqual(await hashPaso('aa'.repeat(32), { ...paso, cantidad: 2 }), a);
  assert.notEqual(await hashPaso('aa'.repeat(32), { ...paso, beneficiarios: 1 }), a);
});

test('hashPaso ignora campos que no viajan al contrato', async () => {
  const a = await hashPaso('aa'.repeat(32), paso);
  assert.equal(await hashPaso('aa'.repeat(32), { ...paso, tx: 'x', hash: 'y' }), a);
});

test('ultimoHash devuelve el hash del recibo sin pasos y el del último paso con pasos', () => {
  const sinPasos = { reciboHash: 'r'.repeat(64), eventos: [{ tipo: 'recibido', pasos: [] }] };
  assert.equal(ultimoHash(sinPasos), 'r'.repeat(64));
  const conPasos = { reciboHash: 'r'.repeat(64), eventos: [
    { tipo: 'recibido', pasos: [] },
    { tipo: 'en_inventario', pasos: [{ hash: '1'.repeat(64) }, { hash: '2'.repeat(64) }] }
  ] };
  assert.equal(ultimoHash(conPasos), '2'.repeat(64));
});
