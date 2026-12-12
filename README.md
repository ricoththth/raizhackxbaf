# Recibo verificable en especie

¿Cómo se verifica lo que llega en especie?

Un registro de lo que la fundación recibe (mercados, kits de aseo, juguetes, útiles, alimentos) que **ancla en Stellar la huella de cada recibo y de cada cambio de estado**, y genera un **código QR** para que el donante vea dónde está su aporte y compruebe que nadie alteró el registro.

> Estado: prototipo. El contrato corre en **testnet**; los flujos de producto aún se están definiendo.

## Objetivo

Generar confianza en los donantes con transparencia sobre la ejecución y el destino de sus aportes. Al escanear el QR, el donante ve:

1. **Dónde está su aporte**: recibido, en inventario, entregado a los niños o usado para el funcionamiento de la fundación.
2. **Retroalimentación**: si lo donado llegó a los niños (y a qué programa) o se quedó para el funcionamiento de la fundación.
3. **Verificación**: si los datos coinciden con lo registrado en Stellar.

## Cómo funciona

1. La fundación registra el recibo (ítems y cantidades). El sistema calcula su hash **SHA-256** canónico, con un `salt` por recibo.
2. Un **único contrato Soroban** (`RecibosEnEspecie`) guarda ese hash y la contabilidad por ítem: `recibida`, `en_inventario`, `entregada`, `uso_interno`.
3. Cada cambio de estado es un evento que **encadena el hash del anterior**. El contrato lo rechaza si la cadena no cuadra o si se intenta entregar más de lo que hay en inventario.
4. La página del QR recalcula la cadena y la compara con lo que dice el contrato. Si algo cambió, falla.

En la cadena solo van hashes, cantidades y un destino genérico. Nunca nombres, fotos ni datos de los niños.

## Estructura

```
core/     esquemas del recibo y del evento (canonicalización y hash por implementar)
stellar/  contrato Soroban RecibosEnEspecie (+ tests y despliegue en testnet)
api/      pendiente: endpoints para registrar y verificar
web/      prototipo de baja fidelidad conectado a testnet
docs/     decisiones (ADRs) y preguntas abiertas
```

## Probarlo

El prototipo corre con un servidor local que firma en testnet. Instrucciones en [web/prototipo/README.md](web/prototipo/README.md). El contrato y su despliegue están en [stellar/README.md](stellar/README.md). El CI (GitHub Actions) compila el contrato y corre sus tests en cada cambio.

## Principios

- **Núcleo estable, flujos desechables:** `core` y `stellar` casi no cambian; `web` y `api` se adaptan al flujo que defina el equipo.
- **Privacidad por diseño:** nada identificable en la cadena.
- **Testnet primero:** no se toca mainnet hasta cerrar las preguntas abiertas.
- **El contrato manda:** el backend confirma un estado solo cuando lo lee en la red.

## Documentos

- [ADR 0001: qué se ancla y qué no](docs/adr/0001-anclaje-en-stellar.md)
- [ADR 0002: un solo contrato con contabilidad por aporte](docs/adr/0002-contrato-soroban.md)
- [Preguntas abiertas](docs/preguntas-abiertas.md)
- Esquemas: [recibo](core/schema/recibo.schema.json) y [evento](core/schema/evento.schema.json)
