# ADR 0001: Anclaje del recibo en Stellar

- Estado: propuesto
- Fecha: 2026-12-12

## Contexto

El donante debe poder comprobar que un recibo existe y no fue alterado, sin exponer datos personales ni del recibo en una cadena pública.

## Decisión

1. Se anclan **solo hashes**: SHA-256 del recibo canonicalizado (incluye `salt`).
2. Mecanismo preferido: **`memo_hash`** de una transacción Stellar. Un SHA-256 mide 32 bytes, justo lo que admite el memo.
3. Alternativa si hace falta indexar por cuenta: operación `manage_data`.
4. Red: **testnet** hasta cerrar las preguntas abiertas.
5. La canonicalización será JSON con claves ordenadas y sin espacios (a formalizar, p. ej. RFC 8785) y se cubrirá con tests.

## Consecuencias

- Nada identificable en la cadena. Verificar exige tener el recibo completo, que la página pública del QR puede mostrar.
- Cambiar el esquema o la canonicalización cambia los hashes: el campo `version` existe para eso.
- Una transacción por recibo tiene costo y latencia pequeños; si el volumen crece, se puede anclar por lotes (árbol de Merkle).
