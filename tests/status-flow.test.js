// Corrección 2 (L3, L4, L5): flujo de estados con reglas.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  REQUEST_STATUSES,
  STATUS_TRANSITIONS,
  getNextStatuses,
  validateStatusTransition
} = require("../core.js");

const PHOTO = "data:image/png;base64,AQID";

function makeRequest(overrides = {}) {
  return {
    folio: "CF-2026-010",
    studentControl: "22660101",
    type: "Primera vez",
    status: "En revisión",
    paymentStatus: "Pagado",
    paymentRef: "Trámite de primera vez (Sin cargo)",
    photoData: PHOTO,
    notice: "",
    createdAt: "2026-12-08",
    deliveredAt: null,
    ...overrides
  };
}

test("L3: la tabla de transiciones cubre todos los estados y solo apunta a estados válidos", () => {
  assert.deepEqual(Object.keys(STATUS_TRANSITIONS).sort(), [...REQUEST_STATUSES].sort());
  for (const targets of Object.values(STATUS_TRANSITIONS)) {
    targets.forEach((target) => assert.ok(REQUEST_STATUSES.includes(target)));
  }
});

test("L3: el camino normal En revisión → En impresión → Lista → Entregada es válido", () => {
  let req = makeRequest();
  for (const next of ["En impresión", "Lista para recoger", "Entregada"]) {
    const result = validateStatusTransition(req, next);
    assert.equal(result.ok, true, `${req.status} → ${next}: ${result.message}`);
    req = { ...req, status: next };
  }
});

test("L3: no se puede saltar etapas (En revisión → Entregada)", () => {
  const result = validateStatusTransition(makeRequest(), "Entregada");
  assert.equal(result.ok, false);
  assert.equal(result.code, "NOT_ALLOWED");
});

test("L4: no se puede entregar ni avanzar una solicitud rechazada", () => {
  const rejected = makeRequest({ status: "Rechazada" });
  for (const next of ["En revisión", "En impresión", "Lista para recoger", "Entregada"]) {
    const result = validateStatusTransition(rejected, next);
    assert.equal(result.ok, false);
    assert.equal(result.code, "FINAL_STATUS");
  }
});

test("L5: no se puede regresar desde Entregada", () => {
  const delivered = makeRequest({ status: "Entregada", deliveredAt: "2026-12-08" });
  for (const next of ["En revisión", "En impresión", "Lista para recoger", "Rechazada"]) {
    assert.equal(validateStatusTransition(delivered, next).code, "FINAL_STATUS");
  }
  assert.deepEqual(getNextStatuses("Entregada"), []);
});

test("L5: no se puede regresar de Lista para recoger a En revisión", () => {
  const ready = makeRequest({ status: "Lista para recoger" });
  assert.equal(validateStatusTransition(ready, "En revisión").ok, false);
});

test("reposición sin pago confirmado no pasa a En impresión", () => {
  const unpaid = makeRequest({
    type: "Reposición",
    paymentStatus: "Pago pendiente",
    paymentRef: "REF-123456 (Pago pendiente)"
  });
  const result = validateStatusTransition(unpaid, "En impresión");
  assert.equal(result.ok, false);
  assert.equal(result.code, "PAYMENT_REQUIRED");

  const paid = { ...unpaid, paymentStatus: "Pagado" };
  assert.equal(validateStatusTransition(paid, "En impresión").ok, true);
});

test("reposición sin pago sí se puede rechazar", () => {
  const unpaid = makeRequest({ type: "Reposición", paymentStatus: "Pago pendiente" });
  assert.equal(validateStatusTransition(unpaid, "Rechazada").ok, true);
});

test("sin fotografía no se avanza, pero sí se puede rechazar", () => {
  const noPhoto = makeRequest({ photoData: "" });
  assert.equal(validateStatusTransition(noPhoto, "En impresión").code, "PHOTO_REQUIRED");
  assert.equal(validateStatusTransition(noPhoto, "Rechazada").ok, true);
});

test("guardar el mismo estado (solo cambiar el aviso) siempre es válido", () => {
  for (const status of REQUEST_STATUSES) {
    assert.equal(validateStatusTransition(makeRequest({ status }), status).ok, true);
  }
});

test("estados desconocidos se rechazan", () => {
  assert.equal(validateStatusTransition(makeRequest(), "Cancelada").code, "INVALID_STATUS");
  assert.equal(validateStatusTransition(makeRequest({ status: "Otro" }), "Entregada").code, "INVALID_REQUEST");
  assert.equal(validateStatusTransition(null, "Entregada").ok, false);
  assert.deepEqual(getNextStatuses("Otro"), []);
});
