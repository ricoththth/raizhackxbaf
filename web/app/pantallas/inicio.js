// Pantalla de inicio: dice en pocas palabras qué hace la herramienta, cómo funciona y lleva a cada rol.
// Es lo primero que ve alguien que nunca la usó, así que explica con palabras simples qué es el inventario y para qué se usa Stellar.
import { cargarAportes } from '../datos.js';
import { esc, intro, flujo, nota } from '../comun.js';

const PERFILES = [
  { nombre: 'Recepción', pregunta: 'Llegó una donación', href: '#/recepcion', boton: 'Ir a Recepción',
    detalle: 'Registra lo que llega y entrégale al donante su comprobante con código QR.' },
  { nombre: 'Administración', pregunta: 'Decidir a dónde va lo recibido', href: '#/admin/inventario', boton: 'Ir a Administración',
    detalle: 'Anota lo recibido en el inventario, decide su destino y mira a cuántas personas llegó.' },
  { nombre: 'Donante', pregunta: 'Quiero ver qué pasó con mi aporte', href: '#/donante', boton: 'Ver mi aporte',
    detalle: 'Comprueba que el registro de tu aporte es real y lee el mensaje de la fundación.' }
];

const RECORRIDO = [
  { titulo: 'Llega la donación', detalle: 'Recepción la registra y entrega un QR al donante.' },
  { titulo: 'Se anota en el inventario', detalle: 'Así la fundación sabe qué tiene guardado y qué le falta.' },
  { titulo: 'La fundación decide el destino', detalle: 'Se queda en la fundación o va directo a niños o a una familia.' },
  { titulo: 'El donante lo comprueba', detalle: 'Escanea el QR, ve qué pasó y recibe un mensaje de agradecimiento.' }
];

export function inicio() {
  const total = cargarAportes().length;
  const tarjetas = PERFILES.map(p => `
    <a class="rol-tarjeta" href="${p.href}">
      <span class="rol-nombre">${esc(p.nombre)}</span>
      <strong>${esc(p.pregunta)}</strong>
      <span>${esc(p.detalle)}</span>
      <span class="rol-ir">${esc(p.boton)} →</span>
    </a>`).join('');
  return `<h1>¿Qué quieres hacer?</h1>
    ${intro('Esta herramienta permite que quien dona en especie compruebe a dónde llegó lo que dio. Elige quién eres para empezar.')}
    <div class="roles-inicio">${tarjetas}</div>
    <h2>Cómo funciona</h2>
    ${flujo(RECORRIDO)}
    ${nota('Cada paso se guarda en Stellar, una red pública, para que nadie pueda cambiarlo después. No se guardan nombres de niños ni de familias.')}
    ${total ? `<p class="vacio">En este equipo hay ${total} ${total === 1 ? 'aporte registrado' : 'aportes registrados'}.</p>` : ''}`;
}
