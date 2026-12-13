// Verificación de un aporte: recalcula la cadena de hashes con core y la compara con el contrato en la red.
// La comparación vive en core (compararConContrato) y tiene sus pruebas; aquí solo se consulta la red.
import { recalcularCadena, compararConContrato } from '/core/cadena.js';

async function consultarRed(reciboHash, local) {
  try {
    const r = await fetch('/api/aporte/' + reciboHash);
    if (!r.ok) throw new Error(`el servidor respondió ${r.status}`);
    const j = await r.json();
    return compararConContrato(j.existe ? j.aporte : null, local);
  } catch (e) {
    return { ok: false, motivo: 'No se pudo consultar la red: ' + e.message };
  }
}

export async function verificarAporte(aporte) {
  const c = await recalcularCadena(aporte);
  const alterado = c.eventos.some(e => !e.ok);
  const enRed = await consultarRed(c.reciboHash, { ultimoHash: c.ultimoHash, sumas: c.sumas, items: aporte.recibo.items });
  return {
    eventos: c.eventos,
    reciboHash: c.reciboHash,
    ultimoHash: c.ultimoHash,
    ok: !alterado && enRed.ok,
    motivo: !enRed.ok ? enRed.motivo : alterado ? 'Algún evento del historial fue alterado.' : '',
    enRed
  };
}
