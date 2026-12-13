# Recibo verificable en especie

¿Cómo se verifica lo que llega en especie?

Un registro de lo que la fundación recibe (mercados, kits de aseo, juguetes, útiles, alimentos) que **ancla en Stellar la huella de cada recibo y de cada cambio de estado**, y genera un **código QR** para que el donante vea qué se hizo con su aporte y compruebe que nadie alteró el registro.

> Estado: prototipo. El contrato corre en **testnet**; los flujos de producto aún se están definiendo.

## Objetivos

Generar confianza en los donantes con transparencia sobre la ejecución y el destino de sus aportes.

1. **Verificar el estado del aporte** escaneando un QR que informa qué se hizo con lo aportado.
2. **Recompensa simbólica** al donar y al conocerse el destino. Ejemplo: "Hoy un niño recibió un nuevo juguete que contribuirá a su desarrollo psicomotriz, gracias por regar con amor esta linda semilla".
3. **Motivar más donaciones** mostrando transparencia y devolviendo retroalimentación al donante.

A futuro: visualización de inventario para la administración, e identificación de lo que hay y de lo que puede escasear, para priorizar y pedir esos artículos.

## Cómo funciona

1. **Donación:** el donante entrega su aporte en especie y recibe un **QR único** para consultar su destino.
2. **Registro:** la fundación registra el recibo. Esto permite llevar el inventario y el destino de cada aporte.
3. **Destino:** la fundación define hacia dónde va lo recibido:
   - **Se queda en la fundación** para su funcionamiento: alimentación diaria, desarrollo psicomotriz o autocuidado.
   - **Va directo a beneficiarios:** un niño, varios niños o una familia.
4. **Retroalimentación:** el donante recibe una notificación y ve en el QR el destino, por ejemplo "Tu aporte contribuyó hoy a la alimentación de 60 niños de la fundación, gracias por regar con amor este árbol".

**Los beneficiarios nunca se identifican por nombre**: solo una categoría genérica y un número de beneficiarios ([ADR 0003](docs/adr/0003-beneficiarios-sin-nombres.md)).

## Cómo se garantiza (Stellar)

1. El sistema calcula el hash **SHA-256** canónico del recibo, con un `salt` por recibo.
2. Un **único contrato Soroban** (`RecibosEnEspecie`) guarda ese hash y la contabilidad por ítem: `recibida`, `en_inventario`, `entregada`, `uso_interno`.
3. Cada cambio de estado **encadena el hash del anterior**. El contrato lo rechaza si la cadena no cuadra o si se intenta entregar más de lo que hay en inventario.
4. La página del QR recalcula la cadena y la compara con el contrato. Si algo cambió, falla.

En la cadena solo van hashes, cantidades, una categoría de destino y un número de beneficiarios.

## Estructura

```
core/     esquemas del recibo y del evento (canonicalización y hash por implementar)
stellar/  contrato Soroban RecibosEnEspecie (+ tests y despliegue en testnet)
api/      pendiente: endpoints para registrar y verificar
web/      aplicación por pantallas (app/) y prototipo de una pantalla, conectados a testnet
docs/     decisiones (ADRs) y preguntas abiertas
```

## Probarlo

La aplicación por pantallas y el prototipo corren con un servidor local que firma en testnet. Instrucciones en [web/app/README.md](web/app/README.md) y [web/prototipo/README.md](web/prototipo/README.md). El contrato y su despliegue están en [stellar/README.md](stellar/README.md). El CI (GitHub Actions) compila el contrato y corre sus tests en cada cambio.

## Principios

- **Núcleo estable, flujos desechables:** `core` y `stellar` casi no cambian; `web` y `api` se adaptan al flujo que defina el equipo.
- **Privacidad por diseño:** nada identificable en la cadena, y ningún nombre de beneficiarios en ningún lado.
- **Testnet primero:** no se toca mainnet hasta cerrar las preguntas abiertas.
- **El contrato manda:** el backend confirma un estado solo cuando lo lee en la red.

## Documentos

- [ADR 0001: qué se ancla y qué no](docs/adr/0001-anclaje-en-stellar.md)
- [ADR 0002: un solo contrato con contabilidad por aporte](docs/adr/0002-contrato-soroban.md)
- [ADR 0003: los beneficiarios nunca se identifican por nombre](docs/adr/0003-beneficiarios-sin-nombres.md)
- [Preguntas abiertas](docs/preguntas-abiertas.md)
- Esquemas: [recibo](core/schema/recibo.schema.json) y [evento](core/schema/evento.schema.json)
