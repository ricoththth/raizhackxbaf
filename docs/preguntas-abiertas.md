# Preguntas abiertas

Cosas que el equipo debe decidir. Ninguna bloquea el prototipo.

## Producto
- [ ] ¿Quién registra el recibo: personal de la fundación, o el donante también?
- [ ] ¿Qué tipos de ítem se reciben de verdad? La página de la fundación menciona útiles, alimentos y libros; el brief hablaba de mercados, kits de aseo y juguetes.
- [ ] ¿Cómo se corrige o anula un recibo? En la cadena nada se borra: habría que registrar un evento.
- [ ] ¿Se permiten entregas parciales (parte de un ítem)? El contrato ya lo soporta; el prototipo no.
- [ ] ¿Qué decide la fundación y con qué criterio entre "funcionamiento" y "entrega directa"? Es lo que más le importa al donante.
- [ ] ¿De dónde sale el número de beneficiarios ("60 niños")? ¿Lo escribe quien registra o se calcula?
- [ ] ¿Qué ve el donante al escanear el QR si el aporte aún no tiene destino?
- [ ] Textos definitivos de los mensajes simbólicos y quién los aprueba.
- [ ] ¿Hay fotos o historias de lo entregado? Si sí, requiere consentimiento de acudientes y un ADR nuevo (ver ADR 0003).

## Donante y notificaciones
- [ ] ¿Cómo se identifica el donante para notificarlo: correo, WhatsApp u otro? Es un dato personal.
- [ ] ¿Qué se guarda de ese contacto, dónde y por cuánto tiempo? Debe quedar fuera de la cadena y fuera del recibo anclado.
- [ ] ¿El donante puede ser anónimo y aun así ver su QR?
- [ ] Política de tratamiento de datos aplicable y quién responde en la fundación.

## Inventario (a futuro)
- [ ] ¿Cómo se miden los ítems de distinta unidad (bolsas, kits, cajas)? Hoy el prototipo suma cantidades por tipo.
- [ ] ¿Quién define los umbrales de escasez y cada cuánto se revisan?
- [ ] ¿Cómo se comunica lo que hace falta a los donantes?

## Técnicas
- [ ] Stack de `api` y `web` definitivos (el prototipo usa Node sin dependencias y `localStorage`).
- [ ] Base de datos para guardar los recibos completos (la cadena solo guarda hashes y cantidades).
- [ ] Custodia de la clave que firma: hoy es una cuenta de prueba en una máquina. ¿Multifirma? ¿HSM?
- [ ] Doble firma con un validador independiente, como etapa siguiente del contrato.
- [ ] QR real y URL pública de verificación (hoy el QR es simulado).
- [ ] Formalizar la canonicalización del JSON (p. ej. RFC 8785) y llevarla a `core/` con tests.
- [ ] Reintentos y recuperación si una transacción falla a mitad de una serie de pasos.

## Operación
- [ ] ¿Quién paga las comisiones de red y cómo se financia la cuenta?
- [ ] Criterios para pasar de testnet a mainnet.
