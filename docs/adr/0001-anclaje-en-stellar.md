# ADR 0001: Qué se ancla en Stellar y qué no

- Estado: aceptado; el mecanismo lo concreta el [ADR 0002](0002-contrato-soroban.md)
- Fecha: 2026-12-12

## Contexto

El donante debe poder comprobar que un recibo existe, que su historial no fue alterado y dónde está su aporte, sin exponer datos personales ni del recibo en una cadena pública.

## Decisión

1. Se anclan **solo hashes**: el SHA-256 del recibo canonicalizado (incluye `salt`) y el hash encadenado de cada evento posterior.
2. Junto a los hashes, el contrato guarda **cantidades por ítem** y emite un **destino genérico** (por ejemplo `refuerzo`). Nada identificable: sin nombres, fotos ni datos de los niños.
3. La canonicalización es JSON con claves ordenadas y sin espacios (a formalizar, p. ej. RFC 8785) y se cubrirá con tests en `core/`.
4. Red: **testnet** hasta cerrar las preguntas abiertas.

## Qué cambió respecto a la versión inicial

La primera versión proponía anclar un `memo_hash` suelto por recibo. Se reemplazó por un contrato Soroban que guarda el hash y la contabilidad por ítem, y valida la cadena de eventos (ver ADR 0002). `manage_data` y el anclaje por lotes (árbol de Merkle) quedan descartados por ahora.

## Consecuencias

- Verificar exige tener el recibo completo, que la página pública del QR puede mostrar. La cadena sola no revela su contenido.
- Cambiar el esquema o la canonicalización cambia los hashes: el campo `version` existe para eso.
- Lo que se escribe en la cadena no se puede borrar. Una corrección o anulación se registra como un evento nuevo.
