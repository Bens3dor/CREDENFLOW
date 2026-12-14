# CredenFlow

Prototipo web para el trámite y seguimiento de credenciales estudiantiles del TecNM Campus Matehuala, desarrollado para la práctica «Automatiza tu Tec» de Fundamentos de Ingeniería de Software (SCC-1007).

**Sitio publicado:** https://bens3dor.github.io/CREDENFLOW/

Es un sitio estático (HTML, CSS y JavaScript sin frameworks ni dependencias). No requiere instalar nada para usarlo: basta abrir el enlace o el archivo `index.html`. En ese modo los datos se guardan en cada navegador.

Para que **el alumno y Servicios Escolares vean los mismos datos** desde equipos distintos hay un **servidor de prueba con base de datos compartida** (`server/`), que también usa solo Node.js, sin dependencias. Ver [Base de datos compartida de prueba](#base-de-datos-compartida-de-prueba).

## Cómo probarlo

### Portal estudiantil

| Número de control | Alumno de ejemplo | NIP |
| --- | --- | --- |
| `22660101` | 5.º semestre, credencial digital lista para descargar | `1234` |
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
En revisión ──► Credencial lista ──(el alumno la descarga)──► Entregada
     │
     └──► Rechazada
```

- **La credencial es digital.** La plataforma no imprime ni entrega en ventanilla: el alumno la descarga y la guarda en su celular; **imprimirla es decisión del alumno**, fuera del sistema. Así se elimina la espera de impresión y de entrega.
- **Entregada** se marca sola la primera vez que el alumno descarga su credencial (con fecha y aviso en su bandeja). Servicios Escolares no la registra a mano.
- **Entregada** y **Rechazada** son estados finales. Después de ellos, el alumno inicia una solicitud nueva.
- Avanzar a cualquier estado distinto de «Rechazada» exige una fotografía válida.
- Una **Reposición** ($150 MXN) solo queda «Credencial lista» con el pago confirmado. Una **Primera vez** la aprueba Servicios Escolares al revisar la foto.
- El pago tiene su propio flujo:
  1. El alumno paga en caja o banco con su referencia y lo reporta en el portal. El pago queda como «Pago por verificar».
  2. Servicios Escolares lo confirma («Pagado») o indica que no lo encontró («Pago pendiente»).
- **Primera vez** es gratuita («Sin costo»). Solo la pueden pedir alumnos de nuevo ingreso en 1.er semestre, y una sola vez; una solicitud rechazada no cuenta.

El panel solo ofrece los estados permitidos desde el estado actual. Si falta alguna condición, la opción aparece deshabilitada con el motivo.

## Automatizaciones

Se ejecutan **dentro del navegador**; con el servidor de prueba, además, los cambios llegan a todos los equipos:

| Automatización | Qué hace |
| --- | --- |
| Folio automático | Asigna `CF-<año>-<consecutivo>` sin repetir números y reinicia la numeración cada año. |
| Referencia de pago | Se deriva del folio con un dígito verificador (algoritmo de Luhn). Ejemplo: `CF-2026-002` → `REF-2026002-2`. Detecta errores de captura de un dígito. |
| Avance automático | Cuando Servicios Escolares confirma el pago de una reposición «En revisión» con fotografía válida, la credencial digital queda lista sola y se avisa al alumno. |
| Entrega digital | La primera vez que el alumno descarga su credencial, la solicitud pasa sola a «Entregada» con su fecha y aviso. |
| Alertas de atraso | Al abrir el panel se marcan las solicitudes con más de 3 días «En revisión» y las credenciales con más de 10 días «Credencial lista» sin descargar. |
| Bandeja de avisos | Cada cambio de estado o de pago queda registrado con fecha en la bandeja del alumno, dentro del portal. |
| Aviso por correo | Después de guardar un cambio, el panel ofrece **«Enviar este aviso por correo»**: abre el programa de correo de Servicios Escolares con el mensaje listo para el correo institucional del alumno. **Una persona presiona «Enviar»**: no es un envío automático desde un servidor. |
| Base de datos compartida | Con `server/servidor.js`, alumnos y solicitudes se guardan en el servidor y cada navegador revisa cada 4 segundos si hubo cambios: lo que el alumno pide en su celular aparece en el panel sin recargar, y lo que aprueba el departamento le llega al alumno. Si dos personas guardan al mismo tiempo, no se borran los cambios del otro: el segundo recibe la versión más reciente. |
| Tiempo del trámite | El panel calcula los días desde la solicitud hasta «Credencial lista» y hasta que el alumno la descarga (promedio y máximo), para medir el «después» contra el «antes» de 2 a 4 meses. Con el servidor de prueba cuenta todas las solicitudes de la base compartida; sin él, solo las de ese navegador. No usa los datos de ejemplo sin registro completo. |
| Validaciones | Valida el número de control, la generación y el semestre según la fecha actual, el correo `l<control>@matehuala.tecnm.mx`, el nombre (solo letras) y el NIP. |
| Foto optimizada | Antes de guardarla, la recorta al centro y la reduce a 300×380 px en JPEG, para que quepan muchas solicitudes en el almacenamiento del navegador. |

## Pruebas

Las reglas del sistema están en `core.js`, como funciones puras que también se pueden ejecutar en Node.js. Hay **105 pruebas automatizadas** con `node:test`, que viene incluido en Node.js, así que no hay dependencias que instalar:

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
| `tests/hash.test.js` | Hash del NIP (también sin `crypto.subtle`), reglas de la clave del panel y que no esté publicada | 10 |
| `tests/business-rules.test.js` | RN-03 solicitud única activa y RN-05 credencial digital | 5 |
| `tests/process-time.test.js` | Métrica del tiempo del trámite | 4 |
| `tests/digital-delivery.test.js` | Credencial solo digital, entrega al descargar y datos del flujo anterior | 4 |
| `tests/shared-db.test.js` | Base de datos compartida: versiones, conflictos, validación y servidor HTTP | 5 |
| `tests/notice-email.test.js` | Aviso por correo (`mailto:`) | 3 |

### Ejecutarlas

- **Automáticamente en GitHub:** el workflow [`.github/workflows/quality.yml`](.github/workflows/quality.yml) revisa la sintaxis de `core.js`, `app.js` y `server/` y ejecuta todas las pruebas con Node 24 en cada push y pull request. El resultado aparece en la pestaña **Actions** del repositorio.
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

## Base de datos compartida de prueba

Sirve para demostrar el trámite completo entre el alumno y Servicios Escolares en equipos distintos. **Es de prueba: no uses datos reales.**

1. En la computadora que hará de servidor, desde la carpeta del proyecto:
   - Con Node.js instalado: `npm start`
   - Sin Node.js, con el de VS Code (PowerShell):
     ```powershell
     $env:ELECTRON_RUN_AS_NODE=1; & "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe" server\servidor.js
     ```
2. La consola muestra las direcciones. Servicios Escolares abre `http://localhost:3000/` y el alumno abre desde su celular `http://<IP de la computadora>:3000/` (misma red Wi-Fi). Si Windows pregunta por el firewall, permite el acceso en redes privadas. Usa la IP de tu red Wi-Fi (normalmente `192.168.x.x`); una que empieza con `169.254.` es de un adaptador sin red y el celular no la alcanza.
   Al abrir el sitio por la IP (http), el navegador no ofrece `crypto.subtle`; en ese caso el NIP se protege con un SHA-256 propio de `core.js`, que da el mismo resultado.
3. Arriba de cada página aparece «Base de datos compartida de prueba: conectada». Los datos quedan en `datos/credenflow-db.json` (no se sube a GitHub).

Qué hace y qué no:

- Antes de guardar, el servidor valida los datos con las mismas reglas de `core.js`; datos alterados se rechazan.
- Cada guardado tiene un número de versión; si alguien guardó antes, el servidor responde «conflicto» y el navegador carga la versión más reciente en lugar de borrar los cambios del otro.
- Solo publica `index.html`, `styles.css`, `core.js` y `app.js`; el archivo de datos no se puede descargar.
- **No tiene usuarios ni contraseñas en el servidor, no usa HTTPS y no cifra los datos.** Cualquiera en la misma red podría leer o cambiar la información. Para usarlo en el Tec se necesita la cuenta institucional (por ejemplo, Power Apps con una lista de SharePoint, como recomienda el libro) o un servidor del Tec con autenticación.
- GitHub Pages no puede ejecutar este servidor: el sitio publicado sigue en modo local.

## Alcance y limitaciones

Este proyecto es un **prototipo**, no un sistema institucional listo para producción. Al ser un sitio estático:

- **En el sitio publicado los datos viven en el `localStorage` de cada navegador** y no se comparten entre equipos. Para compartirlos está el servidor de prueba de la sección anterior, que no tiene seguridad para datos reales.
- **La clave del panel y el NIP no son seguridad real.** Se guarda su hash SHA-256 para no tener la clave en texto plano, pero todo el código es visible y la verificación ocurre en el navegador. Cualquiera puede saltarla desde la consola o probar las 10,000 combinaciones de un NIP. El bloqueo tras 5 intentos fallidos se reinicia al recargar la página. Un sistema real necesita autenticación en un servidor (por ejemplo, la cuenta institucional).
- **El correo no se envía solo.** El panel prepara el mensaje (`mailto:`) y una persona lo envía desde su correo. Un envío automático necesita un servidor de correo.
- **No hay pago en línea.** La confirmación del pago la hace una persona de Servicios Escolares contra su comprobante.
- **Los datos no están cifrados** en el navegador.
- La credencial descargable y su código son de demostración; no tienen validez oficial. Para que una credencial digital sea oficial, el Tec tendría que validarla (por ejemplo, con un código que se verifique en un sitio institucional).

## Estructura

```
index.html                      vistas: inicio, portal estudiantil y panel administrativo
styles.css                      estilos
core.js                         reglas del trámite y utilidades (también se usa desde Node para las pruebas)
app.js                          interfaz: portal del alumno, panel de Servicios Escolares y credencial en canvas
server/servidor.js              servidor de prueba: publica el sitio y la base de datos compartida
server/almacen.js               base de datos compartida en un archivo JSON, con versiones y validación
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
| Imprimir sigue siendo el cuello de botella | Primero se hizo un lote de impresión; después se quitó la impresión: la credencial es digital y el alumno decide si la imprime. |
| Los avisos no salen del sistema | Aviso por correo con `mailto:` desde el panel. |
| Clave del panel publicada en el README | Ya no hay clave fija: se crea en cada navegador la primera vez. |
| Datos solo en el navegador | Servidor de prueba con base de datos compartida (`server/`), con 5 pruebas. Sin seguridad para datos reales. |
