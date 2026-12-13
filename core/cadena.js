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
