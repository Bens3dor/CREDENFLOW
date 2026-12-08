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
    REQUEST_TYPES,
    PAYMENT_STATUSES,
    SEMESTER_OPTIONS,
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