# Recibo verificable en especie

¿Cómo se verifica lo que llega en especie?

Un registro de lo que la fundación recibe (mercados, kits de aseo, juguetes) que ancla la huella de cada recibo en **Stellar** y genera un **código QR** para que el donante lo verifique.

> Estado: fase 0. Estructura inicial; los flujos de producto aún se están definiendo.

## Cómo funciona (versión corta)

1. La fundación registra un recibo de donación en especie (ítems, cantidades, fecha).
2. El sistema serializa el recibo de forma canónica y calcula su huella **SHA-256** (con un `salt` por recibo).
3. La huella se ancla en Stellar. En la cadena **solo va el hash**, nunca datos personales.
4. Se genera un QR que apunta a la página pública de verificación del recibo.
5. El donante escanea el QR: la página recalcula el hash y lo compara con el anclado en Stellar.

## Estructura

```
core/     modelo de recibo, canonicalización JSON y hash
stellar/  anclaje y lectura de transacciones (testnet primero)
api/      endpoints para registrar y verificar recibos
web/      registro de recibos y página pública de verificación
docs/     decisiones (ADRs) y preguntas abiertas
```

## Principios

- **Núcleo estable, flujos desechables:** `core` y `stellar` casi no cambian; `web` y `api` se adaptan al flujo que defina el equipo.
- **Privacidad por diseño:** nada identificable en la cadena. Ver [docs/adr/0001-anclaje-en-stellar.md](docs/adr/0001-anclaje-en-stellar.md).
- **Testnet primero:** no se toca mainnet hasta cerrar las preguntas abiertas.

## Documentos

- [Preguntas abiertas](docs/preguntas-abiertas.md)
- [ADR 0001: anclaje en Stellar](docs/adr/0001-anclaje-en-stellar.md)
- [Esquema del recibo](core/schema/recibo.schema.json)
