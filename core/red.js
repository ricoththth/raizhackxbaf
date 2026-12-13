// Estado de la red y mensajes de error entendibles. Funciones puras: no tocan la red ni el navegador.
// Sirven a la interfaz para mostrar el estado del sistema (Nielsen 1), hablar en lenguaje
// de las personas (Nielsen 2) y ayudar a recuperarse de los errores (Nielsen 9).
export const SALDO_ALERTA_XLM = 2;   // por debajo, se avisa
export const SALDO_BLOQUEO_XLM = 0.5; // por debajo, no se deja firmar

// A partir de lo que informa /api/estado decide el nivel y qué le decimos a la persona.
export function nivelDeEstado(e) {
  if (!e || e.servidor !== 'ok') {
    return { nivel: 'error', bloquea: true, titulo: 'Sin conexión con el servidor',
      detalle: 'Inicia el servidor con "node web/prototipo/server.js" y vuelve a intentar.' };
  }
  if (!e.cli || !e.cuenta) {
    return { nivel: 'error', bloquea: true, titulo: 'No se encuentra la cuenta de la fundación',
      detalle: 'Falta la herramienta de Stellar o la cuenta "fundacion". Revisa stellar/README.md.' };
  }
  if (typeof e.saldoXLM !== 'number') {
    return { nivel: 'alerta', bloquea: false, titulo: 'Conectado, pero no se pudo leer el saldo',
      detalle: 'Puedes seguir, pero si una firma falla revisa el saldo de la cuenta.' };
  }
  if (e.saldoXLM < SALDO_BLOQUEO_XLM) {
    return { nivel: 'error', bloquea: true, titulo: 'Saldo insuficiente para firmar',
      detalle: `La cuenta tiene ${e.saldoXLM} XLM. Recárgala (en testnet es gratis) para registrar cambios.` };
  }
  if (e.saldoXLM < SALDO_ALERTA_XLM) {
    return { nivel: 'alerta', bloquea: false, titulo: 'Saldo bajo',
      detalle: `Quedan ${e.saldoXLM} XLM. Conviene recargar pronto.` };
  }
  return { nivel: 'ok', bloquea: false, titulo: 'Conectado a Stellar (red de prueba)',
    detalle: 'Todo en orden: el servidor y la cuenta de la fundación responden.' };
}

// Códigos de error del contrato RecibosEnEspecie, traducidos a qué pasó y qué hacer.
const ERRORES_CONTRATO = {
  1: ['El contrato ya estaba inicializado.', 'No hace falta repetir ese paso.'],
  2: ['El contrato aún no tiene cuenta de la fundación.', 'Hay que inicializarlo antes de usarlo.'],
  3: ['Este aporte ya estaba registrado en la red.', 'Recarga la página para ver su estado.'],
  4: ['Este aporte no existe en la red.', 'Regístralo primero desde Recepción.'],
  5: ['El ítem indicado no existe en el aporte.', 'Revisa el aporte e intenta de nuevo.'],
  6: ['La cantidad debe ser de 1 o más.', 'Corrige la cantidad y vuelve a intentar.'],
  7: ['No se puede pasar a inventario más de lo recibido.', 'Revisa las cantidades del aporte.'],
  8: ['No se puede destinar más de lo que hay en inventario.', 'Revisa el inventario y elige menos cantidad.'],
  9: ['El aporte cambió en la red mientras trabajabas.', 'Recarga la página e intenta de nuevo.']
};

// Convierte un mensaje técnico en { titulo, detalle }. Siempre devuelve algo que una persona pueda leer.
export function explicarError(mensaje) {
  const texto = String(mensaje ?? '');
  const codigo = /Contract, #(\d+)/.exec(texto);
  if (codigo && ERRORES_CONTRATO[codigo[1]]) {
    const [titulo, detalle] = ERRORES_CONTRATO[codigo[1]];
    return { titulo, detalle };
  }
  if (/Failed to fetch|NetworkError|ECONNREFUSED|Load failed/i.test(texto)) {
    return { titulo: 'No hay conexión con el servidor', detalle: 'Revisa que el servidor esté encendido y vuelve a intentar.' };
  }
  if (/timeout|timed out|ETIMEDOUT/i.test(texto)) {
    return { titulo: 'La red tardó demasiado en responder', detalle: 'Espera un momento y vuelve a intentar. Tus datos no se perdieron.' };
  }
  if (/underfunded|insufficient|saldo/i.test(texto)) {
    return { titulo: 'La cuenta no tiene saldo suficiente', detalle: 'Recarga la cuenta de la fundación en testnet e intenta de nuevo.' };
  }
  if (/inválid|invalid|obligatori/i.test(texto)) {
    return { titulo: 'Hay datos que corregir', detalle: texto };
  }
  return { titulo: 'Ocurrió un problema inesperado', detalle: 'Intenta de nuevo. Si sigue pasando, avisa al equipo técnico.' };
}
