(function (root, factory) {
  const core = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = core;
  }
  if (root) {
    root.CredenFlowCore = core;
  }
})(globalThis, function () {
  const CONTROL_NUMBER_PATTERN = /^\d{8}$/;
  const PHOTO_DATA_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  // Corrección 3 (L1): el rango de generaciones ya no está fijo en 21–26.
  // Se calcula con la fecha actual: la generación más reciente es la del año
  // en curso y se aceptan las 5 anteriores (en 2026: 21 a 26; en 2027: 22 a 27).
  const GENERATIONS_BACK = 5;
  // Mes (1–12) en que inicia el semestre de agosto–diciembre.
  const FALL_SEMESTER_START_MONTH = 8;

  function toValidDate(today) {
    return today instanceof Date && !Number.isNaN(today.getTime()) ? today : new Date();
  }

  function getGenerationRange(today = new Date()) {
    const maxYY = toValidDate(today).getFullYear() % 100;
    return { minYY: maxYY - GENERATIONS_BACK, maxYY };
  }

  const REQUEST_STATUSES = Object.freeze([
    "En revisión",
    "Credencial lista",
    "Entregada",
    "Rechazada"
  ]);

  // Flujo de estados permitido (L3, L4, L5). Cada estado solo puede avanzar a
  // los estados listados. "Entregada" y "Rechazada" son estados finales:
  // después de ellos el alumno debe iniciar una solicitud nueva.
  // Credencial digital (14 dic): ya no hay estado de impresión ni de entrega
  // en ventanilla. Al aprobarse, la credencial queda «Credencial lista» para
  // descargarla en el celular; imprimirla es decisión del alumno. Pasa a
  // «Entregada» sola cuando el alumno la descarga por primera vez.
  const STATUS_TRANSITIONS = Object.freeze({
    "En revisión": Object.freeze(["Credencial lista", "Rechazada"]),
    "Credencial lista": Object.freeze(["Entregada"]),
    "Entregada": Object.freeze([]),
    "Rechazada": Object.freeze([])
  });

  const REQUEST_TYPES = Object.freeze(["Primera vez", "Reposición"]);

  const PAYMENT_STATUSES = Object.freeze(["Pagado", "Pago pendiente", "Pago por verificar"]);

  // Corrección 6 (V5): el alumno solo REPORTA su pago; Servicios Escolares
  // lo CONFIRMA (o indica que no lo encontró) desde el panel.
  const PAYMENT_TRANSITIONS = Object.freeze({
    alumno: Object.freeze({ "Pago pendiente": Object.freeze(["Pago por verificar"]) }),
    admin: Object.freeze({ "Pago por verificar": Object.freeze(["Pagado", "Pago pendiente"]) })
  });

  const SEMESTER_OPTIONS = Object.freeze([
    "1.er semestre",
    "2.º semestre",
    "3.er semestre",
    "4.º semestre",
    "5.º semestre",
    "6.º semestre",
    "7.º semestre",
    "8.º semestre",
    "9.º semestre",
    "Más de 9 semestres"
  ]);

  const CAREER_OPTIONS = Object.freeze([
    "Ing. en Sistemas Computacionales",
    "Ing. Industrial",
    "Ing. en Gestión Empresarial",
    "Ing. Electrónica",
    "Ing. Mecatrónica"
  ]);

  const INSTITUTIONAL_EMAIL_DOMAIN = "matehuala.tecnm.mx";
  // Letras (incluye acentos, ü y ñ) en al menos dos palabras: nombre y apellido.
  const STUDENT_NAME_PATTERN = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?: [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)+$/;
  const MAX_NAME_LENGTH = 100;

  // Corrección 5 (V4/L8): el correo debe ser exactamente l<control>@matehuala.tecnm.mx.
  function getInstitutionalEmail(controlNumber) {
    return `l${String(controlNumber).trim()}@${INSTITUTIONAL_EMAIL_DOMAIN}`;
  }

  function isValidInstitutionalEmail(email, controlNumber) {
    return (
      typeof email === "string" &&
      CONTROL_NUMBER_PATTERN.test(String(controlNumber)) &&
      email.trim().toLowerCase() === getInstitutionalEmail(controlNumber)
    );
  }

  // Quita espacios repetidos y en los extremos antes de validar y guardar.
  function normalizeStudentName(name) {
    return typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  }

  function isValidStudentName(name) {
    const normalized = normalizeStudentName(name);
    return normalized.length <= MAX_NAME_LENGTH && STUDENT_NAME_PATTERN.test(normalized);
  }

  function parseControlNumber(controlNumber, today = new Date()) {
    if (typeof controlNumber !== "string") return null;
    const trimmed = controlNumber.trim();
    if (!CONTROL_NUMBER_PATTERN.test(trimmed)) return null;

    const generationYY = Number(trimmed.slice(0, 2));
    const { minYY, maxYY } = getGenerationRange(today);
    if (generationYY < minYY || generationYY > maxYY) {
      return null;
    }

    return {
      control: trimmed,
      generationYY,
      admissionYear: 2000 + generationYY
    };
  }

  function isValidControlGeneration(controlNumber, today = new Date()) {
    return parseControlNumber(controlNumber, today) !== null;
  }

  function getInvalidGenerationMessage(today = new Date()) {
    const { minYY, maxYY } = getGenerationRange(today);
    return (
      `Número de control inválido. Ingresa un número de control de una generación válida, ` +
      `del ${minYY} al ${maxYY} (ej. ${minYY}660988 o ${maxYY}660988).`
    );
  }

  // Semestre máximo que puede cursar la generación en la fecha indicada.
  // Se asume ingreso en agosto: en dic. 2026 la generación 26 va en 1.er
  // semestre; en feb. 2027 en 2.º; en ago. 2027 en 3.er.
  function getMaxSemesterNumber(generationYY, today = new Date()) {
    const date = toValidDate(today);
    const yearsSinceAdmission = date.getFullYear() - (2000 + generationYY);
    const isFallTerm = date.getMonth() + 1 >= FALL_SEMESTER_START_MONTH;
    return yearsSinceAdmission * 2 + (isFallTerm ? 1 : 0);
  }

  // Corrección 4 (N1): el semestre mínimo también depende de la generación.
  // Solo una generación en su primer año (semestre máximo 1 o 2) puede
  // declararse de 1.er semestre. Las demás empiezan en 2.º: un alumno puede ir
  // atrasado por bajas temporales, pero no puede volver a primer semestre.
  function getMinSemesterNumber(maxSemesterNumber) {
    return maxSemesterNumber <= 2 ? 1 : 2;
  }

  function getAllowedSemestersForControl(controlNumber, today = new Date()) {
    const parsed = parseControlNumber(controlNumber, today);
    if (!parsed) return [];

    const maxSemesterNumber = getMaxSemesterNumber(parsed.generationYY, today);
    const clampedMax = Math.max(1, Math.min(SEMESTER_OPTIONS.length, maxSemesterNumber));
    const minSemesterNumber = Math.min(getMinSemesterNumber(maxSemesterNumber), clampedMax);

    return SEMESTER_OPTIONS.slice(minSemesterNumber - 1, clampedMax);
  }

  function isSemesterAllowedForControl(controlNumber, semester, today = new Date()) {
    if (typeof semester !== "string") return false;
    const allowed = getAllowedSemestersForControl(controlNumber, today);
    return allowed.includes(semester);
  }

  function isFirstSemester(semester) {
    if (typeof semester !== "string") return false;
    const normalized = semester.trim().toLowerCase();
    return normalized === "1.er semestre" || normalized === "1.º semestre";
  }

  // Una solicitud "Primera vez" rechazada no cuenta: el alumno puede corregir
  // su fotografía y volver a intentarlo.
  function hasUsedFirstTimeRequest(studentControl, requests) {
    return (Array.isArray(requests) ? requests : []).some(
      (request) =>
        request &&
        request.studentControl === studentControl &&
        request.type === "Primera vez" &&
        request.status !== "Rechazada"
    );
  }

  // "Primera vez" (gratuita) exige: 1.er semestre declarado, generación en su
  // primer año y no haber usado antes ese trámite. "Reposición" siempre aplica.
  function checkRequestTypeAllowed(type, student, requests, today = new Date()) {
    if (!REQUEST_TYPES.includes(type)) {
      return { ok: false, message: "Selecciona un tipo de trámite válido." };
    }
    if (type === "Reposición") return { ok: true, message: "" };

    const parsed = student ? parseControlNumber(student.control, today) : null;
    if (
      !student ||
      !isFirstSemester(student.semester) ||
      !parsed ||
      getMaxSemesterNumber(parsed.generationYY, today) > 2
    ) {
      return {
        ok: false,
        message:
          "El trámite por primera vez está disponible únicamente para alumnos de nuevo ingreso en 1.er semestre. Selecciona Reposición."
      };
    }
    if (hasUsedFirstTimeRequest(student.control, requests)) {
      return {
        ok: false,
        message:
          "Ya utilizaste el trámite gratuito de primera vez. Para una nueva credencial selecciona Reposición."
      };
    }
    return { ok: true, message: "" };
  }

  function getAllowedRequestTypes(student, requests, today = new Date()) {
    return REQUEST_TYPES.filter((type) => checkRequestTypeAllowed(type, student, requests, today).ok);
  }

  function resolvePaymentStatus(request) {
    if (!request || typeof request !== "object") return "Pago pendiente";
    if (PAYMENT_STATUSES.includes(request.paymentStatus)) {
      return request.paymentStatus;
    }
    if (request.type === "Primera vez") {
      return "Pagado";
    }
    const refText = String(request.paymentRef || "").toLowerCase();
    return refText.includes("verificado") || refText.includes("pagado") ? "Pagado" : "Pago pendiente";
  }

  // actor: "alumno" o "admin". Devuelve { ok, message }.
  function validatePaymentTransition(request, nextPaymentStatus, actor) {
    if (!request || request.type !== "Reposición") {
      return { ok: false, message: "El trámite de primera vez es gratuito y no requiere pago." };
    }
    if (request.status === "Rechazada" || request.status === "Entregada") {
      return { ok: false, message: `La solicitud está «${request.status}»; ya no se registran pagos.` };
    }
    const current = resolvePaymentStatus(request);
    const allowed = (PAYMENT_TRANSITIONS[actor] || {})[current] || [];
    if (!allowed.includes(nextPaymentStatus)) {
      const message =
        actor === "alumno" && current === "Pago por verificar"
          ? "Tu pago ya fue reportado y está en verificación por Servicios Escolares."
          : current === "Pagado"
          ? "El pago de esta solicitud ya está confirmado."
          : actor === "alumno"
          ? "Solo Servicios Escolares puede confirmar un pago."
          : "Solo se puede confirmar un pago que el alumno ya reportó.";
      return { ok: false, message };
    }
    return { ok: true, message: "" };
  }

  // Corrección 13 (N5): texto que se muestra en pantalla. Internamente
  // "Primera vez" se guarda como "Pagado" para que cumpla la regla de pago,
  // pero al personal y al alumno se les muestra "Sin costo".
  function getPaymentLabel(request) {
    if (request && request.type === "Primera vez") return "Sin costo";
    return resolvePaymentStatus(request);
  }

  // Extrae la referencia base ("REF-…") sin el estado entre paréntesis.
  function getPaymentRefBase(paymentRef) {
    const match = String(paymentRef || "").match(/REF-[0-9-]+[0-9]/);
    return match ? match[0] : "";
  }

  function formatPaymentRef(paymentRef, paymentStatus) {
    const base = getPaymentRefBase(paymentRef);
    return base ? `${base} (${paymentStatus})` : String(paymentRef || "");
  }

  function getNextStatuses(currentStatus) {
    return STATUS_TRANSITIONS[currentStatus] ? [...STATUS_TRANSITIONS[currentStatus]] : [];
  }

  // Indica si una solicitud puede pasar de su estado actual a nextStatus.
  // Devuelve { ok, code, message } para que la interfaz explique el motivo.
  // Guardar el mismo estado (solo actualizar el aviso) siempre es válido.
  function validateStatusTransition(request, nextStatus) {
    if (!request || typeof request !== "object" || !REQUEST_STATUSES.includes(request.status)) {
      return { ok: false, code: "INVALID_REQUEST", message: "La solicitud tiene un estado desconocido." };
    }
    if (!REQUEST_STATUSES.includes(nextStatus)) {
      return { ok: false, code: "INVALID_STATUS", message: "El estado seleccionado no es válido." };
    }
    if (request.status === nextStatus) {
      return { ok: true, code: "SAME_STATUS", message: "" };
    }
    if (STATUS_TRANSITIONS[request.status].length === 0) {
      return {
        ok: false,
        code: "FINAL_STATUS",
        message: `La solicitud ya está «${request.status}» y no puede cambiar de estado.`
      };
    }
    if (!STATUS_TRANSITIONS[request.status].includes(nextStatus)) {
      return {
        ok: false,
        code: "NOT_ALLOWED",
        message: `No se puede pasar de «${request.status}» a «${nextStatus}».`
      };
    }
    if (nextStatus !== "Rechazada" && !getSafePhotoData(request.photoData)) {
      return {
        ok: false,
        code: "PHOTO_REQUIRED",
        message: "No es posible avanzar el trámite: la fotografía del estudiante es un requisito obligatorio."
      };
    }
    if (
      nextStatus === "Credencial lista" &&
      request.type === "Reposición" &&
      resolvePaymentStatus(request) !== "Pagado"
    ) {
      return {
        ok: false,
        code: "PAYMENT_REQUIRED",
        message: "La credencial de reposición no se emite hasta que el pago esté confirmado."
      };
    }
    return { ok: true, code: "OK", message: "" };
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };
      return entities[character];
    });
  }

  // Corrección 12 (N3): tamaño con el que se guarda la foto (proporción de
  // credencial) y cálculo del recorte centrado tipo "cover".
  const PHOTO_OUTPUT_WIDTH = 300;
  const PHOTO_OUTPUT_HEIGHT = 380;
  const PHOTO_OUTPUT_QUALITY = 0.85;

  function getCoverCrop(sourceWidth, sourceHeight, targetWidth, targetHeight) {
    if (![sourceWidth, sourceHeight, targetWidth, targetHeight].every((n) => Number.isFinite(n) && n > 0)) {
      return null;
    }
    const targetRatio = targetWidth / targetHeight;
    let sw = sourceWidth;
    let sh = sourceHeight;
    if (sourceWidth / sourceHeight > targetRatio) {
      sw = sourceHeight * targetRatio; // imagen más ancha: se recortan los lados
    } else {
      sh = sourceWidth / targetRatio; // imagen más alta: se recorta arriba y abajo
    }
    return {
      sx: Math.round((sourceWidth - sw) / 2),
      sy: Math.round((sourceHeight - sh) / 2),
      sw: Math.round(sw),
      sh: Math.round(sh)
    };
  }

  // Corrección V2/V3: hash SHA-256 con la Web Crypto API (navegador y Node 20+).
  // IMPORTANTE: en un sitio estático esto NO es seguridad real. Quien tenga el
  // código puede saltarse la comparación o probar todas las combinaciones de un
  // NIP de 4 dígitos. Solo evita que la clave aparezca en texto plano.
  async function sha256Hex(text) {
    const subtle = globalThis.crypto && globalThis.crypto.subtle;
    // El navegador solo ofrece crypto.subtle en páginas seguras (https,
    // localhost o 127.0.0.1). Al abrir el servidor de prueba desde otro equipo
    // por su IP (http://192.168.x.x:3000) no existe, y se usa el cálculo propio,
    // que da exactamente el mismo resultado.
    if (!subtle) return sha256HexPure(text);
    const digest = await subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  // SHA-256 en JavaScript puro (FIPS 180-4), para cuando no hay crypto.subtle.
  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256HexPure(text) {
    const bytes = new TextEncoder().encode(String(text));
    const bitLength = bytes.length * 8;
    const total = Math.ceil((bytes.length + 9) / 64) * 64;
    const data = new Uint8Array(total);
    data.set(bytes);
    data[bytes.length] = 0x80;
    const view = new DataView(data.buffer);
    view.setUint32(total - 8, Math.floor(bitLength / 0x100000000));
    view.setUint32(total - 4, bitLength >>> 0);

    const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let offset = 0; offset < total; offset += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + SHA256_K[i] + w[i]) >>> 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    return h.map((x) => x.toString(16).padStart(8, "0")).join("");
  }

  // V3: NIP de 4 dígitos del alumno. Se guarda solo su hash, combinado con el
  // número de control para que dos alumnos con el mismo NIP tengan hashes
  // distintos. Con 10,000 combinaciones posibles NO resiste un ataque de
  // fuerza bruta; solo evita que baste conocer un número de control ajeno.
  const NIP_PATTERN = /^\d{4}$/;
  const HASH_PATTERN = /^[0-9a-f]{64}$/;
  const MAX_NIP_ATTEMPTS = 5;

  // Clave del panel: ya no hay una clave fija publicada. La primera vez que
  // se abre el panel en un navegador, Servicios Escolares crea la suya.
  const MIN_ADMIN_PASSCODE_LENGTH = 8;

  function isValidAdminPasscode(passcode) {
    return (
      typeof passcode === "string" &&
      passcode.length >= MIN_ADMIN_PASSCODE_LENGTH &&
      passcode.length <= 64 &&
      /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(passcode) &&
      /\d/.test(passcode) &&
      passcode.trim() === passcode
    );
  }

  function isValidHash(value) {
    return typeof value === "string" && HASH_PATTERN.test(value);
  }

  function isValidNip(nip) {
    return typeof nip === "string" && NIP_PATTERN.test(nip);
  }

  function getNipHash(controlNumber, nip) {
    return sha256Hex(`credenflow-nip:${controlNumber}:${nip}`);
  }

  function getSafePhotoData(photoData) {
    return typeof photoData === "string" && PHOTO_DATA_PATTERN.test(photoData) ? photoData : "";
  }

  // ---------------------------------------------------------------------------
  // Corrección 8: automatizaciones que se ejecutan dentro del navegador.
  // ---------------------------------------------------------------------------

  // Días sin revisión antes de marcar una solicitud como atrasada, y días en
  // "Credencial lista" antes de recordar que el alumno no la ha descargado.
  const REVIEW_ALERT_DAYS = 3;
  const DOWNLOAD_ALERT_DAYS = 10;
  const MAX_HISTORY_ENTRIES = 50;

  // Folio consecutivo por año: CF-2026-001, CF-2026-002, ...
  function generateFolio(requests, today = new Date()) {
    const year = toValidDate(today).getFullYear();
    const prefix = `CF-${year}-`;
    const used = new Set((Array.isArray(requests) ? requests : []).map((request) => request && request.folio));
    let sequence = 1;
    (Array.isArray(requests) ? requests : []).forEach((request) => {
      const folio = request && typeof request.folio === "string" ? request.folio : "";
      if (folio.startsWith(prefix)) {
        const number = Number(folio.slice(prefix.length));
        if (Number.isInteger(number) && number >= sequence) sequence = number + 1;
      }
    });
    while (used.has(`${prefix}${String(sequence).padStart(3, "0")}`)) sequence += 1;
    return `${prefix}${String(sequence).padStart(3, "0")}`;
  }

  // Referencia de pago derivada del folio, con dígito verificador (Luhn) para
  // detectar errores de captura: CF-2026-002 → REF-2026002-x.
  function getLuhnCheckDigit(digits) {
    let sum = 0;
    for (let i = 0; i < digits.length; i += 1) {
      let value = Number(digits[digits.length - 1 - i]);
      if (i % 2 === 0) {
        value *= 2;
        if (value > 9) value -= 9;
      }
      sum += value;
    }
    return (10 - (sum % 10)) % 10;
  }

  function getPaymentReference(folio) {
    const match = /^CF-(\d{4})-(\d{3,})$/.exec(String(folio || ""));
    if (!match) return "";
    const digits = `${match[1]}${match[2]}`;
    return `REF-${digits}-${getLuhnCheckDigit(digits)}`;
  }

  function isValidPaymentReference(reference) {
    const match = /^REF-(\d+)-(\d)$/.exec(String(reference || ""));
    return Boolean(match) && getLuhnCheckDigit(match[1]) === Number(match[2]);
  }

  // Bandeja de avisos: cada cambio queda registrado en request.history.
  // Es una SIMULACIÓN de notificación dentro del portal; no se envía correo.
  function appendHistory(request, message, today = new Date()) {
    if (!request || typeof request !== "object") return request;
    if (!Array.isArray(request.history)) request.history = [];
    request.history.push({
      date: getLocalDate(today),
      status: request.status,
      paymentStatus: resolvePaymentStatus(request),
      message: String(message || "")
    });
    if (request.history.length > MAX_HISTORY_ENTRIES) {
      request.history.splice(0, request.history.length - MAX_HISTORY_ENTRIES);
    }
    return request;
  }

  // Cambia el estado y deja constancia de la fecha y del aviso en la bandeja.
  function applyStatusChange(request, nextStatus, notice, today = new Date()) {
    const statusChanged = request.status !== nextStatus;
    request.status = nextStatus;
    request.notice = notice;
    if (statusChanged) request.statusChangedAt = getLocalDate(today);
    if (nextStatus === "Entregada" && !request.deliveredAt) request.deliveredAt = getLocalDate(today);
    appendHistory(request, notice, today);
    return request;
  }

  // Regla automática: una reposición "En revisión" con fotografía válida pasa
  // sola a "Credencial lista" en cuanto Servicios Escolares confirma el pago.
  // Devuelve el siguiente estado o null si no aplica ninguna regla.
  function getAutomaticNextStatus(request) {
    if (
      request &&
      request.type === "Reposición" &&
      request.status === "En revisión" &&
      resolvePaymentStatus(request) === "Pagado" &&
      validateStatusTransition(request, "Credencial lista").ok
    ) {
      return "Credencial lista";
    }
    return null;
  }

  function parseLocalDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  }

  function daysBetween(fromDateText, today = new Date()) {
    const from = parseLocalDate(fromDateText);
    if (!from) return 0;
    const date = toValidDate(today);
    const todayMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.max(0, Math.round((todayMidnight - from) / 86400000));
  }

  // Alertas del panel: solicitudes sin revisar o sin descargar por demasiados días.
  function getOverdueRequests(requests, today = new Date()) {
    return (Array.isArray(requests) ? requests : [])
      .map((request) => {
        if (!request) return null;
        const since = request.statusChangedAt || request.createdAt;
        const days = daysBetween(since, today);
        if (request.status === "En revisión" && days > REVIEW_ALERT_DAYS) {
          return { folio: request.folio, status: request.status, days, kind: "review" };
        }
        if (request.status === "Credencial lista" && days > DOWNLOAD_ALERT_DAYS) {
          return { folio: request.folio, status: request.status, days, kind: "download" };
        }
        return null;
      })
      .filter(Boolean)
      .sort((a, b) => b.days - a.days);
  }

  // Métrica «tiempo del trámite»: días desde que se crea la solicitud hasta
  // que queda lista y hasta que se entrega. Sirve para medir el «después» y
  // compararlo con el «antes» (2 a 4 meses que reportó Servicios Escolares).
  function daysFromTo(fromText, toText) {
    const from = parseLocalDate(fromText);
    const to = parseLocalDate(toText);
    if (!from || !to) return null;
    return Math.max(0, Math.round((to - from) / 86400000));
  }

  function getReadyDate(request) {
    const history = request && Array.isArray(request.history) ? request.history : [];
    const entry = history.find((item) => item && item.status === "Credencial lista");
    return entry ? entry.date : null;
  }

  function summarizeDays(values) {
    if (values.length === 0) return { count: 0, average: null, max: null };
    const total = values.reduce((sum, value) => sum + value, 0);
    return {
      count: values.length,
      average: Math.round((total / values.length) * 10) / 10,
      max: Math.max(...values)
    };
  }

  // Solo cuentan las solicitudes cuyo trámite quedó registrado desde el
  // inicio (primer aviso en «En revisión»). Los datos de ejemplo y los
  // guardados antes de la bandeja de avisos no tienen ese registro y no se
  // usan, para no reportar tiempos que el sistema no midió.
  function isFullyTracked(request) {
    const history = request && Array.isArray(request.history) ? request.history : [];
    return history.length > 0 && history[0] && history[0].status === "En revisión";
  }

  function getProcessTimeStats(requests) {
    const toReady = [];
    const toDelivered = [];
    (Array.isArray(requests) ? requests : []).forEach((request) => {
      if (!request || !isFullyTracked(request)) return;
      const readyDays = daysFromTo(request.createdAt, getReadyDate(request));
      if (readyDays !== null) toReady.push(readyDays);
      if (request.status === "Entregada") {
        const deliveredDays = daysFromTo(request.createdAt, request.deliveredAt);
        if (deliveredDays !== null) toDelivered.push(deliveredDays);
      }
    });
    return { toReady: summarizeDays(toReady), toDelivered: summarizeDays(toDelivered) };
  }

  // Entrega digital automática: la primera vez que el alumno descarga su
  // credencial, la solicitud pasa sola a «Entregada» y queda el aviso en su
  // bandeja. Ya no hay que registrar la entrega en ventanilla.
  const DOWNLOAD_NOTICE =
    "Descargaste tu credencial digital. Puedes guardarla en tu celular o imprimirla si lo prefieres.";

  function markCredentialDownloaded(request, today = new Date()) {
    if (!request || request.status !== "Credencial lista") return false;
    if (!validateStatusTransition(request, "Entregada").ok) return false;
    applyStatusChange(request, "Entregada", DOWNLOAD_NOTICE, today);
    return true;
  }

  // Aviso que sí sale del sistema: arma un enlace mailto: con el correo
  // institucional del alumno, el asunto y el texto del aviso. Al abrirlo, el
  // programa de correo de Servicios Escolares muestra el mensaje listo y una
  // persona solo presiona «Enviar». Devuelve "" si el correo no es válido.
  function buildNoticeMailto(student, request) {
    if (!student || !request || !isValidInstitutionalEmail(student.email, student.control)) return "";
    const subject = `CredenFlow · Actualización de credencial (${request.folio})`;
    const body = [
      `Hola ${student.name}:`,
      "",
      String(request.notice || ""),
      "",
      `Folio: ${request.folio} · Trámite: ${request.type} · Estado: ${request.status}`,
      "",
      "Servicios Escolares · TecNM Campus Matehuala"
    ].join("\r\n");
    return `mailto:${student.email.trim().toLowerCase()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  // RN-03: un alumno no puede abrir otra solicitud mientras tenga una activa.
  const ACTIVE_REQUEST_STATUSES = Object.freeze(["En revisión", "Credencial lista"]);

  function hasActiveRequest(studentControl, requests) {
    return (Array.isArray(requests) ? requests : []).some(
      (request) =>
        request &&
        request.studentControl === studentControl &&
        ACTIVE_REQUEST_STATUSES.includes(request.status)
    );
  }

  // RN-05: la credencial digital solo se ve y se descarga cuando ya está lista.
  function canDownloadCredential(request) {
    return Boolean(request) && (request.status === "Credencial lista" || request.status === "Entregada");
  }

  function getLocalDate(today = new Date()) {
    const now = toValidDate(today);
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // Corrección 10 (V6): además de los tipos, se validan los VALORES contra las
  // listas permitidas y los formatos. Datos alterados a mano en localStorage
  // (estados inventados, semestres inexistentes, fotos que no son imagen,
  // solicitudes de alumnos que no existen) se rechazan.
  const FOLIO_PATTERN = /^CF-\d{4}-\d{3,}$/;
  const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
  const MAX_NOTICE_LENGTH = 600;

  function isValidDateText(value) {
    return typeof value === "string" && DATE_PATTERN.test(value) && parseLocalDate(value) !== null;
  }

  function isShortText(value, maxLength = MAX_NOTICE_LENGTH) {
    return typeof value === "string" && value.length <= maxLength;
  }

  function isValidStoredStudent(student) {
    return Boolean(
      student &&
        typeof student.control === "string" &&
        CONTROL_NUMBER_PATTERN.test(student.control) &&
        typeof student.name === "string" &&
        student.name.trim().length > 0 &&
        student.name.length <= MAX_NAME_LENGTH &&
        isValidInstitutionalEmail(student.email, student.control) &&
        CAREER_OPTIONS.includes(student.career) &&
        SEMESTER_OPTIONS.includes(student.semester) &&
        (student.nipHash === undefined || (typeof student.nipHash === "string" && HASH_PATTERN.test(student.nipHash)))
    );
  }

  function isValidHistoryEntry(entry) {
    return Boolean(
      entry &&
        isValidDateText(entry.date) &&
        REQUEST_STATUSES.includes(entry.status) &&
        (entry.paymentStatus === undefined || PAYMENT_STATUSES.includes(entry.paymentStatus)) &&
        isShortText(entry.message)
    );
  }

  function isValidStoredRequest(request, studentControls) {
    return Boolean(
      request &&
        typeof request.folio === "string" &&
        FOLIO_PATTERN.test(request.folio) &&
        studentControls.has(request.studentControl) &&
        REQUEST_TYPES.includes(request.type) &&
        REQUEST_STATUSES.includes(request.status) &&
        isShortText(request.paymentRef, 100) &&
        (request.paymentStatus === undefined || PAYMENT_STATUSES.includes(request.paymentStatus)) &&
        typeof request.photoData === "string" &&
        (request.photoData === "" || getSafePhotoData(request.photoData) !== "") &&
        isShortText(request.notice) &&
        isValidDateText(request.createdAt) &&
        (request.deliveredAt === null || isValidDateText(request.deliveredAt)) &&
        (request.statusChangedAt === undefined || isValidDateText(request.statusChangedAt)) &&
        (request.history === undefined ||
          (Array.isArray(request.history) &&
            request.history.length <= MAX_HISTORY_ENTRIES &&
            request.history.every(isValidHistoryEntry)))
    );
  }

  function isValidState(state) {
    if (!state || !Array.isArray(state.students) || !Array.isArray(state.requests)) return false;
    if (!state.students.every(isValidStoredStudent)) return false;

    const studentControls = new Set(state.students.map((student) => student.control));
    const folios = new Set(state.requests.map((request) => request && request.folio));
    if (studentControls.size !== state.students.length || folios.size !== state.requests.length) {
      return false; // números de control o folios duplicados
    }
    return state.requests.every((request) => isValidStoredRequest(request, studentControls));
  }

  // Ajusta etiquetas de versiones anteriores antes de validar, para no
  // descartar datos guardados por un cambio de redacción.
  const LEGACY_SEMESTER_LABELS = Object.freeze({ "3.º semestre": "3.er semestre", "1.º semestre": "1.er semestre" });

  // Datos guardados con el flujo anterior (con impresión): «En impresión» y
  // «Lista para recoger» ya tenían el pago y la foto aprobados, así que pasan
  // a «Credencial lista».
  const LEGACY_STATUS_LABELS = Object.freeze({ "En impresión": "Credencial lista", "Lista para recoger": "Credencial lista" });

  function migrateState(state) {
    if (state && Array.isArray(state.requests)) {
      state.requests.forEach((request) => {
        if (!request) return;
        if (LEGACY_STATUS_LABELS[request.status]) request.status = LEGACY_STATUS_LABELS[request.status];
        if (Array.isArray(request.history)) {
          request.history.forEach((entry) => {
            if (entry && LEGACY_STATUS_LABELS[entry.status]) entry.status = LEGACY_STATUS_LABELS[entry.status];
          });
        }
      });
    }
    if (state && Array.isArray(state.students)) {
      state.students.forEach((student) => {
        if (student && LEGACY_SEMESTER_LABELS[student.semester]) {
          student.semester = LEGACY_SEMESTER_LABELS[student.semester];
        }
      });
    }
    return state;
  }

  return Object.freeze({
    CONTROL_NUMBER_PATTERN,
    getGenerationRange,
    getInvalidGenerationMessage,
    getMaxSemesterNumber,
    REQUEST_STATUSES,
    STATUS_TRANSITIONS,
    REQUEST_TYPES,
    PAYMENT_STATUSES,
    SEMESTER_OPTIONS,
    CAREER_OPTIONS,
    getInstitutionalEmail,
    isValidInstitutionalEmail,
    normalizeStudentName,
    isValidStudentName,
    getNextStatuses,
    validateStatusTransition,
    REVIEW_ALERT_DAYS,
    DOWNLOAD_ALERT_DAYS,
    generateFolio,
    getPaymentReference,
    isValidPaymentReference,
    appendHistory,
    applyStatusChange,
    getAutomaticNextStatus,
    daysBetween,
    getOverdueRequests,
    getProcessTimeStats,
    markCredentialDownloaded,
    buildNoticeMailto,
    ACTIVE_REQUEST_STATUSES,
    hasActiveRequest,
    canDownloadCredential,
    validatePaymentTransition,
    getPaymentRefBase,
    formatPaymentRef,
    getPaymentLabel,
    parseControlNumber,
    isValidControlGeneration,
    getAllowedSemestersForControl,
    isSemesterAllowedForControl,
    isFirstSemester,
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
    sha256HexPure,
    MAX_NIP_ATTEMPTS,
    MIN_ADMIN_PASSCODE_LENGTH,
    isValidAdminPasscode,
    isValidHash,
    isValidNip,
    getNipHash
  });
});