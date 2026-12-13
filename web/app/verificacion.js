// Verificación de un aporte: recalcula la cadena de hashes con core y la compara con el contrato en la red.
import { recalcularCadena } from '/core/cadena.js';

async function consultarRed(reciboHash, ultimoHash, sumas, items) {
  try {
    const r = await fetch('/api/aporte/' + reciboHash);
    if (!r.ok) throw new Error(`el servidor respondió ${r.status}`);
    const j = await r.json();
    if (!j.existe) return { ok: false, motivo: 'Este recibo no existe en la red (su contenido cambió o nunca se registró).' };
    const c = j.aporte;
    if (c.ultimo_hash !== ultimoHash) return { ok: false, motivo: 'El historial no coincide con el último hash guardado en la red.' };
    const cantidadesOk = c.items.length === items.length && c.items.every((it, i) =>
      it.recibida === items[i].cantidad && it.en_inventario === sumas[i].en_inventario
      && it.entregada === sumas[i].entregada && it.uso_interno === sumas[i].uso_interno);
    if (!cantidadesOk) return { ok: false, motivo: 'Las cantidades no coinciden con la contabilidad del contrato.' };
    return { ok: true, motivo: '' };
  } catch (e) {
    return { ok: false, motivo: 'No se pudo consultar la red: ' + e.message };
  }
}

export async function verificarAporte(aporte) {
  const c = await recalcularCadena(aporte);
  const alterado = c.eventos.some(e => !e.ok);
  const enRed = await consultarRed(c.reciboHash, c.ultimoHash, c.sumas, aporte.recibo.items);
  return {
    eventos: c.eventos,
    reciboHash: c.reciboHash,
    ultimoHash: c.ultimoHash,
    ok: !alterado && enRed.ok,
    motivo: !enRed.ok ? enRed.motivo : alterado ? 'Algún evento del historial fue alterado.' : '',
    enRed
  };
}
