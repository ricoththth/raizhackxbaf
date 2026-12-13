// Prueba de punta a punta en testnet: registra un aporte, lo pasa a inventario, lo destina y lo verifica.
// También comprueba que alterar el recibo hace fallar la verificación y que el contrato rechaza lo imposible.
//
// Requiere el servidor encendido:  node web/prototipo/server.js
// Uso:                             node scripts/e2e-testnet.mjs [http://localhost:5173]
// Cada corrida hace unas 7 transacciones reales en testnet (tarda ~1 minuto) y sale con código 1 si algo falla.
import { crearCliente } from './lib/flujo.mjs';

const base = process.argv[2] || 'http://localhost:5173';
const f = crearCliente(base);
let fallos = 0;

function comprobar(nombre, condicion, detalle = '') {
  console.log(`${condicion ? '✔' : '✘'} ${nombre}${!condicion && detalle ? ` — ${detalle}` : ''}`);
  if (!condicion) fallos++;
}

try {
  const estado = await f.estado();
  comprobar('el servidor responde y tiene cuenta de la fundación', estado.servidor === 'ok' && estado.cli && !!estado.cuenta);
  comprobar('la cuenta tiene saldo para firmar', typeof estado.saldoXLM === 'number' && estado.saldoXLM > 1, `saldo: ${estado.saldoXLM}`);

  const items = [{ tipo: 'mercado', cantidad: 3, unidad: 'bolsas' }, { tipo: 'juguete', cantidad: 2, unidad: 'unidades' }];
  const aporte = await f.registrarAporte({ alias: 'Prueba e2e', items });
  comprobar('el aporte se registra en la red', !!aporte.eventos[0].tx);
  comprobar('recién registrado, verifica', (await f.verificar(aporte)).ok);

  await f.cambiarEstado(aporte, 'en_inventario');
  const trasInventario = await f.verificar(aporte);
  comprobar('pasar a inventario verifica y el contrato lo refleja',
    trasInventario.ok && trasInventario.contrato.items.every((it, i) => it.en_inventario === items[i].cantidad));

  await f.cambiarEstado(aporte, 'uso_interno', 'alimentacion', 60);
  const final = await f.verificar(aporte);
  comprobar('el destino final verifica', final.ok);
  comprobar('el contrato contabiliza el uso interno', final.contrato.items.every((it, i) => it.uso_interno === items[i].cantidad));

  // Lo imposible se rechaza: ya no queda nada en inventario sin destino.
  const segundo = await f.registrarAporte({ items: [{ tipo: 'libros', cantidad: 1, unidad: 'unidades' }] });
  let rechazo = '';
  try { await f.cambiarEstado(segundo, 'uso_interno', 'alimentacion', 5); } catch (e) { rechazo = e.message; }
  comprobar('el contrato no deja destinar lo que no está en inventario', /Contract, #8/.test(rechazo), rechazo || 'no hubo error');

  // Alterar el recibo después de anclado debe romper la verificación.
  const alterado = JSON.parse(JSON.stringify(aporte));
  alterado.recibo.items[0].cantidad += 1;
  const trasAlterar = await f.verificar(alterado);
  comprobar('alterar el recibo hace fallar la verificación', !trasAlterar.ok && trasAlterar.alterado);

  // Un nombre propio como destino no llega a la cadena (ADR 0003).
  let nombre = '';
  try { await f.api('/api/evento', { fn: 'registrar_entrega', recibo_hash: aporte.reciboHash, hash_previo: 'a'.repeat(64), evento_hash: 'b'.repeat(64), item: 0, cantidad: 1, destino: 'Mateo', beneficiarios: 1 }); }
  catch (e) { nombre = e.message; }
  comprobar('el servidor rechaza un nombre propio como destino', /destino/.test(nombre), nombre || 'lo aceptó');
} catch (e) {
  console.error('✘ la prueba se interrumpió:', e.message);
  fallos++;
}

console.log(fallos ? `\n${fallos} comprobación(es) fallaron.` : '\nTodo en orden.');
process.exitCode = fallos ? 1 : 0; // sin process.exit(): deja cerrar las conexiones abiertas
