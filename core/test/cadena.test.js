import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashRecibo, hashPaso } from '../hash.js';
import { recalcularCadena, compararConContrato } from '../cadena.js';

// Construye un aporte de prueba con inventario y uso interno, igual que lo hace el prototipo.
async function aporteDeEjemplo() {
  const recibo = {
    version: 0, id: '11111111-1111-4111-8111-111111111111', fecha: '2026-12-13T20:00:00.000Z',
    fundacion: { nombre: 'Fundación de prueba' },
    items: [{ tipo: 'mercado', cantidad: 3, unidad: 'bolsas' }, { tipo: 'juguete', cantidad: 2, unidad: 'unidades' }],
    salt: '00'.repeat(16)
  };
  const reciboHash = await hashRecibo(recibo);
  const eventos = [{ tipo: 'recibido', hash: reciboHash, pasos: [] }];
  let prev = reciboHash;
  const agregar = async (tipo, destino, beneficiarios) => {
    const pasos = [];
    for (let i = 0; i < recibo.items.length; i++) {
      const p = { tipo, fecha: '2026-12-13T21:00:00.000Z', destino, beneficiarios, item: i, cantidad: recibo.items[i].cantidad, prev };
      p.hash = await hashPaso(prev, p);
      prev = p.hash;
      pasos.push(p);
    }
    eventos.push({ tipo, pasos });
  };
  await agregar('en_inventario', 'ninguno', 0);
  await agregar('uso_interno', 'alimentacion', 60);
  return { recibo, reciboHash, eventos };
}

test('una cadena íntegra marca todos los eventos como ok', async () => {
  const r = await recalcularCadena(await aporteDeEjemplo());
  assert.deepEqual(r.eventos.map(e => e.ok), [true, true, true]);
});

test('el último hash coincide con el del último paso', async () => {
  const a = await aporteDeEjemplo();
  const r = await recalcularCadena(a);
  assert.equal(r.ultimoHash, a.eventos[2].pasos[1].hash);
});

test('suma las cantidades por ítem y por estado', async () => {
  const r = await recalcularCadena(await aporteDeEjemplo());
  assert.deepEqual(r.sumas, [
    { en_inventario: 3, entregada: 0, uso_interno: 3 },
    { en_inventario: 2, entregada: 0, uso_interno: 2 }
  ]);
});

test('alterar el recibo invalida el evento "recibido"', async () => {
  const a = await aporteDeEjemplo();
  a.recibo.items[0].cantidad = 4;
  const r = await recalcularCadena(a);
  assert.equal(r.eventos[0].ok, false);
});

test('alterar un paso invalida solo el evento al que pertenece', async () => {
  const a = await aporteDeEjemplo();
  a.eventos[1].pasos[0].cantidad = 99;
  const r = await recalcularCadena(a);
  assert.deepEqual(r.eventos.map(e => e.ok), [true, false, true]);
});

test('romper el enlace con el paso anterior se detecta', async () => {
  const a = await aporteDeEjemplo();
  a.eventos[2].pasos[0].prev = 'ff'.repeat(32);
  const r = await recalcularCadena(a);
  assert.equal(r.eventos[2].ok, false);
});

// Lo que devolvería el contrato para el aporte de ejemplo (3 bolsas y 2 juguetes, todo a uso interno).
async function contratoDe(aporte) {
  const r = await recalcularCadena(aporte);
  const items = aporte.recibo.items;
  return {
    local: { ultimoHash: r.ultimoHash, sumas: r.sumas, items },
    contrato: {
      ultimo_hash: r.ultimoHash,
      items: items.map((it, i) => ({ recibida: it.cantidad, en_inventario: r.sumas[i].en_inventario, entregada: 0, uso_interno: r.sumas[i].uso_interno }))
    }
  };
}

test('compararConContrato acepta lo que coincide con la red', async () => {
  const { local, contrato } = await contratoDe(await aporteDeEjemplo());
  assert.deepEqual(compararConContrato(contrato, local), { ok: true, motivo: '' });
});

test('compararConContrato avisa si el aporte no existe en la red', async () => {
  const { local } = await contratoDe(await aporteDeEjemplo());
  const r = compararConContrato(null, local);
  assert.equal(r.ok, false);
  assert.match(r.motivo, /no existe en la red/);
});

test('compararConContrato detecta un último hash distinto', async () => {
  const { local, contrato } = await contratoDe(await aporteDeEjemplo());
  const r = compararConContrato({ ...contrato, ultimo_hash: 'ff'.repeat(32) }, local);
  assert.equal(r.ok, false);
  assert.match(r.motivo, /último hash/);
});

test('compararConContrato detecta cantidades distintas en un ítem', async () => {
  const { local, contrato } = await contratoDe(await aporteDeEjemplo());
  contrato.items[1].uso_interno += 1;
  const r = compararConContrato(contrato, local);
  assert.equal(r.ok, false);
  assert.match(r.motivo, /cantidades/);
});

test('compararConContrato detecta distinto número de ítems', async () => {
  const { local, contrato } = await contratoDe(await aporteDeEjemplo());
  const r = compararConContrato({ ...contrato, items: contrato.items.slice(0, 1) }, local);
  assert.equal(r.ok, false);
});
