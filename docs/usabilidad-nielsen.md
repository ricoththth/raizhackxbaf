# Usabilidad: las 10 heurísticas de Nielsen en la aplicación

Cómo se aplica cada heurística en `web/app/`, con lo que ya está hecho y lo que falta. Es una revisión de diseño, no una prueba con personas usuarias: esa sigue pendiente.

| # | Heurística | Qué hicimos | Dónde |
|---|---|---|---|
| 1 | Visibilidad del estado del sistema | Pastilla en la cabecera que muestra si el servidor, la cuenta de Stellar y el saldo están bien (✔ / ! / ✘, nunca solo color). Pantalla de progreso al registrar y capa de espera al firmar. | `estado-red.js`, `pantallas/red.js`, `registrando` |
| 2 | Relación entre el sistema y el mundo real | Lenguaje de la fundación: "huella" en vez de hash, "pasar a inventario", "se queda en la fundación". Stellar explicado en palabras simples. | todas las pantallas, `core/red.js` |
| 3 | Control y libertad del usuario | Atrás y Cancelar en cada asistente; el borrador se conserva al salir; "Descartar borrador" con confirmación; los mensajes se pueden cerrar. | `acciones.js`, `ui.js` |
| 4 | Consistencia y estándares | Mismo patrón de tres pasos con indicador en Nueva donación y Asignar destino; mismos botones y mismos mensajes (`ui.js`) en toda la app. | `comun.js`, `ui.js` |
| 5 | Prevención de errores | Antes de firmar se comprueba el servidor y el saldo y, si algo falla, no se empieza. Validación de campos con mensaje claro. El paso de revisión avisa que lo escrito en la cadena no se puede borrar. `core/validar.js` rechaza campos no permitidos (ADR 0003). | `conexion.js` (`asegurarRed`), `core/validar.js` |
| 6 | Reconocer en vez de recordar | Resumen de lo escrito en la revisión, vista previa del mensaje al donante antes de firmar, menú del rol siempre visible con la pantalla activa marcada. | `pantallas/`, `main.js` |
| 7 | Flexibilidad y eficiencia | Enter avanza al siguiente paso; enlace "Saltar al contenido" para teclado; el panel pone "Pasar a inventario" a un clic. | `acciones.js`, `index.html` |
| 8 | Diseño estético y minimalista | Baja fidelidad deliberada: una idea por pantalla, sin adornos, ayuda plegada en vez de texto largo. | `estilos.css` |
| 9 | Ayudar a reconocer, diagnosticar y recuperarse de errores | `explicarError` traduce los códigos del contrato y los fallos de red a "qué pasó y qué hacer". Al fallar el registro se vuelve a la revisión con los datos intactos. | `core/red.js`, `ui.js` |
| 10 | Ayuda y documentación | "¿Necesitas ayuda con este paso?" en los asistentes, "¿Cómo sé que es real?" para el donante y "¿Qué es Stellar?" en la pantalla Red Stellar. | `pantallas/` |

## Pendiente

- Probar con personas de la fundación (recepción, administración) y con donantes. Sin eso, esto es una revisión de expertos.
- Contraste y tamaños de letra revisados a ojo; falta una auditoría con herramienta (por ejemplo Lighthouse).
- Lector de pantalla probado solo de forma básica (roles `alert` y `status`, `aria-current`).
- Rol y permisos reales: hoy el rol es un selector.
- Deshacer: lo que ya está en la cadena no se puede deshacer. La corrección se haría con un evento nuevo, aún sin diseñar.

## Revisión 2: lo que no se entendía y cómo se arregló

Una revisión de la interfaz como persona que la usa por primera vez encontró estos problemas:

| Problema | Heurística | Cambio |
|---|---|---|
| Al abrir la app no se sabía qué era ni qué rol elegir | 2, 10 | Pantalla de inicio con tres tarjetas de rol ("Llegó una donación", "Decidir a dónde va lo recibido", "Quiero ver qué pasó con mi aporte") y el recorrido en cuatro pasos. |
| Las pantallas no decían para qué servían | 2, 6 | Una frase de introducción bajo cada título. |
| El panel mostraba números sueltos sin decir qué hacer | 6 | Caja "Qué sigue" con la próxima acción, y el aporte con su avance (Recibido, En inventario, Con destino) debajo. |
| El inventario era una tabla de 8 columnas y "se necesita" salía en verde oscuro en todo | 1, 8 | Una tarjeta por tipo con la cifra que importa, "Hace falta" o "Suficiente" con símbolo, y el detalle en una línea. |
| Términos técnicos ("huella coincide") | 2 | "Registro sin cambios"; "huella" solo se explica en "¿Cómo sé que es real?", en tres pasos numerados. |
| El donante veía primero la verificación y no lo que pasó con su aporte | 6, 8 | El mensaje y el avance van primero; el veredicto trae una frase que explica qué significa. |
| No había salida clara hacia el inicio | 3 | Enlace "← Inicio" en el menú y la marca de la cabecera lleva al inicio. |

Sigue pendiente la prueba con personas de la fundación y con donantes.
