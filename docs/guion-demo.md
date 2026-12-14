# Guion de la demo (5 minutos + 2 de preguntas)

Una sola historia, de punta a punta: **un aporte entra, se destina y el donante comprueba qué pasó con él.**

## Antes de empezar (10 minutos antes)

1. Enciende el servidor: `node web/prototipo/server.js`
2. Corre la revisión: `node scripts/verificar-entorno.mjs`. Debe terminar con "Listo para la demo". Si dice ✘, arregla eso primero.
3. Abre http://localhost:5173/app/ en el navegador: debe verse la pantalla de inicio con los tres roles. Comprueba que la pastilla de la cabecera diga "✔ Conectado a Stellar".
4. Deja **un aporte ya completo** (recibido, en inventario y con destino) para mostrar una línea de tiempo larga sin esperar firmas. Se puede crear con `node scripts/e2e-testnet.mjs`, o a mano antes de empezar.
5. Ten a mano una captura de la pantalla del donante verificado, por si falla la red (ver "Plan B").

## Guion con tiempos

| Minuto | Pantalla | Qué hacer | Qué decir |
|---|---|---|---|
| 0:00 | Inicio | Muestra los tres roles y el recorrido de cuatro pasos. | Quien dona en especie hoy no sabe si lo suyo llegó a los niños o se quedó en la bodega. Queremos que lo pueda comprobar. |
| 0:30 | Recepción → Nueva donación | Los 3 pasos: alias, ítems (3 bolsas de mercado), revisión. Pulsa "Registrar en Stellar". | Mientras firma: se guarda una **huella** del recibo en Stellar. No se guarda ningún nombre. |
| 1:15 | Comprobante | Muestra el QR y el mensaje de gracias. | Esto se imprime o se manda por WhatsApp. El QR de hoy es simulado. |
| 1:30 | Recepción → Panel | Lee la caja "Qué sigue" y pulsa "Pasar a inventario". El avance del aporte pasa a "En inventario". | Cada cambio de estado también queda anclado y enlazado al anterior. |
| 2:00 | Administración → Asignar destino | Elige el aporte, "Alimentación diaria", 60 beneficiarios. Lee el mensaje de vista previa. Firma. | La fundación decide el destino; solo se registra una categoría y un número, **nunca nombres de niños**. |
| 3:00 | Donante → Mi aporte | Abre el aporte. Señala el mensaje, el avance, el veredicto verde con su explicación y el recorrido. | El donante ve qué se hizo con su aporte y recibe un mensaje de agradecimiento. |
| 3:30 | Donante → ¿Cómo sé que es real? | Abre una transacción en Stellar Expert. | Cualquiera puede comprobarlo, sin confiar en nosotros. |
| 4:00 | Prueba de manipulación | Altera el recibo (ver abajo) y recarga la pantalla del donante. | Si alguien cambia un solo dato, la verificación falla. |
| 4:30 | Administración → Impacto y Red Stellar | Muestra beneficiarios alcanzados y la pastilla de estado. | La fundación rinde cuentas con números, y todo corre en la red de prueba. |
| 4:50 | (cierre) | | Próximos pasos: probar con la fundación, QR real, notificaciones por WhatsApp y doble firma. |

### Cómo alterar el recibo para la prueba de manipulación

En la consola del navegador (F12) con la app abierta:

```js
const a = JSON.parse(localStorage.aportes_v3);
a[0].recibo.items[0].cantidad += 1;
localStorage.aportes_v3 = JSON.stringify(a);
```

Recarga la pantalla del donante de ese aporte: pasa a "✘ No verificado". Para restaurarlo, resta 1 con la misma línea.

## Plan B si algo falla

| Si pasa esto | Qué hacer |
|---|---|
| La pastilla sale roja ("Sin conexión con el servidor") | Es la propia app avisando. Reinicia `node web/prototipo/server.js`. Si no vuelve, muestra la captura del donante verificado y explica el flujo. |
| Una firma tarda más de 20 segundos | La red de prueba a veces se demora. Sigue explicando y usa el aporte que ya dejaste completo. |
| "Saldo insuficiente" | En testnet se recarga gratis: `stellar keys fund fundacion --network testnet`. |
| No hay internet | La app y el servidor son locales y siguen funcionando, pero Stellar no responderá. Muestra la captura. |

## Preguntas probables y respuestas honestas

- **¿Por qué blockchain y no una base de datos?** Porque la fundación no puede cambiar el historial sin que se note: cada paso encadena el anterior y vive en una red pública. Con una base de datos, quien la administra puede editarla.
- **¿Qué impide que la fundación mienta?** Stellar prueba que el registro **no se alteró después**, no que la entrega ocurrió en el mundo real. Para eso falta la doble firma de un validador y evidencia verificable. Está en las preguntas abiertas.
- **¿Qué pasa con los datos de los niños?** No se guardan nombres ni en la cadena ni en la aplicación: solo categorías y números (ADR 0003). El contacto del donante queda fuera de la cadena.
- **¿Cuánto cuesta?** En testnet nada. En la red real cada transacción cuesta una fracción de centavo; hay que decidir quién la paga.
- **¿Está en producción?** No: es un prototipo sobre la red de prueba. El QR y la notificación son simulados y el rol es un selector, sin inicio de sesión.
