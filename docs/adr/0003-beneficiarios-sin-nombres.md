# ADR 0003: Los beneficiarios nunca se identifican por nombre

- Estado: aceptado
- Fecha: 2026-12-13

## Contexto

El objetivo del proyecto es que el donante sepa a quién benefició su aporte: si se quedó para el funcionamiento de la fundación o llegó directamente a un niño o a una familia. La idea inicial incluía registrar el nombre del beneficiario ("Hoy Mateo tiene un nuevo juguete…").

Los beneficiarios son menores de edad. Sus datos tienen protección especial, y lo que se escribe en la cadena no se puede borrar.

## Decisión

El sistema **no registra nombres de niños ni de familias**, ni en la cadena ni en la base de datos ni en los mensajes. Solo se registra:

1. **Una categoría genérica de destino.**

   | Se queda en la fundación | Va directo a beneficiarios |
   |---|---|
   | `alimentacion`: alimentación diaria | `un_nino` |
   | `psicomotriz`: desarrollo psicomotriz | `los_ninos` |
   | `autocuidado` | `una_familia` |

2. **Un número de beneficiarios** (cuántos niños o personas), sin identificarlos.

Los mensajes al donante se redactan con plantillas genéricas: "Hoy un niño recibió…", "Tu aporte contribuyó hoy a la alimentación de 60 niños…".

## Consecuencias

- No hace falta un flujo de consentimiento por beneficiario: no hay dato personal del niño que consentir.
- Se pierde algo de calidez frente al ejemplo con nombre propio. Se compensa con el número de beneficiarios y con el mensaje simbólico.
- El donante sí puede dejar un contacto para recibir la notificación. Ese dato **no va a la cadena** ni dentro del recibo anclado. Su tratamiento sigue siendo una pregunta abierta.
- Si más adelante se quiere mostrar fotos o historias, se tratará como una decisión nueva con consentimiento de los acudientes.
