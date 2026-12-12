# Preguntas abiertas

Cosas que el equipo debe decidir. Ninguna bloquea la fase 0.

## Producto
- [ ] ¿Quién registra el recibo: personal de la fundación, o el donante también?
- [ ] ¿El donante es identificable en el recibo, o solo un alias?
- [ ] ¿Se adjuntan fotos de lo recibido? ¿Se anclan también sus hashes?
- [ ] ¿Qué ve el donante al escanear el QR? ¿El recibo completo o solo "verificado / no verificado"?
- [ ] ¿Se puede anular o corregir un recibo? (en cadena nada se borra: habría que anclar una anulación)

## Técnicas
- [ ] Stack de `api` y `web`.
- [ ] Base de datos para guardar los recibos (la cadena solo guarda el hash).
- [ ] Custodia de la clave de la cuenta Stellar que firma los anclajes.
- [ ] `memo_hash` vs `manage_data` (ver ADR 0001).
- [ ] Anclaje uno a uno vs por lotes.

## Operación
- [ ] ¿Quién paga las comisiones de red y cómo se financia la cuenta?
- [ ] Criterios para pasar de testnet a mainnet.
