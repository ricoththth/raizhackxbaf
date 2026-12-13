import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nivelDeEstado, explicarError, SALDO_ALERTA_XLM, SALDO_BLOQUEO_XLM } from '../red.js';

const sano = { servidor: 'ok', cli: true, cuenta: 'GABC', saldoXLM: 9000 };

test('todo en orden devuelve nivel ok y no bloquea', () => {
  const r = nivelDeEstado(sano);
  assert.equal(r.nivel, 'ok');
  assert.equal(r.bloquea, false);
  assert.match(r.titulo, /Conectado a Stellar/);
});

test('sin respuesta del servidor es un error que bloquea y dice cómo recuperarse', () => {
  for (const entrada of [null, undefined, { servidor: 'caido' }]) {
    const r = nivelDeEstado(entrada);
    assert.equal(r.nivel, 'error');
    assert.equal(r.bloquea, true);
    assert.match(r.detalle, /node web\/prototipo\/server\.js/);
  }
});

test('sin cuenta o sin la herramienta de Stellar bloquea', () => {
  assert.equal(nivelDeEstado({ ...sano, cli: false }).bloquea, true);
  assert.equal(nivelDeEstado({ ...sano, cuenta: null }).nivel, 'error');
});

test('saldo desconocido es una alerta que no bloquea', () => {
  const r = nivelDeEstado({ ...sano, saldoXLM: null });
  assert.equal(r.nivel, 'alerta');
  assert.equal(r.bloquea, false);
});

test('los umbrales de saldo separan ok, alerta y bloqueo', () => {
  assert.equal(nivelDeEstado({ ...sano, saldoXLM: SALDO_ALERTA_XLM }).nivel, 'ok');
  assert.equal(nivelDeEstado({ ...sano, saldoXLM: SALDO_ALERTA_XLM - 0.1 }).nivel, 'alerta');
  const bajo = nivelDeEstado({ ...sano, saldoXLM: SALDO_BLOQUEO_XLM - 0.1 });
  assert.equal(bajo.nivel, 'error');
  assert.equal(bajo.bloquea, true);
});

test('los códigos del contrato se explican con una acción a seguir', () => {
  const r = explicarError('transaction simulation failed: HostError: Error(Contract, #8)');
  assert.match(r.titulo, /más de lo que hay en inventario/);
  assert.ok(r.detalle.length > 0);
  assert.match(explicarError('Error(Contract, #9)').titulo, /cambió en la red/);
  assert.match(explicarError('Error(Contract, #3)').titulo, /ya estaba registrado/);
});

test('un código desconocido cae en el mensaje genérico, sin mostrar el código', () => {
  const r = explicarError('Error(Contract, #77)');
  assert.match(r.titulo, /problema inesperado/);
  assert.ok(!r.titulo.includes('77') && !r.detalle.includes('77'));
});

test('los fallos de conexión y de tiempo se traducen', () => {
  assert.match(explicarError('Failed to fetch').titulo, /conexión con el servidor/);
  assert.match(explicarError('request timed out').titulo, /tardó demasiado/);
  assert.match(explicarError('tx_insufficient_balance').titulo, /saldo suficiente/);
});

test('los errores de validación conservan el detalle para corregirlos', () => {
  const r = explicarError('Recibo inválido: items debe tener al menos un ítem');
  assert.equal(r.titulo, 'Hay datos que corregir');
  assert.match(r.detalle, /items debe tener/);
});

test('explicarError tolera entradas vacías', () => {
  assert.match(explicarError(undefined).titulo, /problema inesperado/);
  assert.match(explicarError('').titulo, /problema inesperado/);
});
