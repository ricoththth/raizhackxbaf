// Recalcula la cadena de hashes de un aporte y suma las cantidades por estado.
// Es la parte de la verificación que no necesita red; el resultado se compara luego con el contrato.
import { hashRecibo, hashPaso } from './hash.js';

export async function recalcularCadena(aporte) {
  const reciboHash = await hashRecibo(aporte.recibo);
  let prev = reciboHash;
  const sumas = aporte.recibo.items.map(() => ({ en_inventario: 0, entregada: 0, uso_interno: 0 }));
  const eventos = [];
  for (const ev of aporte.eventos) {
    // El evento "recibido" no tiene pasos: su hash es el del propio recibo.
    let ok = ev.tipo === 'recibido' ? ev.hash === reciboHash : true;
    for (const p of ev.pasos) {
      if (p.prev !== prev || (await hashPaso(prev, p)) !== p.hash) ok = false;
      prev = p.hash;
      const s = sumas[p.item];
      if (!s) continue;
      if (p.tipo === 'en_inventario') s.en_inventario += p.cantidad;
      else if (p.tipo === 'entregado') s.entregada += p.cantidad;
      else if (p.tipo === 'uso_interno') s.uso_interno += p.cantidad;
    }
    eventos.push({ ev, ok });
  }
  return { reciboHash, eventos, ultimoHash: prev, sumas };
}

// Compara lo recalculado en local con lo que guarda el contrato (la respuesta de ver_aporte).
// `contrato` es null si el aporte no existe en la red. `local` trae el último hash, las cantidades
// sumadas por estado (de recalcularCadena) y los ítems del recibo. Devuelve { ok, motivo }.
export function compararConContrato(contrato, local) {
  if (!contrato) {
    return { ok: false, motivo: 'Este recibo no existe en la red (su contenido cambió o nunca se registró).' };
  }
  if (contrato.ultimo_hash !== local.ultimoHash) {
    return { ok: false, motivo: 'El historial no coincide con el último hash guardado en la red.' };
  }
  const { items, sumas } = local;
  const cantidadesOk = contrato.items.length === items.length && contrato.items.every((it, i) =>
    it.recibida === items[i].cantidad
    && it.en_inventario === sumas[i].en_inventario
    && it.entregada === sumas[i].entregada
    && it.uso_interno === sumas[i].uso_interno);
  if (!cantidadesOk) return { ok: false, motivo: 'Las cantidades no coinciden con la contabilidad del contrato.' };
  return { ok: true, motivo: '' };
}
