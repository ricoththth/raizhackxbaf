# ADR 0002: Un solo contrato Soroban con contabilidad interna por aporte

- Estado: propuesto
- Fecha: 2026-12-12
- Modelo de referencia: contrato `ProofOfWild` (github.com/andreMD287/Proof-of-Wild)
- Reemplaza en parte: ADR 0001 (el anclaje deja de ser solo un `memo_hash` suelto)

## Decisión

Hay **un solo contrato** (`RecibosEnEspecie`) para todos los aportes. No hay un contrato por donante ni por aporte. Lo que separa un aporte de otro es el **libro contable interno del contrato**, que vive en la cadena, así que la fundación no puede saltárselo.

Aquí no se mueve dinero ni tokens: lo que se contabiliza son **cantidades de ítems**.

## Equivalencias con Proof-of-Wild

| Proof-of-Wild | Este proyecto |
|---|---|
| `crear_caso` (admin, una vez por animal) | `registrar_aporte` (la fundación, una vez por recibo) |
| Caso con etapas | Aporte con ítems |
| `costo` / `cubierto` / `gastado` por etapa | `recibida` / `en_inventario` / `entregada` / `uso_interno` por ítem |
| `aportar` (el donante firma y el USDC entra) | No existe: el donante no firma nada ni paga nada |
| `registrar_gasto` (candado: solo `cubierto - gastado`) | `registrar_entrega` y `registrar_uso_interno` (candado: solo lo que hay en inventario sin destino) |
| `registrar_hito` (hash de foto o documento, sin mover dinero) | `registrar_hito` (igual) |
| Hash de la factura en el evento | `evento_hash` en cada evento |

## Candados que impone el contrato

1. `recibida` fija la cantidad máxima: no se puede pasar a inventario más de lo recibido.
2. No se puede entregar ni marcar como uso interno más de lo que hay en inventario sin destino: `entregada + uso_interno <= en_inventario <= recibida`.
3. Solo la cuenta de la fundación firma los cambios (`require_auth`). La doble firma con un validador queda para una etapa posterior, igual que en el modelo de referencia.
4. Cada evento debe traer el `hash_previo` correcto. El contrato lo compara con el último hash guardado, así que la cadena de eventos no se puede reordenar ni saltar.
5. El contrato emite un evento por cada cambio. La página del QR lee de ahí.

## Qué hace el backend

- Calcula el hash canónico del recibo (ver `core/`) y el `evento_hash` de cada evento.
- Arma la transacción sin firmar; la firma la cuenta de la fundación.
- Confirma un cambio **solo cuando lo lee en la red**. El estado que se muestra al donante es el que devolvió el contrato, no el que calculó el servidor.

## Actualización (2026-12-13)

`registrar_entrega` y `registrar_uso_interno` reciben ahora un `destino` (categoría genérica) y un número de `beneficiarios`, y los emiten en el evento. Nunca nombres: ver [ADR 0003](0003-beneficiarios-sin-nombres.md). `mover_a_inventario` emite `ninguno` y 0.

## Lo que queda fuera por ahora

- No hay asignación de un aporte a un destino por parte del donante.
- Doble firma (validador independiente): pendiente.
- Solo **testnet**. Mainnet queda bloqueada hasta cerrar las preguntas abiertas.
- Privacidad: el contrato guarda hashes, cantidades y un destino genérico (por ejemplo `refuerzo`). Nada de nombres, fotos ni datos de los niños.
