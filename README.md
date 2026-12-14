# CredenFlow

Prototipo web para el trámite y seguimiento de credenciales estudiantiles del TecNM Campus Matehuala, desarrollado para la práctica «Automatiza tu Tec» de Fundamentos de Ingeniería de Software (SCC-1007).

**Sitio publicado:** https://bens3dor.github.io/CREDENFLOW/

Es un sitio estático (HTML, CSS y JavaScript sin frameworks ni dependencias). No requiere instalar nada para usarlo: basta abrir el enlace o el archivo `index.html`.

## Cómo probarlo

### Portal estudiantil

| Número de control | Alumno de ejemplo | NIP |
| --- | --- | --- |
| `22660101` | 5.º semestre, credencial lista para recoger | `1234` |
| `22660145` | 3.er semestre, reposición con pago pendiente | `1234` |
| `23660089` | 7.º semestre, sin solicitudes | `1234` |

Para registrarte como alumno nuevo, escribe un número de control de 8 dígitos de una generación vigente (en 2026: de la 21 a la 26). Por ejemplo, `26660500` registra a un alumno de nuevo ingreso que puede pedir la credencial «Primera vez».

### Panel de Servicios Escolares

- **No hay una clave publicada.** La primera vez que abres el panel en un navegador, el sistema te pide **crear la clave** (mínimo 8 caracteres, con letras y números). Solo se guarda su hash SHA-256 y solo en ese navegador; después se pide esa clave para entrar.
- Si olvidas la clave, borra los datos del sitio en el navegador (eso también borra las solicitudes guardadas ahí).
- El botón **Restablecer datos iniciales** recupera los registros de ejemplo (no cambia la clave).

Todos los datos de ejemplo son ficticios. Las fotos de ejemplo son siluetas genéricas. No uses datos personales ni fotografías reales en la versión pública.

## Flujo del trámite

```
En revisión ──► En impresión ──► Lista para recoger ──► Entregada
     │               │
     └───────────────┴──► Rechazada
```

- **Entregada** y **Rechazada** son estados finales. Después de ellos, el alumno inicia una solicitud nueva.
- Avanzar a cualquier estado distinto de «Rechazada» exige una fotografía válida.
- Una **Reposición** ($150 MXN) solo pasa a «En impresión» con el pago confirmado.
- El pago tiene su propio flujo:
  1. El alumno paga en caja o banco con su referencia y lo reporta en el portal. El pago queda como «Pago por verificar».
  2. Servicios Escolares lo confirma («Pagado») o indica que no lo encontró («Pago pendiente»).
- **Primera vez** es gratuita («Sin costo»). Solo la pueden pedir alumnos de nuevo ingreso en 1.er semestre, y una sola vez; una solicitud rechazada no cuenta.

El panel solo ofrece los estados permitidos desde el estado actual. Si falta alguna condición, la opción aparece deshabilitada con el motivo.

## Automatizaciones

Todas se ejecutan **dentro del navegador**, sin servidor:

| Automatización | Qué hace |
| --- | --- |
| Folio automático | Asigna `CF-<año>-<consecutivo>` sin repetir números y reinicia la numeración cada año. |
| Referencia de pago | Se deriva del folio con un dígito verificador (algoritmo de Luhn). Ejemplo: `CF-2026-002` → `REF-2026002-2`. Detecta errores de captura de un dígito. |
| Avance automático | Cuando Servicios Escolares confirma el pago de una reposición «En revisión» con fotografía válida, la solicitud pasa sola a «En impresión» y se avisa al alumno. |
| Alertas de atraso | Al abrir el panel se marcan las solicitudes con más de 3 días «En revisión» y las que llevan más de 10 días «Lista para recoger». |
| Bandeja de avisos | Cada cambio de estado o de pago queda registrado con fecha en la bandeja del alumno, dentro del portal. |
| Aviso por correo | Después de guardar un cambio o registrar una entrega, el panel ofrece **«Enviar este aviso por correo»**: abre el programa de correo de Servicios Escolares con el mensaje listo para el correo institucional del alumno. **Una persona presiona «Enviar»**: no es un envío automático desde un servidor. |
| Lote de impresión | Junta todas las credenciales «En impresión» en una hoja (2 por fila) para imprimirlas juntas, y con un clic las marca «Lista para recoger» y avisa a cada alumno. Respeta el flujo de estados. La impresión física la sigue haciendo una persona. |
| Tiempo del trámite | El panel calcula los días desde la solicitud hasta «Lista para recoger» y hasta «Entregada» (promedio y máximo), para medir el «después» contra el «antes» de 2 a 4 meses. Solo cuenta las solicitudes registradas completas en ese navegador; no usa los datos de ejemplo. |
| Validaciones | Valida el número de control, la generación y el semestre según la fecha actual, el correo `l<control>@matehuala.tecnm.mx`, el nombre (solo letras) y el NIP. |
| Foto optimizada | Antes de guardarla, la recorta al centro y la reduce a 300×380 px en JPEG, para que quepan muchas solicitudes en el almacenamiento del navegador. |

## Pruebas

Las reglas del sistema están en `core.js`, como funciones puras que también se pueden ejecutar en Node.js. Hay **97 pruebas automatizadas** con `node:test`, que viene incluido en Node.js, así que no hay dependencias que instalar:

| Archivo | Qué prueba | Pruebas |
| --- | --- | --- |
| `tests/core.test.js` | Escape de HTML contra XSS, fotos y fechas | 11 |
| `tests/status-flow.test.js` | Transiciones de estado permitidas y bloqueadas | 11 |
| `tests/generation.test.js` | Rango de generaciones y semestres según la fecha | 6 |
| `tests/request-type.test.js` | Semestre mínimo y «Primera vez» una sola vez | 9 |
| `tests/registration.test.js` | Nombre, correo institucional y carrera | 7 |
| `tests/payment.test.js` | Reporte y confirmación de pago; etiqueta «Sin costo» | 8 |
| `tests/automation.test.js` | Folio, referencia, historial, avance automático y alertas | 7 |
| `tests/state.test.js` | Validación de los datos guardados en el navegador | 6 |
| `tests/sample-data.test.js` | Coherencia de los datos de ejemplo de `app.js` | 4 |
| `tests/photo.test.js` | Recorte de la fotografía | 5 |
| `tests/hash.test.js` | Hash del NIP, reglas de la clave del panel y que no esté publicada | 8 |
| `tests/business-rules.test.js` | RN-03 solicitud única activa y RN-05 credencial digital | 5 |
| `tests/process-time.test.js` | Métrica del tiempo del trámite | 4 |
| `tests/print-batch.test.js` | Lote de impresión | 3 |
| `tests/notice-email.test.js` | Aviso por correo (`mailto:`) | 3 |

### Ejecutarlas

- **Automáticamente en GitHub:** el workflow [`.github/workflows/quality.yml`](.github/workflows/quality.yml) revisa la sintaxis de `core.js` y `app.js` y ejecuta todas las pruebas con Node 24 en cada push y pull request. El resultado aparece en la pestaña **Actions** del repositorio.
- **Con Node.js instalado:**
  ```
  npm test
  ```
  También funciona `node --test`.
- **Sin instalar Node.js, con el que trae VS Code** (PowerShell, desde la carpeta del proyecto):
  ```powershell
  $env:ELECTRON_RUN_AS_NODE=1; & "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe" --test (Get-ChildItem tests\*.test.js).FullName
  ```
  Al terminar, cierra esa terminal o ejecuta `Remove-Item Env:ELECTRON_RUN_AS_NODE`.

Las pruebas cubren las reglas de `core.js`. La interfaz (`app.js`) se verificó manualmente en el navegador. Las pruebas no reemplazan una prueba de usabilidad con usuarios reales.

## Alcance y limitaciones

Este proyecto es un **prototipo**, no un sistema institucional listo para producción. Al ser un sitio estático:

- **Los datos viven en el `localStorage` de cada navegador.** No se comparten entre computadoras ni entre personas: lo que un alumno registra en su teléfono no lo ve Servicios Escolares en otra computadora. Para eso se necesitaría un servidor con base de datos.
- **La clave del panel y el NIP no son seguridad real.** Se guarda su hash SHA-256 para no tener la clave en texto plano, pero todo el código es visible y la verificación ocurre en el navegador. Cualquiera puede saltarla desde la consola o probar las 10,000 combinaciones de un NIP. El bloqueo tras 5 intentos fallidos se reinicia al recargar la página. Un sistema real necesita autenticación en un servidor (por ejemplo, la cuenta institucional).
- **El correo no se envía solo.** El panel prepara el mensaje (`mailto:`) y una persona lo envía desde su correo. Un envío automático necesita un servidor de correo.
- **Lo que pide el alumno no llega a la computadora de Servicios Escolares.** Por lo mismo (datos en cada navegador), el paso del trámite entre alumno, caja y departamento solo se puede demostrar en un mismo navegador. Para automatizar ese paso de verdad se necesita una base de datos compartida (por ejemplo, un servidor del Tec o un servicio en la nube) con autenticación institucional.
- **No hay pago en línea.** La confirmación del pago la hace una persona de Servicios Escolares contra su comprobante.
- **Los datos no están cifrados** en el navegador.
- La credencial descargable y su código son de demostración; no tienen validez oficial.

## Estructura

```
index.html                      vistas: inicio, portal estudiantil y panel administrativo
styles.css                      estilos
core.js                         reglas del trámite y utilidades (también se usa desde Node para las pruebas)
app.js                          interfaz: portal del alumno, panel de Servicios Escolares y credencial en canvas
tests/                          pruebas automatizadas (node:test)
.github/workflows/quality.yml   verificación automática en GitHub Actions
```

## Historial de correcciones

Cada corrección está en su propio commit; el detalle del problema, el cambio y la verificación está en el mensaje de cada commit (`git log`).

| Hallazgo | Corrección |
| --- | --- |
| V1 | `escapeHtml` no escapaba nada; un nombre con HTML se ejecutaba (XSS). |
| L3, L4, L5 | Flujo de estados con reglas: no se entrega una solicitud rechazada, no se imprime sin pago y no se regresa desde «Entregada». |
| L1 | El rango de generaciones ya no está fijo en 21–26: se calcula con la fecha actual. |
| N1 | Semestre mínimo según la generación; «Primera vez» una sola vez por alumno. |
| V4, L8 | Registro con correo institucional obligatorio y nombre solo con letras. |
| V5 | El alumno reporta el pago y Servicios Escolares lo confirma. |
| L6 | Automatizaciones dentro del navegador (tabla de arriba). |
| V6 | Los datos guardados se validan contra las listas permitidas, no solo por tipo. |
| L2, N2 | Datos de ejemplo coherentes con las reglas y con fotografía. |
| N3 | Fotografía reducida antes de guardarla. |
| N4, N5 | La búsqueda del panel ya no borra lo que se está escribiendo; «Primera vez» se muestra como «Sin costo». |
| V2 | La clave del panel se guarda como hash, con su limitación documentada. |
| V3 | NIP del alumno, con su limitación documentada. |
| L9 | Las pruebas y el workflow de GitHub Actions ahora sí están en el repositorio. |

### Revisión entre pares del 10 de diciembre de 2026

Se trabajó en la rama `correcciones-revision-10dic`, un commit por observación, y se unió a `main` con un merge.

| Observación | Corrección |
| --- | --- |
| RN-03 y RN-05 sin prueba automatizada | Reglas movidas a `core.js` (`hasActiveRequest`, `canDownloadCredential`) con 5 pruebas. |
| Falta el tiempo del trámite antes y después | El panel mide los días de solicitud a lista y a entrega. |
| Imprimir sigue siendo el cuello de botella | Lote de impresión: hoja con todas las credenciales y cambio de estado en grupo. |
| Los avisos no salen del sistema | Aviso por correo con `mailto:` desde el panel. |
| Clave del panel publicada en el README | Ya no hay clave fija: se crea en cada navegador la primera vez. |
| Datos solo en el navegador | Sigue como limitación documentada (requiere servidor). |
