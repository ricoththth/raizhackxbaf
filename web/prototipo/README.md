# Prototipo de baja fidelidad (conectado a Stellar testnet)

Flujo completo de un aporte en especie: registro → inventario → entrega o uso interno → página del donante con verificación.

## Cómo correrlo

Requisitos: Node 18+ y la [Stellar CLI](https://developers.stellar.org/docs/tools/cli) con una identidad llamada `fundacion` que tenga fondos en testnet (ver `stellar/README.md`).

```powershell
node web/prototipo/server.js
```

Abre http://localhost:5173.

## Cómo funciona

- `server.js` es el único "backend": sirve la página y, con la Stellar CLI, firma y consulta el contrato `RecibosEnEspecie` en **testnet**. La clave de `fundacion` vive en la configuración local de la CLI; nunca llega al navegador ni al repo. Solo escucha en `127.0.0.1`.
- `index.html` calcula el hash canónico del recibo y encadena un hash por cada paso. Los recibos completos se guardan en `localStorage` (fuera de la cadena).
- Verificar = recalcular toda la cadena de hashes y compararla con `ultimo_hash` y las cantidades que guarda el contrato.

## Variables opcionales

`CONTRACT_ID`, `STELLAR_SOURCE` (por defecto `fundacion`), `STELLAR_BIN`, `PORT`.

## Limitaciones

- Cada paso es una transacción real (unos segundos). El estado se aplica a todos los ítems del aporte a la vez.
- El QR es simulado. No hay autenticación: es solo para desarrollo local.
- "Alterar cantidad" cambia el recibo guardado localmente y hace fallar la verificación: el hash ya no coincide con lo anclado.
