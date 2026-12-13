// Hashes del recibo y de los pasos encadenados. Funciona en Node y en el navegador (Web Crypto).
import { canon } from './canon.js';

export async function sha256Hex(texto) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

// Huella del recibo completo (incluye el salt). Es la clave del aporte en el contrato.
export const hashRecibo = recibo => sha256Hex(canon(recibo));

// Huella de un paso (un ítem de un evento). Encadena el hash del paso anterior;
// el primero encadena el hash del recibo. Solo entran los campos que viajan al contrato.
export const hashPaso = (prev, p) => sha256Hex(canon({
  prev,
  tipo: p.tipo,
  fecha: p.fecha,
  destino: p.destino,
  beneficiarios: p.beneficiarios,
  item: p.item,
  cantidad: p.cantidad
}));

// Último hash de la cadena: el del último paso, o el del recibo si aún no hay pasos.
export function ultimoHash(aporte) {
  for (let i = aporte.eventos.length - 1; i >= 0; i--) {
    const pasos = aporte.eventos[i].pasos;
    if (pasos.length) return pasos[pasos.length - 1].hash;
  }
  return aporte.reciboHash;
}
