// Verificación de un aporte. Primera versión: solo local (recalcula la cadena de hashes con core).
// La consulta al contrato en la red se agrega con las conexiones.
import { recalcularCadena } from '/core/cadena.js';

export async function verificarAporte(aporte) {
  const { eventos, ultimoHash, reciboHash } = await recalcularCadena(aporte);
  const alterado = eventos.some(e => !e.ok);
  return {
    eventos,
    reciboHash,
    ultimoHash,
    ok: !alterado,
    motivo: alterado ? 'Algún evento del historial no coincide con su huella.' : '',
    enRed: null
  };
}
