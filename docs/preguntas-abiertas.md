# Preguntas abiertas

Cosas que el equipo debe decidir. Ninguna bloquea el prototipo.

## Producto
- [ ] ¿Quién registra el recibo: personal de la fundación, o el donante también?
- [ ] ¿El donante es identificable en el recibo, o solo un alias?
- [ ] ¿Qué tipos de ítem se reciben de verdad? La página de la fundación menciona útiles, alimentos y libros; el brief original hablaba de mercados, kits de aseo y juguetes.
- [ ] ¿Se adjuntan fotos de lo recibido o entregado? ¿Se anclan sus hashes con `registrar_hito`? (cuidado: son niños)
- [ ] ¿Qué ve el donante al escanear el QR? ¿El recibo completo o solo el estado?
- [ ] ¿Cómo se corrige o anula un recibo? En la cadena nada se borra: habría que registrar un evento.
- [ ] ¿Se permiten entregas parciales (parte de un ítem)? El contrato ya lo soporta; el prototipo no.
- [ ] ¿Qué cuenta como "uso interno" y quién lo decide? Es lo que más le importa al donante.
- [ ] Lista cerrada de destinos (programas) y su símbolo en la cadena.

## Técnicas
- [ ] Stack de `api` y `web` definitivos (el prototipo usa Node sin dependencias y `localStorage`).
- [ ] Base de datos para guardar los recibos completos (la cadena solo guarda hashes y cantidades).
- [ ] Custodia de la clave que firma: hoy es una cuenta de prueba en una máquina. ¿Cuenta multifirma? ¿HSM?
- [ ] Doble firma con un validador independiente, como etapa siguiente del contrato.
- [ ] QR real y URL pública de verificación (hoy el QR es simulado).
- [ ] Formalizar la canonicalización del JSON (p. ej. RFC 8785) y llevarla a `core/` con tests.
- [ ] Reintentos y recuperación si una transacción falla a mitad de una serie de pasos.

## Operación
- [ ] ¿Quién paga las comisiones de red y cómo se financia la cuenta?
- [ ] Criterios para pasar de testnet a mainnet.
- [ ] Política de datos personales y de protección de la niñez aplicada al registro (la fundación tiene una política publicada).
