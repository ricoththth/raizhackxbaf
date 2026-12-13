# Aplicación por pantallas (baja fidelidad)

Versión del prototipo con el recorrido completo por rol, conectada al contrato en testnet. Sustituye a la pantalla única de `web/prototipo/`, que se conserva como referencia.

## Cómo correrla

Requisitos: Node 18+, la Stellar CLI y la identidad `fundacion` con fondos en testnet (ver `stellar/README.md`).

```powershell
node web/prototipo/server.js
```

Abre http://localhost:5173/app/. El servidor es el mismo del prototipo: sirve la página y firma en testnet; la clave nunca llega al navegador.

## Pantallas

| Rol | Pantallas |
|---|---|
| Recepción | Panel del día · Nueva donación (donante, ítems, revisión) · Registrando en Stellar · Comprobante con QR |
| Administración | Inventario · Asignar destino (aportes, destino, confirmar) · Impacto · Red Stellar |
| Donante | Mis aportes · Mi aporte con verificación · ¿Cómo sé que es real? · Lo que hace falta hoy |

## Estructura

```
index.html, estilos.css   cascarón y estilos de baja fidelidad
main.js, router.js        arranque y tabla de rutas por rol
pantallas/                una función por pantalla, solo devuelve HTML
acciones.js               botones y campos (oyentes guiados por data-*)
conexion.js               servidor local y core: registrar y cambiar de estado
verificacion.js           recalcula la cadena con core y la compara con el contrato
datos.js                  localStorage como base de datos y borradores de los asistentes
```

La lógica compartida (hash, cadena, validación, destinos, mensajes, inventario e impacto) vive en `core/` y tiene pruebas.

## Limitaciones

- Cada paso es una transacción real y tarda unos segundos. El estado se aplica a todos los ítems de un aporte a la vez.
- El QR y la notificación al donante están simulados.
- No hay inicio de sesión: el rol es un selector. Solo para desarrollo local.
- Los beneficiarios nunca se identifican por nombre (ADR 0003).

## Estado de Stellar y usabilidad

La cabecera muestra siempre si el servidor y la cuenta de Stellar responden, y la pantalla **Red Stellar** (Administración) detalla la cuenta, el saldo, el contrato y las últimas transacciones. El servidor expone `GET /api/estado` con solo datos públicos. Cómo se aplican las 10 heurísticas de Nielsen: [docs/usabilidad-nielsen.md](../../docs/usabilidad-nielsen.md).
