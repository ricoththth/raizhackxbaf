import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEST, mensajeDestino, destinoTexto, calcularInventario, faltantes, calcularImpacto, estadoActual } from '../dominio.js';

// Aporte mínimo: solo los campos que usa el dominio (sin hashes).
function aporte(items, eventos) {
  return { recibo: { items }, eventos };
}
const pasosDe = (tipo, destino, beneficiarios, items) =>
  items.map((it, i) => ({ tipo, destino, beneficiarios, item: i, cantidad: it.cantidad }));

const items = [{ tipo: 'mercado', cantidad: 3, unidad: 'bolsas' }, { tipo: 'juguete', cantidad: 2, unidad: 'unidades' }];
const recibido = { tipo: 'recibido', pasos: [] };
const inventario = { tipo: 'en_inventario', destino: 'ninguno', beneficiarios: 0, pasos: pasosDe('en_inventario', 'ninguno', 0, items) };
const interno = { tipo: 'uso_interno', destino: 'alimentacion', beneficiarios: 60, pasos: pasosDe('uso_interno', 'alimentacion', 60, items) };
const directo = { tipo: 'entregado', destino: 'un_nino', beneficiarios: 1, pasos: pasosDe('entregado', 'un_nino', 1, items) };

test('el mensaje de alimentación habla del número de niños, sin nombres', () => {
  const m = mensajeDestino(aporte(items, [recibido, inventario, interno]));
  assert.match(m, /alimentación de 60 niños/);
  assert.match(m, /regar con amor este árbol/);
});

test('el plural de niños se ajusta a uno', () => {
  const uno = { ...interno, beneficiarios: 1 };
  assert.match(mensajeDestino(aporte(items, [recibido, inventario, uno])), /de 1 niño de la fundación/);
});

test('la entrega directa nombra lo recibido y no a la persona', () => {
  const m = mensajeDestino(aporte(items, [recibido, inventario, directo]));
  assert.match(m, /Hoy un niño recibió 3 bolsas de mercado, 2 unidades de juguete/);
});

test('sin destino final el mensaje es de espera o de gracias', () => {
  assert.match(mensajeDestino(aporte(items, [recibido])), /Gracias por regar con amor/);
  assert.match(mensajeDestino(aporte(items, [recibido, inventario])), /pronto sabrás a quién beneficia/);
});

test('destinoTexto incluye el número de beneficiarios y la bodega', () => {
  assert.equal(destinoTexto(interno), 'Alimentación diaria de los niños · 60 beneficiarios');
  assert.equal(destinoTexto(directo), 'Un niño · 1 beneficiario');
  assert.equal(destinoTexto(inventario), 'En la bodega de la fundación');
  assert.equal(destinoTexto(recibido), '');
});

test('todos los destinos del grupo interno o directo tienen mensaje', () => {
  for (const [clave, d] of Object.entries(DEST)) {
    assert.ok(['interno', 'directo'].includes(d.grupo), clave);
    assert.equal(typeof d.msg(2, 'x'), 'string');
  }
});

test('el inventario separa lo recibido, lo disponible y lo entregado', () => {
  const inv = calcularInventario([
    aporte(items, [recibido, inventario, interno]),
    aporte([{ tipo: 'mercado', cantidad: 4, unidad: 'bolsas' }], [recibido])
  ]);
  assert.deepEqual(inv.mercado, { recibido: 7, porIngresar: 4, disponible: 0, entregado: 0, interno: 3 });
  assert.deepEqual(inv.juguete, { recibido: 2, porIngresar: 0, disponible: 0, entregado: 0, interno: 2 });
});

test('lo ingresado y sin destino cuenta como disponible', () => {
  const inv = calcularInventario([aporte(items, [recibido, inventario])]);
  assert.equal(inv.mercado.disponible, 3);
});

test('faltantes marca los tipos en el umbral o por debajo, incluso los nunca recibidos', () => {
  const inv = calcularInventario([aporte(items, [recibido, inventario])]);
  const f = faltantes(inv, { mercado: 2 }, 5);
  assert.ok(!f.some(x => x.tipo === 'mercado'));
  assert.ok(f.some(x => x.tipo === 'libros' && x.disponible === 0));
  assert.ok(f.some(x => x.tipo === 'juguete' && x.disponible === 2));
});

test('el impacto suma beneficiarios por destino y cuenta aportes por estado', () => {
  const imp = calcularImpacto([
    aporte(items, [recibido, inventario, interno]),
    aporte(items, [recibido, inventario, directo]),
    aporte(items, [recibido])
  ]);
  assert.equal(imp.beneficiarios, 61);
  assert.deepEqual(imp.porDestino, { alimentacion: 60, un_nino: 1 });
  assert.deepEqual(imp.porEstado, { recibido: 1, en_inventario: 0, entregado: 1, uso_interno: 1 });
  assert.equal(imp.aportes, 3);
});

test('estadoActual devuelve el tipo del último evento', () => {
  assert.equal(estadoActual(aporte(items, [recibido, inventario])), 'en_inventario');
});
