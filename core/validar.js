// Validación de la forma del recibo y de los pasos. Devuelve una lista de errores (vacía si todo está bien).
// Es también una protección de privacidad: rechaza campos que no estén permitidos (ADR 0003),
// para que no se cuelen nombres de niños ni de familias.
export const DESTINOS_INTERNOS = ['alimentacion', 'psicomotriz', 'autocuidado'];
export const DESTINOS_DIRECTOS = ['un_nino', 'los_ninos', 'una_familia'];
export const TIPOS_PASO = ['en_inventario', 'entregado', 'uso_interno'];

const CAMPOS_RECIBO = ['version', 'id', 'fecha', 'fundacion', 'donante', 'items', 'observaciones', 'salt'];
const CAMPOS_ITEM = ['tipo', 'descripcion', 'cantidad', 'unidad'];
const CAMPOS_PASO = ['tipo', 'fecha', 'destino', 'beneficiarios', 'item', 'cantidad', 'prev', 'hash', 'tx'];

const textoNoVacio = v => typeof v === 'string' && v.trim().length > 0;
const enteroMin = (v, min) => Number.isInteger(v) && v >= min;
const camposExtra = (obj, permitidos) => Object.keys(obj).filter(k => !permitidos.includes(k));

export function validarRecibo(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return ['el recibo debe ser un objeto'];
  const errores = camposExtra(r, CAMPOS_RECIBO).map(k => `campo no permitido en el recibo: ${k}`);
  if (r.version !== 0) errores.push('version debe ser 0');
  if (!textoNoVacio(r.id)) errores.push('id es obligatorio');
  if (typeof r.fecha !== 'string' || Number.isNaN(Date.parse(r.fecha))) errores.push('fecha inválida');
  if (!r.fundacion || !textoNoVacio(r.fundacion.nombre)) errores.push('fundacion.nombre es obligatorio');
  if (typeof r.salt !== 'string' || !/^[0-9a-f]{32}$/.test(r.salt)) errores.push('salt debe tener 32 caracteres hexadecimales');
  if (!Array.isArray(r.items) || r.items.length === 0) {
    errores.push('items debe tener al menos un ítem');
  } else {
    r.items.forEach((it, i) => {
      camposExtra(it || {}, CAMPOS_ITEM).forEach(k => errores.push(`items[${i}]: campo no permitido: ${k}`));
      if (!textoNoVacio(it?.tipo)) errores.push(`items[${i}].tipo es obligatorio`);
      if (!textoNoVacio(it?.unidad)) errores.push(`items[${i}].unidad es obligatoria`);
      if (!enteroMin(it?.cantidad, 1)) errores.push(`items[${i}].cantidad debe ser un entero mayor o igual a 1`);
    });
  }
  return errores;
}

export function validarPaso(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return ['el paso debe ser un objeto'];
  const errores = camposExtra(p, CAMPOS_PASO).map(k => `campo no permitido en el paso: ${k}`);
  if (!TIPOS_PASO.includes(p.tipo)) errores.push('tipo inválido');
  if (typeof p.fecha !== 'string' || Number.isNaN(Date.parse(p.fecha))) errores.push('fecha inválida');
  if (!enteroMin(p.item, 0)) errores.push('item debe ser un entero mayor o igual a 0');
  if (!enteroMin(p.cantidad, 1)) errores.push('cantidad debe ser un entero mayor o igual a 1');
  if (!enteroMin(p.beneficiarios, 0)) errores.push('beneficiarios debe ser un entero mayor o igual a 0');
  if (typeof p.prev !== 'string' || !/^[0-9a-f]{64}$/.test(p.prev)) errores.push('prev debe ser un hash de 64 hexadecimales');
  // Coherencia entre el tipo de paso y su destino (ADR 0003).
  if (p.tipo === 'en_inventario' && (p.destino !== 'ninguno' || p.beneficiarios !== 0)) {
    errores.push('en_inventario debe tener destino "ninguno" y 0 beneficiarios');
  }
  if (p.tipo === 'uso_interno' && !DESTINOS_INTERNOS.includes(p.destino)) errores.push('uso_interno requiere un destino interno');
  if (p.tipo === 'entregado' && !DESTINOS_DIRECTOS.includes(p.destino)) errores.push('entregado requiere un destino directo');
  if (p.destino === 'un_nino' && p.beneficiarios !== 1) errores.push('un_nino implica exactamente 1 beneficiario');
  return errores;
}
