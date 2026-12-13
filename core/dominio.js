// Reglas de dominio compartidas: destinos, estados, mensajes para el donante, inventario e impacto.
// Nunca nombres de personas (ADR 0003): solo categorías y números.
const ninos = n => (n === 1 ? '1 niño' : `${n} niños`);

export const DEST = {
  alimentacion: { grupo: 'interno', texto: 'Alimentación diaria de los niños',
    msg: n => `Tu aporte contribuyó hoy a la alimentación de ${ninos(n)} de la fundación. Gracias por regar con amor este árbol.` },
  psicomotriz: { grupo: 'interno', texto: 'Desarrollo psicomotriz',
    msg: n => `Tu aporte apoyó hoy el desarrollo psicomotriz de ${ninos(n)} de la fundación. Gracias por regar con amor esta linda semilla.` },
  autocuidado: { grupo: 'interno', texto: 'Autocuidado',
    msg: n => `Tu aporte contribuyó hoy al autocuidado de ${ninos(n)} de la fundación. Gracias por regar con amor esta linda semilla.` },
  un_nino: { grupo: 'directo', texto: 'Un niño',
    msg: (n, it) => `Hoy un niño recibió ${it}, que contribuirá a su desarrollo. Gracias por regar con amor esta linda semilla.` },
  los_ninos: { grupo: 'directo', texto: 'Varios niños',
    msg: (n, it) => `Hoy ${n} niños recibieron ${it}, que contribuirán a su desarrollo. Gracias por regar con amor esta linda semilla.` },
  una_familia: { grupo: 'directo', texto: 'Una familia',
    msg: (n, it) => `Hoy una familia recibió ${it}. Gracias por regar con amor esta linda semilla.` }
};

export const ESTADOS = {
  recibido: 'Recibido',
  en_inventario: 'En inventario',
  entregado: 'Entregado directamente a beneficiarios',
  uso_interno: 'Se quedó en la fundación para su funcionamiento'
};
export const FINALES = ['entregado', 'uso_interno'];
export const TIPOS_ITEM = ['mercado', 'kit de aseo', 'juguete', 'útiles', 'alimentos', 'libros', 'otro'];

export const estadoActual = aporte => aporte.eventos[aporte.eventos.length - 1].tipo;
export const resumenPlano = aporte => aporte.recibo.items.map(i => `${i.cantidad} ${i.unidad} de ${i.tipo}`).join(', ');

// Mensaje simbólico para el donante según el último evento del aporte.
export function mensajeDestino(aporte) {
  const ev = aporte.eventos[aporte.eventos.length - 1];
  if (FINALES.includes(ev.tipo)) return DEST[ev.destino].msg(ev.beneficiarios, resumenPlano(aporte));
  if (ev.tipo === 'en_inventario') return 'Tu aporte ya está en la fundación y pronto sabrás a quién beneficia.';
  return 'Gracias por regar con amor esta semilla. Tu aporte ya está registrado y pronto sabrás qué se hizo con él.';
}

export function destinoTexto(ev) {
  if (DEST[ev.destino]) {
    const n = ev.beneficiarios;
    return DEST[ev.destino].texto + (n > 0 ? ` · ${n} ${n === 1 ? 'beneficiario' : 'beneficiarios'}` : '');
  }
  return ev.tipo === 'en_inventario' ? 'En la bodega de la fundación' : '';
}

// Existencias por tipo de ítem, calculadas desde los pasos de cada aporte.
export function calcularInventario(aportes) {
  const total = {};
  for (const a of aportes) {
    const s = a.recibo.items.map(() => ({ inv: 0, ent: 0, int: 0 }));
    for (const ev of a.eventos) {
      for (const p of ev.pasos) {
        const x = s[p.item];
        if (!x) continue;
        if (p.tipo === 'en_inventario') x.inv += p.cantidad;
        if (p.tipo === 'entregado') x.ent += p.cantidad;
        if (p.tipo === 'uso_interno') x.int += p.cantidad;
      }
    }
    a.recibo.items.forEach((it, i) => {
      const r = total[it.tipo] = total[it.tipo] || { recibido: 0, porIngresar: 0, disponible: 0, entregado: 0, interno: 0 };
      r.recibido += it.cantidad;
      r.porIngresar += it.cantidad - s[i].inv;
      r.disponible += s[i].inv - s[i].ent - s[i].int;
      r.entregado += s[i].ent;
      r.interno += s[i].int;
    });
  }
  return total;
}

// Tipos cuya existencia disponible está en el umbral o por debajo.
export function faltantes(inventario, umbrales = {}, porDefecto = 5) {
  return TIPOS_ITEM.map(tipo => ({
    tipo,
    disponible: inventario[tipo]?.disponible ?? 0,
    umbral: umbrales[tipo] ?? porDefecto
  })).filter(f => f.disponible <= f.umbral);
}

// Rendición de cuentas agregada: solo números, nunca personas.
export function calcularImpacto(aportes) {
  const porDestino = {};
  const porEstado = { recibido: 0, en_inventario: 0, entregado: 0, uso_interno: 0 };
  let beneficiarios = 0;
  for (const a of aportes) {
    porEstado[estadoActual(a)] += 1;
    for (const ev of a.eventos) {
      if (!FINALES.includes(ev.tipo)) continue;
      porDestino[ev.destino] = (porDestino[ev.destino] || 0) + ev.beneficiarios;
      beneficiarios += ev.beneficiarios;
    }
  }
  return { beneficiarios, porDestino, porEstado, aportes: aportes.length };
}
