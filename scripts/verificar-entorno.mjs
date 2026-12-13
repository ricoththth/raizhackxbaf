// Revisión rápida antes de la demo: ¿está todo encendido y conectado? No hace transacciones ni gasta saldo.
//
// Uso:  node scripts/verificar-entorno.mjs [http://localhost:5173]
// Sale con código 1 si algo imprescindible falla (✘). Los avisos (!) no impiden la demo.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { nivelDeEstado } from '../core/red.js';

const base = process.argv[2] || 'http://localhost:5173';
const ejecutar = promisify(execFile);
const resultados = [];

function anotar(nivel, nombre, detalle = '') {
  const icono = { ok: '✔', alerta: '!', error: '✘' }[nivel];
  console.log(`${icono} ${nombre}${detalle ? ` — ${detalle}` : ''}`);
  resultados.push(nivel);
}

async function pedir(ruta, opciones) {
  const r = await fetch(base + ruta, { signal: AbortSignal.timeout(8000), ...opciones });
  return r;
}

// 1. Node
const mayor = Number(process.versions.node.split('.')[0]);
anotar(mayor >= 18 ? 'ok' : 'error', 'Node 18 o superior', `versión ${process.versions.node}`);

// 2. Stellar CLI
try {
  const { stdout } = await ejecutar('stellar', ['--version'], { timeout: 8000 });
  anotar('ok', 'Stellar CLI instalada', stdout.split('\n')[0]);
} catch {
  anotar('error', 'Stellar CLI instalada', 'no se encontró el comando "stellar" (ver stellar/README.md)');
}

// 3. Servidor, cuenta y saldo: el mismo juicio que muestra la pastilla de la cabecera.
let estado = null;
try {
  estado = await (await pedir('/api/estado')).json();
} catch {
  anotar('error', 'Servidor del prototipo', `no responde en ${base}. Inícialo con: node web/prototipo/server.js`);
}
if (estado) {
  const juicio = nivelDeEstado(estado);
  anotar(juicio.nivel, juicio.titulo, juicio.detalle);
  if (estado.cuenta) console.log(`    cuenta: ${estado.cuenta}\n    contrato: ${estado.contrato}\n    saldo: ${estado.saldoXLM ?? 'desconocido'} XLM`);
}

// 4. Lectura del contrato en la red (solo consulta; un hash inexistente debe responder "no existe")
if (estado) {
  try {
    const r = await (await pedir('/api/aporte/' + '0'.repeat(64))).json();
    anotar(r.existe === false ? 'ok' : 'alerta', 'El contrato responde a consultas', r.existe === false ? 'lectura en testnet correcta' : 'respuesta inesperada');
  } catch (e) {
    anotar('error', 'El contrato responde a consultas', e.message);
  }
}

// 5. La aplicación y los módulos de core se sirven
if (estado) {
  for (const ruta of ['/app/', '/app/main.js', '/core/index.js']) {
    try {
      const r = await pedir(ruta);
      anotar(r.ok ? 'ok' : 'error', `Se sirve ${ruta}`, r.ok ? '' : `respondió ${r.status}`);
    } catch (e) {
      anotar('error', `Se sirve ${ruta}`, e.message);
    }
  }
}

// 6. Tipografías de la marca (si no hay internet la app usa la del sistema y sigue funcionando)
try {
  const r = await fetch('https://fonts.googleapis.com/css2?family=Baloo+2:wght@800', { signal: AbortSignal.timeout(5000) });
  anotar(r.ok ? 'ok' : 'alerta', 'Tipografía Baloo 2 disponible', r.ok ? '' : 'sin ella se verá con la tipografía del sistema');
} catch {
  anotar('alerta', 'Tipografía Baloo 2 disponible', 'sin internet se verá con la tipografía del sistema');
}

const errores = resultados.filter(n => n === 'error').length;
const avisos = resultados.filter(n => n === 'alerta').length;
console.log(errores ? `\n${errores} problema(s) que arreglar antes de la demo.` : `\nListo para la demo${avisos ? ` (${avisos} aviso(s) menor(es))` : ''}.`);
process.exitCode = errores ? 1 : 0; // sin process.exit(): deja cerrar las conexiones abiertas
