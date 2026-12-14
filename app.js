const STORAGE_KEY = "credenflow_portal_v2";
// V2 y revisión del 10 dic: ya no hay una clave fija publicada. La primera vez
// que se abre el panel en un navegador se crea la clave y solo se guarda su
// hash SHA-256 en ese navegador. No es seguridad real (ver README): en un
// sitio estático todo el código es visible y la validación ocurre aquí.
const ADMIN_HASH_STORAGE_KEY = "credenflow_admin_hash_v1";
const MAX_PHOTO_SIZE_BYTES = 1024 * 1024;
const REPLACEMENT_FEE_MXN = 150;
const {
  CONTROL_NUMBER_PATTERN,
  REQUEST_STATUSES,
  REQUEST_TYPES,
  SEMESTER_OPTIONS,
  CAREER_OPTIONS,
  getInstitutionalEmail,
  isValidInstitutionalEmail,
  normalizeStudentName,
  isValidStudentName,
  getNextStatuses,
  validateStatusTransition,
  validatePaymentTransition,
  formatPaymentRef,
  getPaymentLabel,
  REVIEW_ALERT_DAYS,
  DOWNLOAD_ALERT_DAYS,
  generateFolio,
  getPaymentReference,
  appendHistory,
  applyStatusChange,
  getAutomaticNextStatus,
  getOverdueRequests,
  hasActiveRequest,
  canDownloadCredential,
  getProcessTimeStats,
  markCredentialDownloaded,
  buildNoticeMailto,
  isValidControlGeneration,
  getInvalidGenerationMessage,
  getAllowedSemestersForControl,
  isSemesterAllowedForControl,
  getAllowedRequestTypes,
  checkRequestTypeAllowed,
  hasUsedFirstTimeRequest,
  resolvePaymentStatus,
  escapeHtml,
  getLocalDate,
  getSafePhotoData,
  isValidState,
  migrateState,
  PHOTO_OUTPUT_WIDTH,
  PHOTO_OUTPUT_HEIGHT,
  PHOTO_OUTPUT_QUALITY,
  getCoverCrop,
  sha256Hex,
  MIN_ADMIN_PASSCODE_LENGTH,
  isValidAdminPasscode,
  isValidHash,
  MAX_NIP_ATTEMPTS,
  isValidNip,
  getNipHash
} = window.CredenFlowCore;

// Siluetas genéricas para los datos de ejemplo (no son fotografías de personas reales).
const SAMPLE_PHOTO_BLUE =
  "data:image/jpeg;base64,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";
const SAMPLE_PHOTO_TEAL =
  "data:image/jpeg;base64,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";

const DEFAULT_DATA = {
  students: [
    {
      control: "22660101",
      name: "Ana Sofía Mendoza Cruz",
      career: "Ing. en Sistemas Computacionales",
      semester: "5.º semestre",
      email: "l22660101@matehuala.tecnm.mx",
      nipHash: "7009cf8a0b76dcad5a697c2f834363c12ded531e18ef362bb22fb422cdee5ca9" // NIP de ejemplo 1234
    },
    {
      control: "22660145",
      name: "Carlos Eduardo Ramírez Torres",
      career: "Ing. Industrial",
      semester: "3.er semestre",
      email: "l22660145@matehuala.tecnm.mx",
      nipHash: "6f9ae944bf6793a571bbee3f4f1d30009f492b8f9ac0ed8bc8979469badbf481" // NIP de ejemplo 1234
    },
    {
      control: "23660089",
      name: "Valeria Hernández López",
      career: "Ing. en Gestión Empresarial",
      semester: "7.º semestre",
      email: "l23660089@matehuala.tecnm.mx",
      nipHash: "1d01fdb1ecc92351945335825a8803bbd3963334be1e5202310cd72b463b31b4" // NIP de ejemplo 1234
    }
  ],
  requests: [
    {
      folio: "CF-2026-001",
      studentControl: "22660101",
      type: "Reposición",
      status: "Credencial lista",
      paymentStatus: "Pagado",
      paymentRef: "REF-2026001-4 (Pagado)",
      photoData: SAMPLE_PHOTO_BLUE,
      notice: "Tu credencial digital está lista. Descárgala en tu celular; si quieres, también puedes imprimirla.",
      createdAt: "2026-11-12",
      deliveredAt: null
    },
    {
      folio: "CF-2026-002",
      studentControl: "22660145",
      type: "Reposición",
      status: "En revisión",
      paymentStatus: "Pago pendiente",
      paymentRef: "REF-2026002-2 (Pago pendiente)",
      photoData: SAMPLE_PHOTO_TEAL,
      notice: "Tu solicitud se encuentra en revisión por parte del personal de Servicios Escolares.",
      createdAt: "2026-11-14",
      deliveredAt: null
    }
  ]
};

function normalizeState(state) {
  state.requests.forEach((request) => {
    request.paymentStatus = resolvePaymentStatus(request);
    // Solicitudes guardadas antes de la bandeja de avisos: se crea su primer
    // registro con el aviso vigente para no perder información.
    if (!Array.isArray(request.history) || request.history.length === 0) {
      request.history = [
        {
          date: request.statusChangedAt || request.createdAt,
          status: request.status,
          paymentStatus: request.paymentStatus,
          message: request.notice
        }
      ];
    }
  });
  return state;
}

function showAppNotice(message, isError = false) {
  const notice = document.getElementById("app-notice");
  if (!notice) return;

  notice.textContent = message;
  notice.hidden = !message;
  notice.classList.toggle("app-notice-error", isError);
}

function cloneDefaultData() {
  return normalizeState(JSON.parse(JSON.stringify(DEFAULT_DATA)));
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return cloneDefaultData();
    }

    const parsed = JSON.parse(saved);
    const migrated = migrateState(parsed);
    if (isValidState(migrated)) return normalizeState(migrated);

    console.error("CredenFlow: los datos guardados no tienen el formato esperado.");
    showAppNotice("Los datos guardados no son válidos. Se mostrarán los datos de demostración.", true);
  } catch (error) {
    console.error("CredenFlow: no fue posible leer los datos guardados.", error);
    showAppNotice("No fue posible leer el almacenamiento local. Los cambios podrían no conservarse.", true);
  }

  return cloneDefaultData();
}

function saveState(state, preserveNotice = false) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    pushSharedState();
    if (!preserveNotice) {
      showAppNotice("");
    }
    return true;
  } catch (error) {
    if (sharedDb.enabled) {
      pushSharedState();
      return true;
    }
    console.error("CredenFlow: no fue posible guardar los cambios.", error);
    showAppNotice(
      "No se pudieron guardar los cambios en este navegador. Libera espacio o habilita el almacenamiento local.",
      true
    );
    return false;
  }
}

// ---------------------------------------------------------------------------
// Base de datos compartida DE PRUEBA (server/servidor.js).
// Si el sitio se abre desde ese servidor, alumnos y solicitudes se guardan
// también en el servidor: el alumno (en su celular) y Servicios Escolares (en
// su computadora) ven los mismos datos. Cada navegador consulta cada pocos
// segundos si hubo cambios. Si el sitio se abre desde GitHub Pages o como
// archivo, no hay servidor y todo sigue en el navegador (modo local).
// ---------------------------------------------------------------------------
const SHARED_DB_URL = "api/estado";
const SHARED_POLL_MS = 4000;
const sharedDb = { enabled: false, version: 0, queue: Promise.resolve(), saving: 0, needsRender: false };

function setSyncStatus(text, isError = false) {
  const el = document.getElementById("sync-status");
  if (!el) return;
  el.textContent = text;
  el.hidden = !text;
  el.classList.toggle("sync-status-error", isError);
}

function isUserTyping() {
  const el = document.activeElement;
  return Boolean(el && el.closest && el.closest(".view") && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

// Vuelve a dibujar la vista abierta con los datos nuevos. Si la persona está
// escribiendo, espera para no borrarle lo que captura.
function refreshActiveView() {
  if (isUserTyping()) {
    sharedDb.needsRender = true;
    return;
  }
  sharedDb.needsRender = false;
  const active = document.querySelector(".view.active");
  if (!active) return;
  if (active.id === "view-student") renderStudentPortal();
  if (active.id === "view-admin") renderAdminPanel();
}

function applySharedRecord(record) {
  if (!record || !Number.isInteger(record.version)) return false;
  sharedDb.version = record.version;
  if (!record.state) return false;
  const migrated = migrateState(record.state);
  if (!isValidState(migrated)) {
    setSyncStatus("La base compartida tiene datos que no cumplen las reglas; se siguen usando los de este navegador.", true);
    return false;
  }
  appState = normalizeState(migrated);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (error) {
    // La copia local es solo un respaldo; la base compartida ya tiene los datos.
  }
  refreshActiveView();
  return true;
}

function pushSharedState() {
  if (!sharedDb.enabled) return;
  sharedDb.saving += 1;
  sharedDb.queue = sharedDb.queue
    .then(async () => {
      const response = await fetch(SHARED_DB_URL, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseVersion: sharedDb.version, state: appState })
      });
      const data = await response.json();
      if (response.ok) {
        sharedDb.version = data.version;
        setSyncStatus(`Base de datos compartida de prueba: conectada (versión ${data.version}).`);
      } else if (response.status === 409) {
        applySharedRecord(data);
        showAppNotice(
          "Otra persona guardó cambios al mismo tiempo. Se cargó la versión más reciente; revisa y repite tu último cambio si hace falta.",
          true
        );
      } else {
        setSyncStatus(`La base compartida no aceptó el cambio: ${data.error || response.status}.`, true);
      }
    })
    .catch(() => {
      setSyncStatus("Sin conexión con la base compartida: el último cambio quedó solo en este navegador.", true);
    })
    .finally(() => {
      sharedDb.saving -= 1;
    });
}

async function pollSharedState() {
  if (!sharedDb.enabled || sharedDb.saving > 0) return;
  try {
    const response = await fetch(`${SHARED_DB_URL}?version=${sharedDb.version}`, { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    if (data.changed && sharedDb.saving === 0) applySharedRecord(data);
    else if (sharedDb.needsRender) refreshActiveView();
    setSyncStatus(`Base de datos compartida de prueba: conectada (versión ${sharedDb.version}).`);
  } catch (error) {
    setSyncStatus("Sin conexión con la base compartida. Se reintentará en unos segundos.", true);
  }
}

async function initSharedDb() {
  if (!/^https?:$/.test(location.protocol) || typeof fetch !== "function") {
    setSyncStatus("Modo local: los datos se guardan solo en este navegador.");
    return;
  }
  try {
    const response = await fetch(SHARED_DB_URL, { cache: "no-store" });
    const isJson = (response.headers.get("Content-Type") || "").includes("application/json");
    if (!response.ok || !isJson) throw new Error("sin servidor");
    const record = await response.json();
    sharedDb.enabled = true;
    if (record.state) {
      applySharedRecord(record);
    } else {
      // Base nueva: se llena con los datos de este navegador.
      sharedDb.version = record.version;
      pushSharedState();
    }
    setSyncStatus(`Base de datos compartida de prueba: conectada (versión ${sharedDb.version}).`);
    setInterval(pollSharedState, SHARED_POLL_MS);
  } catch (error) {
    setSyncStatus("Modo local: los datos se guardan solo en este navegador (sin servidor de base compartida).");
  }
}

let appState = loadState();
let activeStudentControl = null;
let pendingControlLookup = "";
let isAdminAuthenticated = false;
let adminSearchQuery = "";
let adminStatusFilter = "ALL";
// Corrección 13 (N4): borradores del panel por folio (estado elegido, motivo
// de rechazo y aviso). La búsqueda vuelve a dibujar la tabla en cada tecla; sin
// esto se perdía lo que el personal estaba escribiendo y aún no guardaba.
const adminRowDrafts = {};

function getAdminRowDraft(folio) {
  if (!adminRowDrafts[folio]) adminRowDrafts[folio] = {};
  return adminRowDrafts[folio];
}

// NAVEGACIÓN ENTRE VISTAS
function showView(viewName) {
  document.querySelectorAll(".view").forEach((sec) => sec.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  if (viewName === "student") renderStudentPortal();
  if (viewName === "admin") renderAdminPanel();
}

document.querySelectorAll("[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => showView(btn.dataset.view));
});

document.getElementById("go-home").addEventListener("click", () => showView("home"));

// MODAL DE CORREO INSTITUCIONAL
const emailModal = document.getElementById("email-modal");
const emailModalBody = document.getElementById("email-modal-body");
let previousFocusElement = null;

function closeEmailPreview() {
  emailModal.classList.remove("open");
  emailModal.setAttribute("aria-hidden", "true");
  if (previousFocusElement instanceof HTMLElement && previousFocusElement.isConnected) {
    previousFocusElement.focus();
  }
}

document.getElementById("close-email-modal").addEventListener("click", closeEmailPreview);

emailModal.addEventListener("click", (e) => {
  if (e.target === emailModal) {
    closeEmailPreview();
  }
});

emailModal.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;

  const focusableElements = Array.from(
    emailModal.querySelectorAll("button:not([disabled]), a[href], input:not([disabled]), select:not([disabled])")
  ).filter((element) => element.offsetParent !== null);
  if (focusableElements.length === 0) return;

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault();
    lastElement.focus();
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && emailModal.classList.contains("open")) {
    closeEmailPreview();
  }
});

// fromAdmin: el panel de Servicios Escolares además ofrece enviar el aviso
// por correo real (enlace mailto: que abre el programa de correo).
function openEmailPreview(student, request, cardImageUrl, fromAdmin = false) {
  const mailtoUrl = fromAdmin ? buildNoticeMailto(student, request) : "";
  const sendHtml = mailtoUrl
    ? `<div style="margin-top:14px; display:flex; flex-direction:column; gap:6px;">
         <a class="btn btn-primary" href="${escapeHtml(mailtoUrl)}" style="text-align:center;">Enviar este aviso por correo</a>
         <span class="muted" style="font-size:0.78rem;">Abre tu programa de correo con el mensaje listo para ${escapeHtml(student.email)}. La credencial adjunta se agrega a mano si se desea.</span>
       </div>`
    : fromAdmin
    ? `<p class="muted" style="font-size:0.8rem; margin-top:12px;">No se puede enviar por correo: el alumno no tiene un correo institucional válido.</p>`
    : `<p class="muted" style="font-size:0.8rem; margin-top:12px;">Vista previa: el aviso por correo lo envía Servicios Escolares.</p>`;

  const attachmentHtml = cardImageUrl
    ? `<div style="margin-top:12px;">
         <div style="font-size:0.82rem; font-weight:600; margin-bottom:6px;">Adjunto: Credencial_${escapeHtml(student.control)}.png</div>
         <img src="${escapeHtml(cardImageUrl)}" alt="Credencial adjunta" style="width:100%; max-width:340px; border-radius:8px; border:1px solid var(--border);" />
       </div>`
    : `<p class="muted" style="font-size:0.85rem; margin-top:8px;">La imagen digital de tu credencial estará adjunta cuando el trámite pase a <strong>Credencial lista</strong>.</p>`;

  emailModalBody.innerHTML = `
    <div class="email-meta">
      <div><strong>Para:</strong> ${escapeHtml(student.email)}</div>
      <div><strong>Asunto:</strong> CredenFlow · Actualización de credencial (${escapeHtml(request.folio)})</div>
      <div><strong>Estado actual:</strong> ${escapeHtml(request.status)}</div>
    </div>
    <p>Hola <strong>${escapeHtml(student.name)}</strong>,</p>
    <p>${escapeHtml(request.notice)}</p>
    <p style="margin-bottom:0;"><strong>Folio:</strong> ${escapeHtml(request.folio)} · <strong>Trámite:</strong> ${escapeHtml(request.type)}</p>
    ${attachmentHtml}
    ${sendHtml}
  `;

  previousFocusElement = document.activeElement;
  emailModal.classList.add("open");
  emailModal.setAttribute("aria-hidden", "false");
  document.getElementById("close-email-modal").focus();
}

// GENERAR IMAGEN PNG DE LA CREDENCIAL EN CANVAS
function generateCredentialPng(student, request, callback) {
  const canvas = document.getElementById("id-card-canvas");
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Fondo institucional
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, "#1e3a8a");
  grad.addColorStop(1, "#0f172a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Banda superior turquesa
  ctx.fillStyle = "#0d9488";
  ctx.fillRect(0, 0, canvas.width, 14);

  // Encabezado
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 18px 'Segoe UI', sans-serif";
  ctx.fillText("TECNOLÓGICO NACIONAL DE MÉXICO", 28, 52);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "14px 'Segoe UI', sans-serif";
  ctx.fillText("CAMPUS MATEHUALA · CREDENCIAL ESTUDIANTIL", 28, 76);

  // Recuadro de foto
  const drawRestOfCard = (photoImg) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(28, 102, 145, 180);

    if (photoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(32, 106, 137, 172);
      ctx.clip();
      ctx.drawImage(photoImg, 32, 106, 137, 172);
      ctx.restore();
    } else {
      ctx.fillStyle = "#1e3a8a";
      ctx.font = "bold 16px 'Segoe UI', sans-serif";
      ctx.fillText("FOTOGRAFÍA", 50, 188);
      ctx.font = "12px 'Segoe UI', sans-serif";
      ctx.fillText("ESTUDIANTIL", 56, 208);
    }

    // Datos del alumno
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px 'Segoe UI', sans-serif";
    ctx.fillText(student.name, 198, 132, 300);

    ctx.fillStyle = "#5eead4";
    ctx.font = "bold 16px 'Segoe UI', sans-serif";
    ctx.fillText(`No. de Control: ${student.control}`, 198, 166);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "16px 'Segoe UI', sans-serif";
    ctx.fillText(`Carrera: ${student.career}`, 198, 198, 300);
    ctx.fillText(`Nivel: ${student.semester}`, 198, 228);
    ctx.fillText(`Folio: ${request.folio} · Estatus: ${request.status}`, 198, 258);

    // Código de validación visual a la derecha
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(510, 295, 140, 96);
    ctx.fillStyle = "#0f172a";
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 7; c++) {
        if ((r + c) % 2 === 0 || (r * c) % 3 === 0) {
          ctx.fillRect(524 + c * 16, 305 + r * 12, 11, 8);
        }
      }
    }
    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.fillText(`DEMO-${request.folio}`, 518, 382);

    // Pie institucional
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px 'Segoe UI', sans-serif";
    ctx.fillText(`Correo registrado: ${student.email}`, 28, 380, 620);

    callback(canvas.toDataURL("image/png"));
  };

  const photoData = getSafePhotoData(request.photoData);
  if (photoData) {
    const img = new Image();
    img.onload = () => drawRestOfCard(img);
    img.onerror = () => drawRestOfCard(null);
    img.src = photoData;
  } else {
    drawRestOfCard(null);
  }
}

function getStatusBadge(status) {
  if (status === "Credencial lista" || status === "Entregada") {
    return `<span class="badge badge-success">${escapeHtml(status)}</span>`;
  }
  if (status === "Rechazada") {
    return `<span class="badge badge-danger">${escapeHtml(status)}</span>`;
  }
  return `<span class="badge badge-warn">${escapeHtml(status)}</span>`;
}

function getPaymentStatusBadge(paymentStatus) {
  // Corrección 13 (N5): "Primera vez" es gratuita; se muestra "Sin costo".
  if (paymentStatus === "Sin costo") {
    return `<span class="badge badge-success">Sin costo</span>`;
  }
  if (paymentStatus === "Pagado") {
    return `<span class="badge badge-success">Pagado</span>`;
  }
  if (paymentStatus === "Pago por verificar") {
    return `<span class="badge badge-warn">Pago por verificar</span>`;
  }
  return `<span class="badge badge-warn">Pago pendiente</span>`;
}

// PORTAL ESTUDIANTIL (ACCESO POR NÚMERO DE CONTROL + REGISTRO)
function renderStudentPortal() {
  const container = document.getElementById("student-content");

  if (!activeStudentControl) {
    container.innerHTML = `
      <div class="card" style="max-width:560px; margin:0 auto;">
        <span class="pill">Acceso Estudiantil</span>
        <h2 style="margin:10px 0 6px;">Ingresa con tu Número de Control</h2>
        <p class="muted" style="margin-bottom:18px;">
          Escribe tu número de control para consultar tu expediente o registrarte si es tu primera vez en el portal.
        </p>
        <form id="lookup-student-form" style="display:flex; gap:10px; flex-wrap:wrap;">
          <input
            type="text"
            id="lookup-control-input"
            aria-label="Número de control"
            value="${escapeHtml(pendingControlLookup)}"
            inputmode="numeric"
            maxlength="8"
            pattern="[0-9]{8}"
            placeholder="Ej. 22660101 o tu número de control"
            required
            style="flex:1; min-width:200px;"
          />
          <button type="submit" class="btn btn-primary">Continuar</button>
        </form>
        <p class="muted" style="margin-top:14px; font-size:0.82rem;">
          Cuentas de ejemplo registradas: <strong>22660101</strong>, <strong>22660145</strong>, <strong>23660089</strong>, con NIP de ejemplo <strong>1234</strong> (o ingresa un número nuevo para registrarte).
        </p>
      </div>
    `;

    document.getElementById("lookup-student-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const ctrl = document.getElementById("lookup-control-input").value.trim();
      if (!CONTROL_NUMBER_PATTERN.test(ctrl)) {
        showAppNotice("El número de control debe contener exactamente 8 dígitos.", true);
        return;
      }
      // Un alumno ya registrado siempre puede consultar su expediente, aunque su
      // generación ya no esté en el rango vigente. El rango solo aplica a
      // registros nuevos.
      const existing = appState.students.find((s) => s.control === ctrl);
      if (!existing && !isValidControlGeneration(ctrl)) {
        showAppNotice(getInvalidGenerationMessage(), true);
        return;
      }
      showAppNotice("");
      pendingControlLookup = ctrl;

      if (existing) {
        renderStudentNipForm(existing);
      } else {
        renderStudentRegistrationForm(ctrl);
      }
    });
    return;
  }

  const student = appState.students.find((s) => s.control === activeStudentControl);
  if (!student) {
    activeStudentControl = null;
    renderStudentPortal();
    return;
  }

  const myRequests = appState.requests.filter((r) => r.studentControl === student.control);
  const latestReq = myRequests[myRequests.length - 1];
  const hasPendingRequest = hasActiveRequest(student.control, appState.requests);

  const canSeeCard = canDownloadCredential(latestReq);

  let credentialSectionHtml = "";
  if (canSeeCard) {
    const photoData = getSafePhotoData(latestReq.photoData);
    const photoMarkup = photoData
      ? `<img src="${escapeHtml(photoData)}" alt="Fotografía de ${escapeHtml(student.name)}" class="credential-photo" />`
      : `<div class="credential-photo-placeholder" role="img" aria-label="Sin fotografía">CF</div>`;

    credentialSectionHtml = `
      <div class="card card-credential">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <h3 style="margin:0;">Credencial Estudiantil Digital (Vista Previa y Descarga)</h3>
          <span class="pill">Folio: ${escapeHtml(latestReq.folio)}</span>
        </div>

        <div class="credential-banner">
          ${photoMarkup}
          <div>
            <div style="font-size:0.75rem; opacity:0.85; letter-spacing:0.4px;">
              TECNOLÓGICO NACIONAL DE MÉXICO · CAMPUS MATEHUALA
            </div>
            <div style="font-size:1.2rem; font-weight:700; margin:4px 0;">${escapeHtml(student.name)}</div>
            <div style="font-size:0.92rem;">No. de Control: <strong>${escapeHtml(student.control)}</strong></div>
            <div style="font-size:0.86rem; opacity:0.9;">${escapeHtml(student.career)} · ${escapeHtml(student.semester)}</div>
            <div style="font-size:0.8rem; opacity:0.85; margin-top:4px;">Correo: ${escapeHtml(student.email)}</div>
          </div>
          <div class="credential-qr-box">
            <div class="credential-qr-grid"></div>
            <div style="font-size:0.75rem; font-weight:700;">Código demo · ${escapeHtml(latestReq.folio)}</div>
          </div>
        </div>

        <div class="action-row">
          <button type="button" class="btn btn-accent" id="btn-download-card">
            Descargar credencial (.PNG)
          </button>
          <button type="button" class="btn btn-outline" id="btn-preview-email">
            Vista previa de notificación
          </button>
        </div>
      </div>
    `;
  }

  const latestPaymentStatus = latestReq ? resolvePaymentStatus(latestReq) : null;
  const paymentLineHtml = latestReq
    ? latestReq.type === "Reposición"
      ? `<p style="margin:12px 0 6px;"><strong>Estado de pago:</strong> ${getPaymentStatusBadge(latestPaymentStatus)} · <span class="muted">${escapeHtml(latestReq.paymentRef)}</span></p>`
      : `<p style="margin:12px 0 6px;"><strong>Referencia:</strong> ${escapeHtml(latestReq.paymentRef)}</p>`
    : "";

  const statusHtml = latestReq
    ? `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <span class="muted">Solicitud (${escapeHtml(latestReq.type)})</span>
            <h3 style="margin:2px 0;">Folio ${escapeHtml(latestReq.folio)}</h3>
          </div>
          ${getStatusBadge(latestReq.status)}
        </div>
        ${paymentLineHtml}
        <p style="margin:0 0 12px;"><strong>Fecha de registro:</strong> ${escapeHtml(latestReq.createdAt)}</p>
        <div class="notice-box">
          <strong>Aviso de Servicios Escolares:</strong> ${escapeHtml(latestReq.notice)}
        </div>
        <div class="action-row">
          <button type="button" class="btn btn-outline" id="btn-open-notice-email">
            Vista previa del aviso institucional
          </button>
        </div>
      </div>
    `
    : `
      <div class="card">
        <h3>Sin solicitudes activas</h3>
        <p class="muted">Aún no has iniciado un trámite de credencial. Llena el formulario de abajo para solicitarla.</p>
      </div>
    `;

  const isReplacementRequest = latestReq && latestReq.type === "Reposición";
  const paymentModuleHtml = isReplacementRequest
    ? `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <span class="pill">Trámite por extravío o daño · Folio ${escapeHtml(latestReq.folio)}</span>
            <h3 style="margin:8px 0 2px;">Pago de credencial $${REPLACEMENT_FEE_MXN}</h3>
          </div>
          ${getPaymentStatusBadge(latestPaymentStatus)}
        </div>
        <p class="muted" style="margin-top:8px;">
          La reposición de credencial por extravío tiene un costo de <strong>$${REPLACEMENT_FEE_MXN}.00 MXN</strong> (el trámite de primera vez es gratuito).
        </p>
        <p style="margin:10px 0 0; font-size:0.9rem;">
          <strong>Referencia asociada:</strong> ${escapeHtml(latestReq.paymentRef)}
        </p>
        ${
          latestPaymentStatus === "Pago pendiente" && validatePaymentTransition(latestReq, "Pago por verificar", "alumno").ok
            ? `<p class="muted" style="margin:10px 0 0; font-size:0.88rem;">
                 Realiza el pago en caja o banco con la referencia indicada y después repórtalo aquí. Servicios Escolares lo verificará.
               </p>
               <div class="action-row">
                 <button type="button" class="btn btn-primary" id="btn-simulate-payment" data-folio="${escapeHtml(latestReq.folio)}">
                   Reportar pago realizado
                 </button>
               </div>`
            : latestPaymentStatus === "Pago por verificar"
            ? `<div class="notice-box" style="margin-top:12px;">
                 Reportaste el pago de <strong>$${REPLACEMENT_FEE_MXN}.00 MXN</strong> para el folio <strong>${escapeHtml(latestReq.folio)}</strong>. Servicios Escolares lo está verificando.
               </div>`
            : latestPaymentStatus === "Pagado"
            ? `<div class="notice-box" style="margin-top:12px;">
                 Servicios Escolares confirmó tu pago de <strong>$${REPLACEMENT_FEE_MXN}.00 MXN</strong> para el folio <strong>${escapeHtml(latestReq.folio)}</strong>.
               </div>`
            : ""
        }
      </div>
    `
    : "";

  // Bandeja de avisos: historial de cambios de todas las solicitudes del alumno.
  const inboxEntries = myRequests
    .flatMap((request) =>
      (Array.isArray(request.history) ? request.history : []).map((entry, order) => ({
        ...entry,
        folio: request.folio,
        order
      }))
    )
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.order - a.order);

  const inboxHtml = inboxEntries.length
    ? `
      <div class="card">
        <h3 style="margin-top:0;">Bandeja de avisos</h3>
        <p class="muted" style="margin-bottom:12px; font-size:0.85rem;">
          Registro automático de cada cambio en tus trámites. Es una simulación dentro del portal: no se envía un correo real.
        </p>
        <ul style="list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:10px;">
          ${inboxEntries
            .map(
              (entry) => `
            <li style="border-bottom:1px solid var(--border); padding-bottom:8px;">
              <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; font-size:0.82rem;">
                <span class="muted">${escapeHtml(entry.date)} · Folio ${escapeHtml(entry.folio)}</span>
                ${getStatusBadge(entry.status)}
              </div>
              <div style="margin-top:4px;">${escapeHtml(entry.message)}</div>
            </li>`
            )
            .join("")}
        </ul>
      </div>
    `
    : "";

  const allowedTypes = getAllowedRequestTypes(student, appState.requests);
  const requestTypeOptionsHtml = allowedTypes
    .map((typeOption) => {
      const label =
        typeOption === "Reposición"
          ? "Reposición por extravío o daño"
          : escapeHtml(typeOption);
      return `<option value="${escapeHtml(typeOption)}">${label}</option>`;
    })
    .join("");

  const requestFormHelpText = allowedTypes.includes("Primera vez")
    ? "Selecciona el tipo de trámite y adjunta una fotografía clara para tu credencial."
    : hasUsedFirstTimeRequest(student.control, appState.requests)
    ? "Ya utilizaste el trámite gratuito de primera vez, por lo que únicamente está disponible la solicitud por reposición."
    : "Tu semestre actual corresponde a semestres superiores, por lo que únicamente está disponible la solicitud por reposición.";

  const requestFormHtml = hasPendingRequest
    ? `<div class="card">
        <h3 style="margin-top:0;">Solicitud en proceso</h3>
        <p class="muted">Podrás iniciar otro trámite cuando Servicios Escolares entregue o rechace tu solicitud actual.</p>
      </div>`
    : `
    <div class="card">
      <h3 style="margin-top:0;">Solicitar Credencial</h3>
      <p class="muted" style="margin-bottom:16px;">
        ${escapeHtml(requestFormHelpText)}
      </p>
      <form id="new-request-form" class="stack-lg" style="gap:14px;">
        <div class="grid-2">
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label for="req-type"><strong>Tipo de trámite</strong></label>
            <select id="req-type" required>
              ${requestTypeOptionsHtml}
            </select>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label for="req-photo"><strong>Fotografía de perfil</strong></label>
            <input type="file" id="req-photo" accept="image/jpeg,image/png,image/webp" />
            <span class="muted">JPG, PNG o WebP; máximo 1 MB.</span>
          </div>
        </div>
        <div>
          <button type="submit" class="btn btn-primary">Enviar solicitud</button>
        </div>
      </form>
    </div>
  `;

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>Portal Estudiantil</h2>
        <p class="muted">Sesión activa: <strong>${escapeHtml(student.name)}</strong> (${escapeHtml(student.control)})</p>
      </div>
      <button type="button" class="btn btn-outline" id="btn-switch-student">Cambiar número de control</button>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 style="margin-top:0;">Datos del Alumno</h3>
        <p><strong>Nombre:</strong> ${escapeHtml(student.name)}</p>
        <p><strong>No. de Control:</strong> ${escapeHtml(student.control)}</p>
        <p><strong>Carrera:</strong> ${escapeHtml(student.career)}</p>
        <p><strong>Semestre:</strong> ${escapeHtml(student.semester)}</p>
        <p style="margin-bottom:0;"><strong>Correo institucional:</strong> ${escapeHtml(student.email)}</p>
      </div>
      ${statusHtml}
    </div>

    ${paymentModuleHtml}

    ${credentialSectionHtml}

    ${inboxHtml}

    ${requestFormHtml}
  `;

  document.getElementById("btn-switch-student").addEventListener("click", () => {
    activeStudentControl = null;
    pendingControlLookup = "";
    renderStudentPortal();
  });

  const payButton = document.getElementById("btn-simulate-payment");
  if (payButton) {
    payButton.addEventListener("click", () => {
      const targetFolio = payButton.dataset.folio;
      handleReportPayment(student.control, targetFolio);
    });
  }

  const newRequestForm = document.getElementById("new-request-form");
  if (newRequestForm) newRequestForm.addEventListener("submit", handleNewRequest);

  if (latestReq) {
    document.getElementById("btn-open-notice-email").addEventListener("click", () => {
      if (canSeeCard) {
        generateCredentialPng(student, latestReq, (pngUrl) => {
          openEmailPreview(student, latestReq, pngUrl);
        });
      } else {
        openEmailPreview(student, latestReq, "");
      }
    });
  }

  if (canSeeCard) {
    document.getElementById("btn-download-card").addEventListener("click", () => {
      generateCredentialPng(student, latestReq, (pngUrl) => {
        const link = document.createElement("a");
        link.href = pngUrl;
        link.download = `Credencial_${student.control}_${latestReq.folio}.png`;
        link.click();
        // Entrega digital automática: la primera descarga marca la solicitud
        // como «Entregada» y deja el aviso en la bandeja del alumno.
        if (markCredentialDownloaded(latestReq)) {
          if (!saveState(appState, true)) return;
          renderStudentPortal();
          showAppNotice("Credencial descargada. Tu trámite quedó como «Entregada». Puedes guardarla en tu celular o imprimirla si lo prefieres.");
        }
      });
    });

    document.getElementById("btn-preview-email").addEventListener("click", () => {
      generateCredentialPng(student, latestReq, (pngUrl) => {
        openEmailPreview(student, latestReq, pngUrl);
      });
    });
  }
}

// El alumno no puede marcar su pago como "Pagado": solo lo reporta y queda
// "Pago por verificar" hasta que Servicios Escolares lo confirme en el panel.
function handleReportPayment(studentControl, folio) {
  const targetReq = appState.requests.find(
    (item) => item.studentControl === studentControl && item.folio === folio
  );
  if (!targetReq) {
    showAppNotice("No se encontró la solicitud asociada para registrar el pago.", true);
    return;
  }

  const check = validatePaymentTransition(targetReq, "Pago por verificar", "alumno");
  if (!check.ok) {
    renderStudentPortal();
    showAppNotice(check.message, true);
    return;
  }

  targetReq.paymentStatus = "Pago por verificar";
  targetReq.paymentRef = formatPaymentRef(targetReq.paymentRef, "Pago por verificar");
  appendHistory(targetReq, "Reportaste tu pago. Servicios Escolares lo verificará.");

  const saved = saveState(appState, true);
  if (!saved) return;

  renderStudentPortal();
  showAppNotice(
    `Pago reportado para el folio ${targetReq.folio}. Servicios Escolares lo verificará antes de continuar con tu trámite.`
  );
}

// Servicios Escolares confirma el pago reportado o indica que no lo encontró.
function handleAdminPaymentDecision(idx, nextPaymentStatus) {
  const targetReq = appState.requests[idx];
  if (!targetReq) return;

  const check = validatePaymentTransition(targetReq, nextPaymentStatus, "admin");
  if (!check.ok) {
    showAppNotice(check.message, true);
    return;
  }

  targetReq.paymentStatus = nextPaymentStatus;
  targetReq.paymentRef = formatPaymentRef(targetReq.paymentRef, nextPaymentStatus);

  // Automatización: si ya se cumplen todas las condiciones (pago confirmado y
  // fotografía válida), la credencial digital queda lista sola.
  const automaticStatus = nextPaymentStatus === "Pagado" ? getAutomaticNextStatus(targetReq) : null;
  if (automaticStatus) {
    applyStatusChange(
      targetReq,
      automaticStatus,
      "Servicios Escolares confirmó tu pago. Tu credencial digital ya está lista: descárgala desde el portal."
    );
  } else {
    targetReq.notice =
      nextPaymentStatus === "Pagado"
        ? "Servicios Escolares confirmó tu pago. Tu solicitud continúa en revisión."
        : "Servicios Escolares no encontró tu pago. Verifica la referencia y vuelve a reportarlo.";
    appendHistory(targetReq, targetReq.notice);
  }

  const saved = saveState(appState, true);
  if (!saved) return;

  renderAdminPanel();
  showAppNotice(
    automaticStatus
      ? `Pago confirmado para el folio ${targetReq.folio}. La solicitud avanzó automáticamente a «${automaticStatus}».`
      : nextPaymentStatus === "Pagado"
      ? `Pago confirmado para el folio ${targetReq.folio}.`
      : `El pago del folio ${targetReq.folio} regresó a «Pago pendiente».`
  );
}

// V3: antes de abrir el expediente se pide el NIP del alumno. Tras
// MAX_NIP_ATTEMPTS intentos fallidos se bloquea el acceso hasta recargar la
// página (es un freno básico, no una protección real; ver README).
const failedNipAttempts = {};

function renderStudentNipForm(student) {
  const container = document.getElementById("student-content");
  const needsNewNip = !student.nipHash;
  const isLocked = (failedNipAttempts[student.control] || 0) >= MAX_NIP_ATTEMPTS;

  container.innerHTML = `
    <div class="card" style="max-width:560px; margin:0 auto;">
      <span class="pill">Acceso Estudiantil</span>
      <h2 style="margin:10px 0 6px;">${needsNewNip ? "Crea tu NIP" : "Ingresa tu NIP"}</h2>
      <p class="muted" style="margin-bottom:18px;">
        ${
          needsNewNip
            ? `Tu registro (${escapeHtml(student.control)}) es anterior al uso de NIP. Crea un NIP de 4 dígitos para proteger tu expediente.`
            : `Número de control <strong>${escapeHtml(student.control)}</strong>. Escribe tu NIP de 4 dígitos.`
        }
      </p>
      <form id="student-nip-form" class="stack-lg" style="gap:12px;">
        <input type="password" id="student-nip-input" inputmode="numeric" maxlength="4" pattern="[0-9]{4}"
          autocomplete="${needsNewNip ? "new-password" : "current-password"}"
          aria-label="NIP de 4 dígitos" placeholder="NIP de 4 dígitos" required ${isLocked ? "disabled" : ""} />
        ${
          needsNewNip
            ? `<input type="password" id="student-nip-confirm" inputmode="numeric" maxlength="4" pattern="[0-9]{4}"
                 autocomplete="new-password" aria-label="Confirma tu NIP" placeholder="Confirma tu NIP" required />`
            : ""
        }
        <div class="action-row" style="margin-top:0;">
          <button type="submit" class="btn btn-primary" ${isLocked ? "disabled" : ""}>${needsNewNip ? "Guardar NIP y entrar" : "Entrar"}</button>
          <button type="button" class="btn btn-outline" id="cancel-nip-btn">Volver</button>
        </div>
      </form>
    </div>
  `;

  if (isLocked) {
    showAppNotice("Demasiados intentos con NIP incorrecto. Recarga la página o acude a Servicios Escolares.", true);
  } else {
    document.getElementById("student-nip-input").focus();
  }

  document.getElementById("cancel-nip-btn").addEventListener("click", () => {
    activeStudentControl = null;
    showAppNotice("");
    renderStudentPortal();
  });

  document.getElementById("student-nip-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if ((failedNipAttempts[student.control] || 0) >= MAX_NIP_ATTEMPTS) return;

    const nip = document.getElementById("student-nip-input").value.trim();
    if (!isValidNip(nip)) {
      showAppNotice("El NIP debe tener exactamente 4 dígitos.", true);
      return;
    }
    if (needsNewNip && nip !== document.getElementById("student-nip-confirm").value.trim()) {
      showAppNotice("Los NIP no coinciden.", true);
      return;
    }

    let nipHash = "";
    try {
      nipHash = await getNipHash(student.control, nip);
    } catch (error) {
      console.error("CredenFlow: no fue posible verificar el NIP.", error);
      showAppNotice("Este navegador no permite verificar el NIP. Abre el sitio desde GitHub Pages (https).", true);
      return;
    }

    if (needsNewNip) {
      student.nipHash = nipHash;
      if (!saveState(appState, true)) return;
    } else if (nipHash !== student.nipHash) {
      failedNipAttempts[student.control] = (failedNipAttempts[student.control] || 0) + 1;
      const remaining = MAX_NIP_ATTEMPTS - failedNipAttempts[student.control];
      if (remaining <= 0) {
        renderStudentNipForm(student);
      } else {
        showAppNotice(`NIP incorrecto. Te quedan ${remaining} intento(s).`, true);
      }
      return;
    }

    delete failedNipAttempts[student.control];
    showAppNotice("");
    activeStudentControl = student.control;
    renderStudentPortal();
  });
}

function renderStudentRegistrationForm(controlNumber) {
  if (!isValidControlGeneration(controlNumber)) {
    activeStudentControl = null;
    pendingControlLookup = "";
    renderStudentPortal();
    showAppNotice(getInvalidGenerationMessage(), true);
    return;
  }

  const allowedSemesters = getAllowedSemestersForControl(controlNumber);
  const defaultSemester = allowedSemesters[allowedSemesters.length - 1];
  const semesterOptionsHtml = allowedSemesters
    .map((sem) => {
      const selectedAttr = sem === defaultSemester ? " selected" : "";
      return `<option value="${escapeHtml(sem)}"${selectedAttr}>${escapeHtml(sem)}</option>`;
    })
    .join("");

  const container = document.getElementById("student-content");
  container.innerHTML = `
    <div class="card" style="max-width:640px; margin:0 auto;">
      <span class="pill">Nuevo registro</span>
      <h3 style="margin:10px 0 6px;">Completa tus datos para el Número de Control ${escapeHtml(controlNumber)}</h3>
      <p class="muted" style="margin-bottom:18px;">
        No encontramos este número de control registrado aún. Regístrate aquí para continuar con tu solicitud.
      </p>
      <form id="register-student-form" class="stack-lg" style="gap:14px;">
        <div class="grid-2">
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label for="reg-name"><strong>Nombre completo</strong></label>
            <input type="text" id="reg-name" maxlength="100" required placeholder="Ej. Luis Fernando Pérez Ruiz" />
          </div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label for="reg-email"><strong>Correo institucional</strong></label>
            <input
              type="email"
              id="reg-email"
              required
              maxlength="100"
              readonly
              aria-describedby="reg-email-help"
              value="${escapeHtml(getInstitutionalEmail(controlNumber))}"
            />
            <span class="muted" id="reg-email-help">Se asigna automáticamente con tu número de control.</span>
          </div>
        </div>
        <div class="grid-2">
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label for="reg-career"><strong>Carrera</strong></label>
            <select id="reg-career" required>
              <option value="Ing. en Sistemas Computacionales">Ing. en Sistemas Computacionales</option>
              <option value="Ing. Industrial">Ing. Industrial</option>
              <option value="Ing. en Gestión Empresarial">Ing. en Gestión Empresarial</option>
              <option value="Ing. Electrónica">Ing. Electrónica</option>
              <option value="Ing. Mecatrónica">Ing. Mecatrónica</option>
            </select>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label for="reg-semester"><strong>Semestre</strong></label>
            <select id="reg-semester" required>
              ${semesterOptionsHtml}
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label for="reg-nip"><strong>NIP de 4 dígitos</strong></label>
            <input type="password" id="reg-nip" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="new-password" required />
            <span class="muted">Lo pediremos cada vez que consultes tu expediente.</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label for="reg-nip-confirm"><strong>Confirma tu NIP</strong></label>
            <input type="password" id="reg-nip-confirm" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="new-password" required />
          </div>
        </div>
        <div class="action-row">
          <button type="submit" class="btn btn-primary">Guardar registro y continuar</button>
          <button type="button" class="btn btn-outline" id="cancel-reg-btn">Volver</button>
        </div>
      </form>
    </div>
  `;

  document.getElementById("register-student-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isValidControlGeneration(controlNumber)) {
      showAppNotice(getInvalidGenerationMessage(), true);
      return;
    }

    const selectedSemester = document.getElementById("reg-semester").value;
    if (!SEMESTER_OPTIONS.includes(selectedSemester) || !isSemesterAllowedForControl(controlNumber, selectedSemester)) {
      showAppNotice(
        "El semestre seleccionado no corresponde a la generación de tu número de control.",
        true
      );
      return;
    }

    const newStudent = {
      control: controlNumber,
      name: normalizeStudentName(document.getElementById("reg-name").value),
      email: document.getElementById("reg-email").value.trim().toLowerCase(),
      career: document.getElementById("reg-career").value,
      semester: selectedSemester
    };

    if (!isValidStudentName(newStudent.name)) {
      showAppNotice(
        "Escribe tu nombre completo (nombre y apellido) usando solo letras y espacios, sin números ni símbolos.",
        true
      );
      document.getElementById("reg-name").focus();
      return;
    }

    if (!isValidInstitutionalEmail(newStudent.email, controlNumber)) {
      showAppNotice(
        `El correo institucional debe ser ${getInstitutionalEmail(controlNumber)} (corresponde a tu número de control).`,
        true
      );
      document.getElementById("reg-email").focus();
      return;
    }

    if (!CAREER_OPTIONS.includes(newStudent.career)) {
      showAppNotice("Selecciona una carrera válida.", true);
      return;
    }

    if (appState.students.some((student) => student.control === controlNumber)) {
      showAppNotice("Este número de control ya está registrado. Regresa e ingresa con él.", true);
      return;
    }

    const nip = document.getElementById("reg-nip").value.trim();
    if (!isValidNip(nip)) {
      showAppNotice("El NIP debe tener exactamente 4 dígitos.", true);
      document.getElementById("reg-nip").focus();
      return;
    }
    if (nip !== document.getElementById("reg-nip-confirm").value.trim()) {
      showAppNotice("Los NIP no coinciden.", true);
      document.getElementById("reg-nip-confirm").focus();
      return;
    }
    try {
      newStudent.nipHash = await getNipHash(controlNumber, nip);
    } catch (error) {
      console.error("CredenFlow: no fue posible proteger el NIP.", error);
      showAppNotice("No fue posible proteger el NIP en este navegador. Intenta de nuevo o abre el sitio con otro navegador.", true);
      return;
    }
    // Revisión repetida tras la espera del hash, por si se envió dos veces.
    if (appState.students.some((student) => student.control === controlNumber)) return;

    appState.students.push(newStudent);
    saveState(appState);
    activeStudentControl = newStudent.control;
    renderStudentPortal();
  });

  document.getElementById("cancel-reg-btn").addEventListener("click", () => {
    activeStudentControl = null;
    renderStudentPortal();
  });
}

function handleNewRequest(event) {
  event.preventDefault();
  const studentControl = activeStudentControl;
  const student = appState.students.find((item) => item.control === studentControl);
  if (!student) {
    showAppNotice("No se encontró el expediente estudiantil. Vuelve a ingresar tu número de control.", true);
    activeStudentControl = null;
    renderStudentPortal();
    return;
  }

  const hasPendingRequest = hasActiveRequest(studentControl, appState.requests);
  if (hasPendingRequest) {
    showAppNotice("Ya existe una solicitud en proceso para este expediente.", true);
    renderStudentPortal();
    return;
  }

  const type = document.getElementById("req-type").value;
  if (!REQUEST_TYPES.includes(type)) {
    showAppNotice("Selecciona un tipo de trámite válido.", true);
    return;
  }

  const typeCheck = checkRequestTypeAllowed(type, student, appState.requests);
  if (!typeCheck.ok) {
    showAppNotice(typeCheck.message, true);
    renderStudentPortal();
    return;
  }

  const photoInput = document.getElementById("req-photo");
  const file = photoInput.files[0];
  if (!file) {
    showAppNotice("La fotografía del estudiante es un requisito obligatorio para continuar con el trámite.", true);
    return;
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showAppNotice("La fotografía debe estar en formato JPG, PNG o WebP.", true);
    return;
  }
  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    showAppNotice("La fotografía no puede superar 1 MB.", true);
    return;
  }

  const submitButton = document.querySelector("#new-request-form button[type='submit']");
  const setSubmitting = (isSubmitting) => {
    if (submitButton) {
      submitButton.disabled = isSubmitting;
      submitButton.textContent = isSubmitting ? "Procesando..." : "Enviar solicitud";
    }
  };

  const createRequestWithPhoto = (photoBase64) => {
    // Automatización: folio consecutivo y referencia de pago derivada del folio.
    const folio = generateFolio(appState.requests);
    const isFirstTime = type === "Primera vez";
    const paymentStatus = isFirstTime ? "Pagado" : "Pago pendiente";
    const paymentRef = isFirstTime
      ? "Trámite de primera vez (Sin cargo)"
      : `${getPaymentReference(folio)} (Pago pendiente)`;

    const createdAt = getLocalDate();
    const newReq = {
      folio,
      studentControl,
      type,
      status: "En revisión",
      paymentStatus,
      paymentRef,
      photoData: photoBase64,
      notice: "Solicitud registrada. Servicios Escolares revisará tu fotografía y datos.",
      createdAt,
      statusChangedAt: createdAt,
      deliveredAt: null,
      history: []
    };
    appendHistory(newReq, newReq.notice);

    appState.requests.push(newReq);
    saveState(appState);

    setSubmitting(false);
    if (activeStudentControl === studentControl) {
      renderStudentPortal();
      openEmailPreview(student, newReq, "");
    } else {
      showAppNotice("La solicitud se registró correctamente. Vuelve a ingresar al portal para consultar su avance.");
    }
  };

  setSubmitting(true);
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result !== "string" || !getSafePhotoData(reader.result)) {
      setSubmitting(false);
      showAppNotice("No fue posible procesar la fotografía seleccionada.", true);
      return;
    }
    resizePhotoForStorage(reader.result, (resizedPhoto) => {
      if (!resizedPhoto) {
        setSubmitting(false);
        showAppNotice("La fotografía no es una imagen válida. Intenta con otro archivo.", true);
        return;
      }
      createRequestWithPhoto(resizedPhoto);
    });
  };
  reader.onerror = () => {
    console.error("CredenFlow: ocurrió un error al leer la fotografía.", reader.error);
    setSubmitting(false);
    showAppNotice("No fue posible leer la fotografía seleccionada. Intenta con otro archivo.", true);
  };
  reader.readAsDataURL(file);
}

// Corrección 12 (N3): antes de guardar, la foto se recorta al centro y se
// reduce a 300×380 px en JPEG. Una foto de 1 MB ocupa ~1.3 MB en base64 y
// localStorage tiene ~5 MB, así que solo cabían unas 3 solicitudes; reducida
// ocupa decenas de KB. callback recibe el data URL o "" si la imagen no carga.
function resizePhotoForStorage(dataUrl, callback) {
  const img = new Image();
  img.onload = () => {
    const crop = getCoverCrop(img.naturalWidth, img.naturalHeight, PHOTO_OUTPUT_WIDTH, PHOTO_OUTPUT_HEIGHT);
    if (!crop) {
      callback("");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = PHOTO_OUTPUT_WIDTH;
    canvas.height = PHOTO_OUTPUT_HEIGHT;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff"; // fondo blanco para PNG/WebP con transparencia
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, canvas.width, canvas.height);
    const resized = getSafePhotoData(canvas.toDataURL("image/jpeg", PHOTO_OUTPUT_QUALITY));
    callback(resized);
  };
  img.onerror = () => callback("");
  img.src = dataUrl;
}

// PANEL ADMINISTRATIVO (SERVICIOS ESCOLARES)
function renderAdminPanel() {
  const container = document.getElementById("admin-content");

  if (!isAdminAuthenticated) {
    let storedAdminHash = "";
    try {
      storedAdminHash = localStorage.getItem(ADMIN_HASH_STORAGE_KEY) || "";
    } catch (error) {
      console.error("CredenFlow: no fue posible leer la clave del panel.", error);
    }
    const needsSetup = !isValidHash(storedAdminHash);

    container.innerHTML = needsSetup
      ? `
      <div class="card" style="max-width:480px; margin:0 auto;">
        <span class="pill">Servicios Escolares</span>
        <h2 style="margin:10px 0 6px;">Crear la clave del panel</h2>
        <p class="muted" style="margin-bottom:16px;">
          Es la primera vez que se abre el panel en este navegador. Crea una clave de al menos
          ${MIN_ADMIN_PASSCODE_LENGTH} caracteres con letras y números. Solo se guarda en este navegador;
          no es un sistema de autenticación seguro.
        </p>
        <form id="admin-setup-form" class="stack-lg" style="gap:12px;">
          <input type="password" id="admin-new-pass" aria-label="Nueva clave del panel" placeholder="Nueva clave" autocomplete="new-password" required />
          <input type="password" id="admin-new-pass-confirm" aria-label="Confirmar clave del panel" placeholder="Confirmar clave" autocomplete="new-password" required />
          <button type="submit" class="btn btn-primary">Crear clave y entrar</button>
        </form>
      </div>
    `
      : `
      <div class="card" style="max-width:480px; margin:0 auto;">
        <span class="pill">Servicios Escolares</span>
        <h2 style="margin:10px 0 6px;">Acceso Administrativo</h2>
        <p class="muted" style="margin-bottom:16px;">
          Panel local de demostración; no es un sistema de autenticación seguro.
        </p>
        <form id="admin-login-form" class="stack-lg" style="gap:12px;">
          <input
            type="password"
            id="admin-pass-input"
            aria-label="Clave del panel"
            placeholder="Clave del panel"
            autocomplete="current-password"
            required
          />
          <button type="submit" class="btn btn-primary">Ingresar al panel</button>
        </form>
      </div>
    `;

    const hashOrWarn = async (text) => {
      try {
        return await sha256Hex(text);
      } catch (error) {
        console.error("CredenFlow: no fue posible verificar la clave.", error);
        showAppNotice("Este navegador no permite verificar la clave. Abre el sitio desde GitHub Pages (https).", true);
        return "";
      }
    };

    if (needsSetup) {
      document.getElementById("admin-setup-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const pass = document.getElementById("admin-new-pass").value;
        const confirmPass = document.getElementById("admin-new-pass-confirm").value;
        if (!isValidAdminPasscode(pass)) {
          showAppNotice(
            `La clave debe tener al menos ${MIN_ADMIN_PASSCODE_LENGTH} caracteres, con letras y números, sin espacios al inicio o al final.`,
            true
          );
          return;
        }
        if (pass !== confirmPass) {
          showAppNotice("Las dos claves no coinciden.", true);
          return;
        }
        const passHash = await hashOrWarn(pass);
        if (!passHash) return;
        try {
          localStorage.setItem(ADMIN_HASH_STORAGE_KEY, passHash);
        } catch (error) {
          console.error("CredenFlow: no fue posible guardar la clave del panel.", error);
          showAppNotice("No se pudo guardar la clave en este navegador.", true);
          return;
        }
        showAppNotice("Clave creada. Guárdala: se pedirá cada vez que entres al panel en este navegador.");
        isAdminAuthenticated = true;
        renderAdminPanel();
      });
      return;
    }

    document.getElementById("admin-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const pass = document.getElementById("admin-pass-input").value;
      const passHash = await hashOrWarn(pass);
      if (!passHash) return;
      if (passHash === storedAdminHash) {
        showAppNotice("");
        isAdminAuthenticated = true;
        renderAdminPanel();
      } else {
        showAppNotice("Clave incorrecta.", true);
      }
    });
    return;
  }

  const totalCount = appState.requests.length;
  const reviewCount = appState.requests.filter((r) => r.status === "En revisión").length;
  const readyCount = appState.requests.filter((r) => r.status === "Credencial lista").length;
  const deliveredCount = appState.requests.filter((r) => r.status === "Entregada").length;

  // Métrica del trámite: se calcula con las fechas que el sistema registra.
  const processTime = getProcessTimeStats(appState.requests);
  const formatDays = (summary) =>
    summary.count === 0
      ? "Sin datos aún"
      : `${summary.average} días en promedio (máx. ${summary.max}; ${summary.count} solicitud(es))`;
  const processTimeHtml = `
    <div class="card">
      <h3 style="margin:0 0 6px;">Tiempo del trámite (medido por el sistema)</h3>
      <p style="margin:0 0 4px;"><strong>Solicitud → credencial lista:</strong> ${escapeHtml(formatDays(processTime.toReady))}</p>
      <p style="margin:0 0 6px;"><strong>Solicitud → descargada por el alumno:</strong> ${escapeHtml(formatDays(processTime.toDelivered))}</p>
      <p class="muted" style="margin:0; font-size:0.8rem;">
        Antes (dato de Servicios Escolares): de 2 a 4 meses en primera vez y de 1 a 2 semanas en reposición.
        ${sharedDb.enabled ? "Incluye todas las solicitudes de la base compartida de prueba." : "Esta cifra solo refleja las solicitudes guardadas en este navegador."}
      </p>
    </div>
  `;

  // Automatización: al abrir el panel se calculan las solicitudes atrasadas.
  const overdueRequests = getOverdueRequests(appState.requests);
  const overdueByFolio = new Map(overdueRequests.map((item) => [item.folio, item]));
  const overdueAlertHtml = overdueRequests.length
    ? `
      <div class="card" role="alert" style="border-left:4px solid var(--danger-text, #b91c1c);">
        <h3 style="margin:0 0 6px;">Alertas automáticas · ${overdueRequests.length} solicitud(es) atrasada(s)</h3>
        <p class="muted" style="margin:0 0 8px; font-size:0.85rem;">
          Se marcan las solicitudes con más de ${REVIEW_ALERT_DAYS} días «En revisión» y las credenciales con más de ${DOWNLOAD_ALERT_DAYS} días «Credencial lista» sin descargar.
        </p>
        <ul style="margin:0; padding-left:18px;">
          ${overdueRequests
            .map(
              (item) =>
                `<li><strong>${escapeHtml(item.folio)}</strong>: ${item.days} días ${
                  item.kind === "review" ? "sin revisar" : "sin descargar"
                } (${escapeHtml(item.status)})</li>`
            )
            .join("")}
        </ul>
      </div>
    `
    : "";

  const filteredRequests = appState.requests
    .map((req, originalIndex) => ({ req, originalIndex }))
    .filter(({ req }) => {
      const student = appState.students.find((s) => s.control === req.studentControl) || {
        name: "",
        control: ""
      };
      const matchesStatus = adminStatusFilter === "ALL" || req.status === adminStatusFilter;
      const q = adminSearchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        req.folio.toLowerCase().includes(q) ||
        student.name.toLowerCase().includes(q) ||
        student.control.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

  // Solo se ofrecen el estado actual y los siguientes permitidos por el flujo.
  // Si un siguiente estado aún no cumple sus condiciones (foto o pago), se
  // muestra deshabilitado con el motivo, para que el personal sepa qué falta.
  const BLOCKED_STATUS_LABELS = {
    PHOTO_REQUIRED: "requiere fotografía",
    PAYMENT_REQUIRED: "requiere pago confirmado"
  };
  // «Entregada» no se elige a mano: se marca sola cuando el alumno descarga
  // su credencial digital.
  const getAdminStatusChoices = (req) => [req.status, ...getNextStatuses(req.status).filter((st) => st !== "Entregada")];
  const statusSelectOptions = (req, selectedStatus) =>
    getAdminStatusChoices(req)
      .map((st) => {
        const check = validateStatusTransition(req, st);
        const selectedAttr = selectedStatus === st ? " selected" : "";
        const disabledAttr = check.ok ? "" : " disabled";
        const label = check.ok ? st : `${st} (${BLOCKED_STATUS_LABELS[check.code] || "no disponible"})`;
        return `<option value="${escapeHtml(st)}"${selectedAttr}${disabledAttr}>${escapeHtml(label)}</option>`;
      })
      .join("");

  const filterSelectOptions = REQUEST_STATUSES.map(
    (st) => `<option value="${escapeHtml(st)}" ${adminStatusFilter === st ? "selected" : ""}>${escapeHtml(st)}</option>`
  ).join("");

  const rowsHtml = filteredRequests
    .map(({ req, originalIndex }) => {
      const student = appState.students.find((s) => s.control === req.studentControl) || {
        name: "Alumno registrado",
        career: "Sin carrera",
        email: ""
      };

      const deliveredText = req.deliveredAt
        ? `<div class="muted" style="font-size:0.78rem; margin-top:4px;">Descargada: ${escapeHtml(req.deliveredAt)}</div>`
        : "";

      const photoData = getSafePhotoData(req.photoData);
      const thumbHtml = photoData
        ? `<img src="${escapeHtml(photoData)}" alt="Foto de ${escapeHtml(student.name)}" class="admin-photo-thumb" />`
        : `<div class="admin-photo-thumb" style="display:grid; place-items:center; font-size:0.7rem; color:var(--muted);">Sin foto</div>`;

      const isFinalStatus = getAdminStatusChoices(req).length === 1;
      const finalTitle =
        req.status === "Credencial lista"
          ? "La credencial ya está lista; pasa a «Entregada» cuando el alumno la descarga."
          : "Estado final: no admite más cambios.";
      const draft = adminRowDrafts[req.folio] || {};
      const selectedStatus =
        draft.status && validateStatusTransition(req, draft.status).ok ? draft.status : req.status;
      const isRejectedSelected = selectedStatus === "Rechazada";
      const existingRejectReason =
        draft.reason !== undefined ? draft.reason : req.status === "Rechazada" ? req.notice : "";
      const noticeValue = draft.notice !== undefined ? draft.notice : req.notice;

      return `
        <tr style="border-bottom:1px solid var(--border);">
          <td style="padding:12px 8px;">
            <strong>${escapeHtml(req.folio)}</strong><br />
            <span class="muted" style="font-size:0.8rem;">${escapeHtml(req.type)} · ${escapeHtml(req.createdAt)}</span>
          </td>
          <td style="padding:12px 8px;">
            <div style="display:flex; gap:10px; align-items:center;">
              ${thumbHtml}
              <div>
                <strong>${escapeHtml(student.name)}</strong><br />
                <span class="muted" style="font-size:0.8rem;">${escapeHtml(req.studentControl)} · ${escapeHtml(student.career)}</span>
              </div>
            </div>
          </td>
          <td style="padding:12px 8px; font-size:0.85rem;">
            ${getPaymentStatusBadge(getPaymentLabel(req))}
            ${
              validatePaymentTransition(req, "Pagado", "admin").ok
                ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
                     <button type="button" class="btn btn-primary btn-confirm-payment" data-index="${originalIndex}" style="padding:4px 8px; font-size:0.75rem;">
                       Confirmar pago
                     </button>
                     <button type="button" class="btn btn-outline btn-reject-payment" data-index="${originalIndex}" style="padding:4px 8px; font-size:0.75rem;">
                       Pago no encontrado
                     </button>
                   </div>
                   ${
                     req.status === "En revisión" && getSafePhotoData(req.photoData)
                       ? `<div class="muted" style="font-size:0.72rem; margin-top:4px;">Al confirmar, la credencial digital queda lista automáticamente.</div>`
                       : ""
                   }`
                : ""
            }
          </td>
          <td style="padding:12px 8px;">
            ${getStatusBadge(req.status)}
            ${
              overdueByFolio.has(req.folio)
                ? `<div style="margin-top:4px;"><span class="badge badge-danger">Atrasada · ${overdueByFolio.get(req.folio).days} días</span></div>`
                : ""
            }
            ${deliveredText}
          </td>
          <td style="padding:12px 8px;">
            <div style="display:flex; flex-direction:column; gap:6px; min-width:225px;">
              <select class="admin-status-select" data-index="${originalIndex}" aria-label="Estado de la solicitud ${escapeHtml(req.folio)}"${isFinalStatus ? ` disabled title="${escapeHtml(finalTitle)}"` : ""}>
                ${statusSelectOptions(req, selectedStatus)}
              </select>
              <input
                type="text"
                class="admin-reject-reason-input"
                data-index="${originalIndex}"
                value="${escapeHtml(existingRejectReason)}"
                placeholder="Motivo del rechazo para el alumno..."
                aria-label="Motivo del rechazo para la solicitud ${escapeHtml(req.folio)}"
                style="${isRejectedSelected ? "" : "display:none;"}"
              />
              <input
                type="text"
                class="admin-notice-input"
                data-index="${originalIndex}"
                value="${escapeHtml(noticeValue)}"
                placeholder="Mensaje para el alumno..."
                aria-label="Aviso para el alumno en solicitud ${escapeHtml(req.folio)}"
              />
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-primary btn-save-req" data-index="${originalIndex}" style="padding:6px 10px; font-size:0.8rem;">
                  Guardar y notificar
                </button>
              </div>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>Panel de Administración · Servicios Escolares</h2>
        <p class="muted">Gestiona solicitudes, verifica fotografías y emite credenciales digitales con su aviso.</p>
      </div>
      <div class="action-row" style="margin-top:0;">
        <button type="button" class="btn btn-outline" id="btn-reset-system">Restablecer datos iniciales</button>
        <button type="button" class="btn btn-outline" id="btn-logout-admin">Cerrar sesión</button>
      </div>
    </div>

    ${overdueAlertHtml}

    <div class="grid-3" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));">
      <div class="card">
        <span class="muted">Total de solicitudes</span>
        <h3 style="margin:6px 0 0; font-size:1.6rem;">${totalCount}</h3>
      </div>
      <div class="card">
        <span class="muted">En revisión</span>
        <h3 style="margin:6px 0 0; font-size:1.6rem; color:var(--warn-text);">${reviewCount}</h3>
      </div>
      <div class="card">
        <span class="muted">Credenciales listas (sin descargar)</span>
        <h3 style="margin:6px 0 0; font-size:1.6rem; color:var(--accent);">${readyCount}</h3>
      </div>
      <div class="card">
        <span class="muted">Descargadas (entregadas)</span>
        <h3 style="margin:6px 0 0; font-size:1.6rem; color:var(--success-text);">${deliveredCount}</h3>
      </div>
    </div>

    ${processTimeHtml}

    <div class="card">
      <div class="toolbar-filters" style="margin-bottom:14px;">
        <input
          type="text"
          id="admin-search-input"
          aria-label="Buscar solicitudes"
          value="${escapeHtml(adminSearchQuery)}"
          placeholder="Buscar por folio, nombre o número de control..."
          style="flex:1; min-width:220px;"
        />
        <select id="admin-status-filter" aria-label="Filtrar por estado">
          <option value="ALL" ${adminStatusFilter === "ALL" ? "selected" : ""}>Todos los estados</option>
          ${filterSelectOptions}
        </select>
      </div>

      <div style="overflow-x:auto;">
        <table style="width:100%; border-collapse:collapse; text-align:left;">
          <thead>
            <tr style="border-bottom:2px solid var(--border); color:var(--muted); font-size:0.85rem;">
              <th style="padding:10px 8px;">Folio / Trámite</th>
              <th style="padding:10px 8px;">Alumno y Foto</th>
              <th style="padding:10px 8px;">Pago</th>
              <th style="padding:10px 8px;">Estado</th>
              <th style="padding:10px 8px;">Gestión</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || `<tr><td colspan="5" style="padding:18px; text-align:center;">No hay solicitudes que coincidan con el filtro.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("admin-search-input").addEventListener("input", (e) => {
    adminSearchQuery = e.target.value;
    renderAdminPanel();
    const input = document.getElementById("admin-search-input");
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });

  document.getElementById("admin-status-filter").addEventListener("change", (e) => {
    adminStatusFilter = e.target.value;
    renderAdminPanel();
  });

  document.getElementById("btn-logout-admin").addEventListener("click", () => {
    isAdminAuthenticated = false;
    renderAdminPanel();
  });

  document.getElementById("btn-reset-system").addEventListener("click", () => {
    if (confirm("¿Restablecer los datos iniciales del sistema?")) {
      appState = cloneDefaultData();
      Object.keys(adminRowDrafts).forEach((k) => delete adminRowDrafts[k]);
      saveState(appState);
      renderAdminPanel();
    }
  });

  container.querySelectorAll(".admin-status-select").forEach((selectEl) => {
    selectEl.addEventListener("change", () => {
      const idx = Number(selectEl.dataset.index);
      if (appState.requests[idx]) getAdminRowDraft(appState.requests[idx].folio).status = selectEl.value;
      const reasonInput = container.querySelector(`.admin-reject-reason-input[data-index="${idx}"]`);
      const noticeInput = container.querySelector(`.admin-notice-input[data-index="${idx}"]`);
      if (!reasonInput) return;

      if (selectEl.value === "Rechazada") {
        reasonInput.style.display = "";
        if (!reasonInput.value.trim() && noticeInput && noticeInput.value.trim()) {
          reasonInput.value = noticeInput.value.trim();
        }
        reasonInput.focus();
      } else {
        reasonInput.style.display = "none";
      }
    });
  });

  container.querySelectorAll(".admin-reject-reason-input").forEach((reasonEl) => {
    reasonEl.addEventListener("input", () => {
      const req = appState.requests[Number(reasonEl.dataset.index)];
      if (req) getAdminRowDraft(req.folio).reason = reasonEl.value;
    });
  });

  container.querySelectorAll(".admin-notice-input").forEach((noticeEl) => {
    noticeEl.addEventListener("input", () => {
      const req = appState.requests[Number(noticeEl.dataset.index)];
      if (req) getAdminRowDraft(req.folio).notice = noticeEl.value;
    });
  });

  container.querySelectorAll(".btn-save-req").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.index);
      if (!Number.isInteger(idx) || !appState.requests[idx]) return;
      const statusSel = container.querySelector(`.admin-status-select[data-index="${idx}"]`);
      const noticeInp = container.querySelector(`.admin-notice-input[data-index="${idx}"]`);
      const reasonInp = container.querySelector(`.admin-reject-reason-input[data-index="${idx}"]`);

      if (!statusSel || !noticeInp || !REQUEST_STATUSES.includes(statusSel.value)) {
        showAppNotice("No fue posible actualizar la solicitud. Verifica los datos e inténtalo de nuevo.", true);
        return;
      }

      const nextStatus = statusSel.value;
      const transition = validateStatusTransition(appState.requests[idx], nextStatus);
      if (!transition.ok) {
        showAppNotice(transition.message, true);
        return;
      }

      const rawNotice = noticeInp.value.trim().slice(0, 500);
      const rejectReason = reasonInp ? reasonInp.value.trim().slice(0, 500) : "";

      const currentReq = appState.requests[idx];
      const DEFAULT_NOTICES = {
        "Credencial lista": "Tu credencial digital está lista. Descárgala desde el portal; puedes guardarla en tu celular o imprimirla si lo prefieres."
      };
      // Si se cambia el estado sin escribir un aviso nuevo, se usa el aviso del
      // nuevo estado en lugar de repetir el anterior.
      const keepsOldNotice =
        !rawNotice || (nextStatus !== currentReq.status && rawNotice === String(currentReq.notice || "").trim());
      let finalNotice =
        keepsOldNotice && DEFAULT_NOTICES[nextStatus]
          ? DEFAULT_NOTICES[nextStatus]
          : rawNotice || "Estado actualizado por el departamento de Servicios Escolares.";
      if (nextStatus === "Rechazada") {
        if (rejectReason) {
          finalNotice = rejectReason.toLowerCase().startsWith("solicitud rechazada")
            ? rejectReason
            : `Solicitud rechazada: ${rejectReason}`;
        } else if (!rawNotice || rawNotice.toLowerCase().includes("en revisión")) {
          finalNotice = "Solicitud rechazada por el departamento de Servicios Escolares.";
        }
      }

      applyStatusChange(appState.requests[idx], nextStatus, finalNotice);
      delete adminRowDrafts[appState.requests[idx].folio];

      const saved = saveState(appState, true);
      if (!saved) return;

      const updatedReq = appState.requests[idx];
      const student = appState.students.find((s) => s.control === updatedReq.studentControl);
      renderAdminPanel();
      showAppNotice(
        `Cambios guardados y notificación actualizada para el folio ${updatedReq.folio} (${updatedReq.status}).`
      );

      if (student) {
        const includeCard =
          updatedReq.status === "Credencial lista" || updatedReq.status === "Entregada";
        if (includeCard) {
          generateCredentialPng(student, updatedReq, (pngUrl) => {
            openEmailPreview(student, updatedReq, pngUrl, true);
          });
        } else {
          openEmailPreview(student, updatedReq, "", true);
        }
      }
    });
  });

  container.querySelectorAll(".btn-confirm-payment").forEach((btn) => {
    btn.addEventListener("click", () => handleAdminPaymentDecision(Number(btn.dataset.index), "Pagado"));
  });

  container.querySelectorAll(".btn-reject-payment").forEach((btn) => {
    btn.addEventListener("click", () => handleAdminPaymentDecision(Number(btn.dataset.index), "Pago pendiente"));
  });
}

// Al abrir la página se busca la base de datos compartida de prueba.
initSharedDb();
