// Cliente de línea de comandos del flujo completo: registrar un aporte, cambiarle de estado y verificarlo,
// todo contra el servidor local (que firma en testnet). Usa los mismos módulos de core que la interfaz.
import { randomBytes, randomUUID } from 'node:crypto';
import { hashRecibo, hashPaso, ultimoHash } from '../../core/hash.js';
import { validarRecibo, validarPaso } from '../../core/validar.js';
import { recalcularCadena, compararConContrato } from '../../core/cadena.js';

const FN = { en_inventario: 'mover_a_inventario', entregado: 'registrar_entrega', uso_interno: 'registrar_uso_interno' };

export function crearCliente(base = 'http://localhost:5173') {
  async function api(ruta, cuerpo) {
    const r = await fetch(base + ruta, cuerpo
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }
      : undefined);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`${ruta}: ${j.error || r.status}`);
    return j;
  }

  // Crea el recibo, lo valida y lo ancla en el contrato (1 transacción). Devuelve el aporte con su historial.
  async function registrarAporte({ alias, items, observaciones }) {
    const recibo = JSON.parse(JSON.stringify({
      version: 0, id: randomUUID(), fecha: new Date().toISOString(),
      fundacion: { nombre: 'Fundación Semillas de Amor La Calera' },
      donante: alias ? { alias } : undefined, items, observaciones, salt: randomBytes(16).toString('hex')
    }));
    const errores = validarRecibo(recibo);
    if (errores.length) throw new Error('Recibo inválido: ' + errores.join('; '));
    const reciboHash = await hashRecibo(recibo);
    const r = await api('/api/aporte', { recibo_hash: reciboHash, cantidades: recibo.items.map(i => i.cantidad) });
    return { recibo, reciboHash, contacto: '',
      eventos: [{ tipo: 'recibido', fecha: recibo.fecha, destino: '', nota: '', hash: reciboHash, tx: r.tx, pasos: [] }] };
  }

  // Aplica el cambio a todos los ítems: un paso encadenado y una transacción por ítem.
  async function cambiarEstado(aporte, tipo, destino = 'ninguno', beneficiarios = 0) {
    const fecha = new Date().toISOString();
    let prev = ultimoHash(aporte);
    const pasos = [];
    for (let i = 0; i < aporte.recibo.items.length; i++) {
      const paso = { tipo, fecha, destino, beneficiarios, item: i, cantidad: aporte.recibo.items[i].cantidad, prev };
      const errores = validarPaso(paso);
      if (errores.length) throw new Error('Paso inválido: ' + errores.join('; '));
      paso.hash = await hashPaso(prev, paso);
      const cuerpo = { fn: FN[tipo], recibo_hash: aporte.reciboHash, hash_previo: prev, item: i, cantidad: paso.cantidad, evento_hash: paso.hash };
      if (tipo !== 'en_inventario') { cuerpo.destino = destino; cuerpo.beneficiarios = beneficiarios; }
      paso.tx = (await api('/api/evento', cuerpo)).tx;
      pasos.push(paso);
      prev = paso.hash;
    }
    aporte.eventos.push({ tipo, fecha, destino, beneficiarios, nota: '', pasos });
    return aporte;
  }

  // Recalcula la cadena en local y la compara con lo que guarda el contrato.
  async function verificar(aporte) {
    const c = await recalcularCadena(aporte);
    const alterado = c.eventos.some(e => !e.ok);
    const r = await api('/api/aporte/' + c.reciboHash);
    const enRed = compararConContrato(r.existe ? r.aporte : null,
      { ultimoHash: c.ultimoHash, sumas: c.sumas, items: aporte.recibo.items });
    return { ok: !alterado && enRed.ok, alterado, enRed, contrato: r.existe ? r.aporte : null };
  }

  return { api, estado: () => api('/api/estado'), registrarAporte, cambiarEstado, verificar };
}
