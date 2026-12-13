// Canonicalización JSON: claves ordenadas, sin espacios y sin claves undefined.
// Mismo contenido lógico => mismo texto => mismo hash, sin importar el orden de las claves.
// El orden usa unidades de código UTF-16, igual que RFC 8785.
export function canon(valor) {
  if (valor === null) return 'null';
  if (Array.isArray(valor)) {
    return '[' + valor.map(v => (v === undefined ? 'null' : canon(v))).join(',') + ']';
  }
  if (typeof valor === 'object') {
    const claves = Object.keys(valor).filter(k => valor[k] !== undefined).sort();
    return '{' + claves.map(k => JSON.stringify(k) + ':' + canon(valor[k])).join(',') + '}';
  }
  if (typeof valor === 'number' && !Number.isFinite(valor)) {
    throw new Error('número no finito: no se puede canonicalizar');
  }
  if (valor === undefined || typeof valor === 'function' || typeof valor === 'symbol') {
    throw new Error('valor no serializable: ' + typeof valor);
  }
  return JSON.stringify(valor);
}
