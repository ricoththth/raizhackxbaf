// Validación de lo que recibe el servidor del prototipo. Funciones puras: sin red, sin archivos, sin CLI.
// Cada función devuelve un texto con el problema, o null si todo está bien. Así se prueban sin levantar nada.
const HEX64 = /^[0-9a-f]{64}$/;
// Categorías genéricas de destino (ADR 0003). Nunca nombres de personas.
const DESTINOS_OK = ['alimentacion', 'psicomotriz', 'autocuidado', 'un_nino', 'los_ninos', 'una_familia'];
const FUNCIONES = ['mover_a_inventario', 'registrar_entrega', 'registrar_uso_interno'];

const entero = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const esObjeto = b => b !== null && typeof b === 'object' && !Array.isArray(b);

// POST /api/aporte: el hash del recibo y la cantidad recibida de cada ítem.
function validarAporte(b) {
  if (!esObjeto(b)) return 'el cuerpo debe ser un objeto';
  if (!HEX64.test(b.recibo_hash)) return 'recibo_hash debe ser un hash de 64 hexadecimales';
  if (!Array.isArray(b.cantidades) || b.cantidades.length < 1 || b.cantidades.length > 50) {
    return 'cantidades debe tener entre 1 y 50 ítems';
  }
  if (!b.cantidades.every(c => entero(c, 1, 1000000))) return 'cada cantidad debe ser un entero entre 1 y 1000000';
  return null;
}

// POST /api/evento: un paso de un ítem. Entrega y uso interno llevan además destino y beneficiarios.
function validarEvento(b) {
  if (!esObjeto(b)) return { error: 'el cuerpo debe ser un objeto', conDestino: false };
  const conDestino = b.fn === 'registrar_entrega' || b.fn === 'registrar_uso_interno';
  const error =
    !FUNCIONES.includes(b.fn) ? 'fn no permitida'
    : !HEX64.test(b.recibo_hash) ? 'recibo_hash inválido'
    : !HEX64.test(b.hash_previo) ? 'hash_previo inválido'
    : !HEX64.test(b.evento_hash) ? 'evento_hash inválido'
    : !entero(b.item, 0, 49) ? 'item debe ser un entero entre 0 y 49'
    : !entero(b.cantidad, 1, 1000000) ? 'cantidad debe ser un entero entre 1 y 1000000'
    : conDestino && !DESTINOS_OK.includes(b.destino) ? 'destino no permitido'
    : conDestino && !entero(b.beneficiarios, 0, 1000000) ? 'beneficiarios debe ser un entero entre 0 y 1000000'
    : null;
  return { error, conDestino };
}

// Solo se aceptan peticiones que vengan de esta misma página (o sin cabecera Origin, como curl).
// Evita que otra web abra transacciones contra el servidor local.
function origenPermitido(origen, puerto) {
  if (!origen) return true;
  return origen === `http://localhost:${puerto}` || origen === `http://127.0.0.1:${puerto}`;
}

module.exports = { validarAporte, validarEvento, origenPermitido, DESTINOS_OK, FUNCIONES };
