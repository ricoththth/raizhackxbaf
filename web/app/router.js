// Tabla de rutas: cada ruta pertenece a un rol y devuelve el HTML de su pantalla (texto o promesa).
import { panelDia, nuevaDonacion, registrando, comprobante } from './pantallas/recepcion.js';
import { inventario, asignarPaso, impacto } from './pantallas/admin.js';
import { redStellar } from './pantallas/red.js';
import { inicio } from './pantallas/inicio.js';
import { seleccionarAporte, miAporte, comoSeSabe, queHaceFalta } from './pantallas/donante.js';

export const ROLES = {
  recepcion: { nombre: 'Recepción', inicio: '#/recepcion' },
  admin: { nombre: 'Administración', inicio: '#/admin/inventario' },
  donante: { nombre: 'Donante', inicio: '#/donante' }
};

// El inicio no pertenece a ningún rol: no resalta ninguno ni muestra menú lateral.
export const MENU = {
  inicio: [],
  recepcion: [['#/recepcion', 'Panel del día'], ['#/recepcion/nueva/1', 'Nueva donación']],
  admin: [['#/admin/inventario', 'Inventario'], ['#/admin/asignar/1', 'Asignar destino'], ['#/admin/impacto', 'Impacto'], ['#/admin/red', 'Red Stellar']],
  donante: [['#/donante', 'Mis aportes'], ['#/donante/necesidades', 'Lo que hace falta hoy']]
};

const ID = '([0-9a-f-]{36})';
const RUTAS = [
  [/^\/$/, 'inicio', () => inicio()],
  [/^\/recepcion$/, 'recepcion', () => panelDia()],
  [/^\/recepcion\/nueva\/([123])$/, 'recepcion', m => nuevaDonacion(Number(m[1]))],
  [/^\/recepcion\/registrando$/, 'recepcion', () => registrando()],
  [new RegExp(`^/recepcion/comprobante/${ID}$`), 'recepcion', m => comprobante(m[1])],
  [/^\/admin\/inventario$/, 'admin', () => inventario()],
  [/^\/admin\/asignar\/([123])$/, 'admin', m => asignarPaso(Number(m[1]))],
  [/^\/admin\/impacto$/, 'admin', () => impacto()],
  [/^\/admin\/red$/, 'admin', () => redStellar()],
  [/^\/donante$/, 'donante', () => seleccionarAporte()],
  [/^\/donante\/necesidades$/, 'donante', () => queHaceFalta()],
  [new RegExp(`^/donante/${ID}/verificar$`), 'donante', m => comoSeSabe(m[1])],
  [new RegExp(`^/donante/${ID}$`), 'donante', m => miAporte(m[1])]
];

// Devuelve el rol y la función que dibuja la pantalla. Si la ruta no existe, vuelve a la pantalla de inicio.
export function resolver(ruta) {
  for (const [patron, rol, vista] of RUTAS) {
    const m = patron.exec(ruta);
    if (m) return { rol, pantalla: () => vista(m) };
  }
  return { rol: 'inicio', pantalla: () => inicio() };
}
