// Conexiones: el servidor local que firma en testnet y los módulos de core (hash y validación).
// El servidor guarda la clave de la cuenta de la fundación; el navegador nunca la ve.
import { hashRecibo, hashPaso, ultimoHash } from '/core/hash.js';
import { validarRecibo, validarPaso } from '/core/validar.js';
import { consultarEstado } from './estado-red.js';
import { mostrarError } from './ui.js';

const FN = { en_inventario: 'mover_a_inventario', entregado: 'registrar_entrega', uso_interno: 'registrar_uso_interno' };
const aleatorio = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');

export async function api(ruta, cuerpo) {
  const r = await fetch(ruta, cuerpo
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }
    : undefined);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Error del servidor (${r.status})`);
  return j;
}

// Antes de firmar, comprueba que el servidor y la cuenta estén listos (prevención de errores).
// Si no lo están, el error trae el texto que debe ver la persona y qué hacer.
export async function asegurarRed() {
  const { resultado } = await consultarEstado();
  if (resultado.bloquea) {
    const error = new Error(resultado.titulo);
    error.amigable = { titulo: resultado.titulo, detalle: resultado.detalle };
    throw error;
  }
}

// Muestra la capa de espera mientras corre fn. Si falla explica qué pasó y devuelve undefined.
export async function conCarga(mensaje, fn) {
  const capa = document.querySelector('#carga');
  document.querySelector('#carga-msg').textContent = mensaje;
  capa.classList.add('on');
  try {
    return await fn();
  } catch (e) {
    mostrarError(e);
  } finally {
    capa.classList.remove('on');
  }
}

// Crea el recibo desde el borrador del asistente, lo valida y lo ancla en el contrato (1 transacción).
export async function crearAporte(borrador, progreso = () => {}) {
  const recibo = {
    version: 0, id: crypto.randomUUID(), fecha: new Date().toISOString(),
    fundacion: { nombre: 'Fundación Semillas de Amor La Calera' },
    donante: borrador.alias ? { alias: borrador.alias } : undefined,
    items: borrador.items.map(i => ({ tipo: i.tipo, cantidad: i.cantidad, unidad: i.unidad })),
    observaciones: borrador.observaciones || undefined,
    salt: aleatorio(16)
  };
  const limpio = JSON.parse(JSON.stringify(recibo));
  const errores = validarRecibo(limpio);
  if (errores.length) throw new Error('Recibo inválido: ' + errores.join('; '));
  progreso('Calculando la huella del recibo…');
  const reciboHash = await hashRecibo(limpio);
  progreso('Firmando y enviando la transacción a Stellar…');
  const r = await api('/api/aporte', { recibo_hash: reciboHash, cantidades: limpio.items.map(i => i.cantidad) });
  progreso('Confirmado en la red.');
  return {
    recibo: limpio, reciboHash,
    contacto: borrador.avisar ? borrador.contacto : '', // dato personal: fuera del recibo y de la cadena
    eventos: [{ tipo: 'recibido', fecha: limpio.fecha, destino: '', nota: '', hash: reciboHash, tx: r.tx, pasos: [] }]
  };
}

// Aplica un cambio de estado a todos los ítems del aporte: un paso encadenado y una transacción por ítem.
export async function agregarEvento(aporte, tipo, destino, beneficiarios, progreso = () => {}) {
  const fecha = new Date().toISOString();
  let prev = ultimoHash(aporte);
  const pasos = [];
  for (let i = 0; i < aporte.recibo.items.length; i++) {
    progreso(`Firmando el ítem ${i + 1} de ${aporte.recibo.items.length}…`);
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
}
