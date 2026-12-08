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
    "En impresión",
    "Lista para recoger",
    "Entregada",
    "Rechazada"
  ]);

  // Flujo de estados permitido (L3, L4, L5). Cada estado solo puede avanzar a
  // los estados listados. "Entregada" y "Rechazada" son estados finales:
  // después de ellos el alumno debe iniciar una solicitud nueva.
  const STATUS_TRANSITIONS = Object.freeze({
    "En revisión": Object.freeze(["En impresión", "Rechazada"]),
    "En impresión": Object.freeze(["Lista para recoger", "Rechazada"]),
    "Lista para recoger": Object.freeze(["Entregada"]),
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
      nextStatus === "En impresión" &&
      request.type === "Reposición" &&
      resolvePaymentStatus(request) !== "Pagado"
    ) {
      return {
        ok: false,
        code: "PAYMENT_REQUIRED",
        message: "La reposición no puede pasar a impresión hasta que el pago esté confirmado."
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

  function getSafePhotoData(photoData) {
    return typeof photoData === "string" && PHOTO_DATA_PATTERN.test(photoData) ? photoData : "";
  }

  function getLocalDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function isValidState(state) {
    return Boolean(
      state &&
        Array.isArray(state.students) &&
        Array.isArray(state.requests) &&
        state.students.every(
          (student) =>
            student &&
            typeof student.control === "string" &&
            typeof student.name === "string" &&
            typeof student.email === "string" &&
            typeof student.career === "string" &&
            typeof student.semester === "string"
        ) &&
        state.requests.every(
          (request) =>
            request &&
            typeof request.folio === "string" &&
            typeof request.studentControl === "string" &&
            typeof request.type === "string" &&
            typeof request.status === "string" &&
            typeof request.paymentRef === "string" &&
            (request.paymentStatus === undefined || PAYMENT_STATUSES.includes(request.paymentStatus)) &&
            typeof request.photoData === "string" &&
            typeof request.notice === "string" &&
            typeof request.createdAt === "string" &&
            (request.deliveredAt === null || typeof request.deliveredAt === "string")
        )
    );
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
    validatePaymentTransition,
    getPaymentRefBase,
    formatPaymentRef,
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
    isValidState
  });
});