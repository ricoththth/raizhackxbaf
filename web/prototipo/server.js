// Servidor local mínimo del prototipo. Sin dependencias: solo Node.
//
// Hace de "backend": sirve la página y firma/consulta el contrato en TESTNET usando
// la Stellar CLI y la clave de la cuenta `fundacion`, que vive en la configuración local
// de la CLI (~/.config/stellar). La clave nunca llega al navegador ni al repo.
//
// Uso:  node web/prototipo/server.js   →  http://localhost:5173
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const PORT = Number(process.env.PORT || 5173);
const CONTRACT = process.env.CONTRACT_ID || 'CBPIMCGN3TSJKDKVUMVHSAQ7RHWMU3L3MMW7BBL5JVV6INTSC6MYSTPY';
const SOURCE = process.env.STELLAR_SOURCE || 'fundacion';
const STELLAR = process.env.STELLAR_BIN || 'stellar';

const HEX64 = /^[0-9a-f]{64}$/;
// Categorías genéricas de destino (ADR 0003). Nunca nombres de personas.
const DESTINOS_OK = ['alimentacion', 'psicomotriz', 'autocuidado', 'un_nino', 'los_ninos', 'una_familia'];
const entero = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const FUNCIONES = ['mover_a_inventario', 'registrar_entrega', 'registrar_uso_interno'];

// Una transacción a la vez: evita choques de número de secuencia de la cuenta.
let cola = Promise.resolve();
function correr(args) {
  const tarea = () => new Promise((resolve, reject) => {
    execFile(STELLAR, args, { timeout: 120000, windowsHide: true }, (err, stdout, stderr) => {
      if (err) return reject(new Error((stderr || err.message).trim().split('\n').slice(-3).join(' ')));
      resolve({ stdout, stderr });
    });
  });
  const p = cola.then(tarea);
  cola = p.catch(() => {});
  return p;
}

function invocar(fn, params, enviar) {
  const args = ['contract', 'invoke', '--id', CONTRACT, '--source', SOURCE, '--network', 'testnet',
    `--send=${enviar ? 'yes' : 'no'}`, '--', fn];
  for (const [k, v] of Object.entries(params)) args.push(`--${k}`, String(v));
  return correr(args);
}
const txDe = out => (/tx\/([0-9a-f]{64})/.exec(out.stderr + out.stdout) || [])[1] || null;

// Estado de la conexión para la interfaz. Solo datos públicos: la clave nunca sale de la CLI.
const HORIZON = process.env.HORIZON_URL || 'https://horizon-testnet.stellar.org';
let cuentaPublica = null;
let estadoEnCache = { hasta: 0, valor: null };

// Lecturas rápidas de la CLI: van aparte de la cola de transacciones para no esperar detrás de una firma.
function leerCli(args) {
  return new Promise((resolve, reject) => {
    execFile(STELLAR, args, { timeout: 8000, windowsHide: true }, (err, stdout) => err ? reject(err) : resolve(stdout.trim()));
  });
}
async function saldoXLM(cuenta) {
  try {
    const r = await fetch(`${HORIZON}/accounts/${cuenta}`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const nativo = (await r.json()).balances.find(b => b.asset_type === 'native');
    return nativo ? Number(nativo.balance) : null;
  } catch {
    return null;
  }
}
async function estadoRed() {
  if (Date.now() < estadoEnCache.hasta) return estadoEnCache.valor;
  const estado = { servidor: 'ok', red: 'testnet', contrato: CONTRACT, cuenta: null, saldoXLM: null, cli: false };
  try {
    cuentaPublica = cuentaPublica || await leerCli(['keys', 'address', SOURCE]);
    estado.cuenta = cuentaPublica;
    estado.cli = true;
    estado.saldoXLM = await saldoXLM(cuentaPublica);
  } catch {
    estado.cli = false;
  }
  estadoEnCache = { hasta: Date.now() + 15000, valor: estado };
  return estado;
}

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', c => { s += c; if (s.length > 20000) { reject(new Error('cuerpo muy grande')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(s || '{}')); } catch { reject(new Error('JSON inválido')); } });
  });
}
const responder = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };

const CORE_DIR = path.join(__dirname, '..', '..', 'core');
// Aplicación por pantallas (web/app): solo archivos .html, .js y .css, sin salir de esa carpeta.
const APP_DIR = path.join(__dirname, '..', 'app');
const TIPOS_APP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8'
};
// Sirve un archivo estático sin caché, para que el prototipo siempre use el código más reciente.
function servir(res, ruta, tipo) {
  fs.readFile(ruta, (err, datos) => {
    if (err) return responder(res, 404, { error: 'no encontrado' });
    res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-store' });
    res.end(datos);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    // Solo desde esta misma página: evita que otra web abra transacciones contra el servidor local.
    if (req.method === 'POST') {
      const o = req.headers.origin;
      if (o && o !== `http://localhost:${PORT}` && o !== `http://127.0.0.1:${PORT}`) return responder(res, 403, { error: 'origen no permitido' });
    }

    if (req.method === 'GET' && url.pathname === '/api/config') {
      return responder(res, 200, { contrato: CONTRACT, red: 'testnet' });
    }

    // Lo que la interfaz muestra como estado del sistema: servidor, cuenta de la fundación y saldo.
    if (req.method === 'GET' && url.pathname === '/api/estado') {
      return responder(res, 200, await estadoRed());
    }

    if (req.method === 'POST' && url.pathname === '/api/aporte') {
      const b = await leerCuerpo(req);
      if (!HEX64.test(b.recibo_hash) || !Array.isArray(b.cantidades) || b.cantidades.length < 1 || b.cantidades.length > 50
        || !b.cantidades.every(c => entero(c, 1, 1000000))) return responder(res, 400, { error: 'datos inválidos' });
      const out = await invocar('registrar_aporte', { recibo_hash: b.recibo_hash, cantidades: JSON.stringify(b.cantidades) }, true);
      return responder(res, 200, { tx: txDe(out) });
    }

    if (req.method === 'POST' && url.pathname === '/api/evento') {
      const b = await leerCuerpo(req);
      // Entrega y uso interno llevan categoría de destino y número de beneficiarios (nunca nombres).
      const conDestino = b.fn === 'registrar_entrega' || b.fn === 'registrar_uso_interno';
      if (!FUNCIONES.includes(b.fn) || !HEX64.test(b.recibo_hash) || !HEX64.test(b.hash_previo) || !HEX64.test(b.evento_hash)
        || !entero(b.item, 0, 49) || !entero(b.cantidad, 1, 1000000)
        || (conDestino && (!DESTINOS_OK.includes(b.destino) || !entero(b.beneficiarios, 0, 1000000)))) {
        return responder(res, 400, { error: 'datos inválidos' });
      }
      const params = { recibo_hash: b.recibo_hash, hash_previo: b.hash_previo, item: b.item, cantidad: b.cantidad };
      if (conDestino) { params.destino = b.destino; params.beneficiarios = b.beneficiarios; }
      params.evento_hash = b.evento_hash;
      const out = await invocar(b.fn, params, true);
      return responder(res, 200, { tx: txDe(out) });
    }

    const m = /^\/api\/aporte\/([0-9a-f]{64})$/.exec(url.pathname);
    if (req.method === 'GET' && m) {
      try {
        const out = await invocar('ver_aporte', { recibo_hash: m[1] }, false);
        return responder(res, 200, { existe: true, aporte: JSON.parse(out.stdout.trim().split('\n').pop()) });
      } catch (e) {
        if (/Contract, #4\b/.test(e.message)) return responder(res, 200, { existe: false });
        throw e;
      }
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      return servir(res, path.join(__dirname, 'index.html'), 'text/html; charset=utf-8');
    }
    // Módulos de core (canonicalización, hash, cadena, validación): el navegador los importa tal cual.
    const modulo = /^\/core\/([a-z0-9_-]+\.js)$/.exec(url.pathname);
    if (req.method === 'GET' && modulo) {
      return servir(res, path.join(CORE_DIR, modulo[1]), 'text/javascript; charset=utf-8');
    }
    if (req.method === 'GET' && (url.pathname === '/app' || url.pathname === '/app/')) {
      return servir(res, path.join(APP_DIR, 'index.html'), TIPOS_APP['.html']);
    }
    const archivoApp = /^\/app\/((?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:html|js|css))$/.exec(url.pathname);
    if (req.method === 'GET' && archivoApp) {
      return servir(res, path.join(APP_DIR, archivoApp[1]), TIPOS_APP[path.extname(archivoApp[1])]);
    }
    responder(res, 404, { error: 'no encontrado' });
  } catch (e) {
    responder(res, 500, { error: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Prototipo en http://localhost:${PORT}  (testnet, contrato ${CONTRACT}, cuenta "${SOURCE}")`);
  console.log(`Aplicación por pantallas en http://localhost:${PORT}/app/`);
});
