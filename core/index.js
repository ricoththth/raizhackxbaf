// Punto de entrada único de core. Lo usan el prototipo (navegador) y las pruebas (Node).
export { canon } from './canon.js';
export { sha256Hex, hashRecibo, hashPaso, ultimoHash } from './hash.js';
export { recalcularCadena } from './cadena.js';
export { validarRecibo, validarPaso, DESTINOS_INTERNOS, DESTINOS_DIRECTOS, TIPOS_PASO } from './validar.js';
