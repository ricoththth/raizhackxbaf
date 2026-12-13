import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// datos.js usa localStorage y sessionStorage del navegador: aquí se reemplazan por almacenes en memoria.
class Almacen {
  #valores = new Map();
  getItem(clave) { return this.#valores.has(clave) ? this.#valores.get(clave) : null; }
  setItem(clave, valor) { this.#valores.set(clave, String(valor)); }
  removeItem(clave) { this.#valores.delete(clave); }
  clear() { this.#valores.clear(); }
}
globalThis.localStorage = new Almacen();
globalThis.sessionStorage = new Almacen();
const datos = await import('../datos.js');

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

const aporte = id => ({ recibo: { id, items: [] }, eventos: [] });

test('sin datos guardados no hay aportes', () => {
  assert.deepEqual(datos.cargarAportes(), []);
  assert.equal(datos.buscarAporte('x'), undefined);
});

test('los aportes guardados se recuperan y se buscan por id', () => {
  datos.guardarAportes([aporte('a'), aporte('b')]);
  assert.equal(datos.cargarAportes().length, 2);
  assert.equal(datos.buscarAporte('b').recibo.id, 'b');
  assert.equal(datos.buscarAporte('zzz'), undefined);
});

test('los aportes viven en localStorage con la misma clave que el prototipo de una pantalla', () => {
  datos.guardarAportes([aporte('a')]);
  assert.ok(localStorage.getItem('aportes_v3'));
  assert.equal(sessionStorage.getItem('aportes_v3'), null);
});

test('el borrador nuevo parte con un ítem y sin permiso de aviso', () => {
  const b = datos.leerBorrador();
  assert.equal(b.items.length, 1);
  assert.equal(b.avisar, false);
  assert.equal(b.alias, '');
});

test('cada borrador por defecto es independiente: cambiar uno no contamina al siguiente', () => {
  const primero = datos.leerBorrador();
  primero.items.push({ tipo: 'otro', cantidad: 9, unidad: 'x' });
  assert.equal(datos.leerBorrador().items.length, 1);
});

test('el borrador guardado se recupera y borrarlo vuelve al inicial', () => {
  const b = datos.leerBorrador();
  b.alias = 'Familia Pérez';
  datos.guardarBorrador(b);
  assert.equal(datos.leerBorrador().alias, 'Familia Pérez');
  datos.borrarBorrador();
  assert.equal(datos.leerBorrador().alias, '');
});

test('el borrador vive en sessionStorage: no sobrevive entre sesiones ni mezcla con los aportes', () => {
  datos.guardarBorrador({ ...datos.leerBorrador(), alias: 'X' });
  assert.ok(sessionStorage.getItem('borrador'));
  assert.equal(localStorage.getItem('borrador'), null);
});

test('la asignación por defecto es alimentación con 1 beneficiario y se puede guardar y borrar', () => {
  const a = datos.leerAsignacion();
  assert.deepEqual(a, { ids: [], destino: 'alimentacion', beneficiarios: 1 });
  datos.guardarAsignacion({ ids: ['a'], destino: 'un_nino', beneficiarios: 1 });
  assert.equal(datos.leerAsignacion().destino, 'un_nino');
  datos.borrarAsignacion();
  assert.deepEqual(datos.leerAsignacion().ids, []);
});

test('los umbrales de alerta empiezan vacíos y se guardan por tipo', () => {
  assert.deepEqual(datos.leerUmbrales(), {});
  datos.guardarUmbrales({ juguete: 2 });
  assert.equal(datos.leerUmbrales().juguete, 2);
});
