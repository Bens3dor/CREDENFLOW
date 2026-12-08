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
  const MIN_GENERATION_YY = 21;
  const MAX_GENERATION_YY = 26;
  const REFERENCE_YEAR = 2026;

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

  const PAYMENT_STATUSES = Object.freeze(["Pagado", "Pago pendiente"]);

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

  function parseControlNumber(controlNumber) {
    if (typeof controlNumber !== "string") return null;
    const trimmed = controlNumber.trim();
    if (!CONTROL_NUMBER_PATTERN.test(trimmed)) return null;

    const generationYY = Number(trimmed.slice(0, 2));
    if (generationYY < MIN_GENERATION_YY || generationYY > MAX_GENERATION_YY) {
      return null;
    }

    return {
      control: trimmed,
      generationYY,
      admissionYear: 2000 + generationYY
    };
  }

  function isValidControlGeneration(controlNumber) {
    return parseControlNumber(controlNumber) !== null;
  }

  function getAllowedSemestersForControl(controlNumber, currentYear = new Date().getFullYear()) {
    const parsed = parseControlNumber(controlNumber);
    if (!parsed) return [];

    const yearDelta = Number.isFinite(currentYear) ? currentYear - REFERENCE_YEAR : 0;
    const baseMaxSemesterNumber = 1 + 2 * (MAX_GENERATION_YY - parsed.generationYY) + 2 * yearDelta;
    const clampedCount = Math.max(1, Math.min(SEMESTER_OPTIONS.length, baseMaxSemesterNumber));

    return SEMESTER_OPTIONS.slice(0, clampedCount);
  }

  function isSemesterAllowedForControl(controlNumber, semester, currentYear = new Date().getFullYear()) {
    if (typeof semester !== "string") return false;
    const allowed = getAllowedSemestersForControl(controlNumber, currentYear);
    return allowed.includes(semester);
  }

  function isFirstSemester(semester) {
    if (typeof semester !== "string") return false;
    const normalized = semester.trim().toLowerCase();
    return normalized === "1.er semestre" || normalized === "1.º semestre";
  }

  function getAllowedRequestTypes(semester) {
    return isFirstSemester(semester) ? ["Primera vez", "Reposición"] : ["Reposición"];
  }

  function isRequestTypeAllowedForSemester(type, semester) {
    return REQUEST_TYPES.includes(type) && getAllowedRequestTypes(semester).includes(type);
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
    MIN_GENERATION_YY,
    MAX_GENERATION_YY,
    REQUEST_STATUSES,
    STATUS_TRANSITIONS,
    REQUEST_TYPES,
    PAYMENT_STATUSES,
    SEMESTER_OPTIONS,
    getNextStatuses,
    validateStatusTransition,
    parseControlNumber,
    isValidControlGeneration,
    getAllowedSemestersForControl,
    isSemesterAllowedForControl,
    isFirstSemester,
    getAllowedRequestTypes,
    isRequestTypeAllowedForSemester,
    resolvePaymentStatus,
    escapeHtml,
    getLocalDate,
    getSafePhotoData,
    isValidState
  });
});