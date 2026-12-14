// Corrección 6 (V5): el alumno reporta el pago y Servicios Escolares lo confirma.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  PAYMENT_STATUSES,
  validatePaymentTransition,
  validateStatusTransition,
  getPaymentRefBase,
  formatPaymentRef
} = require("../core.js");

function replacement(overrides = {}) {
  return {
    type: "Reposición",
    status: "En revisión",
    paymentStatus: "Pago pendiente",
    paymentRef: "REF-991045 (Pago pendiente)",
    photoData: "data:image/png;base64,AQID",
    ...overrides
  };
}

test("V5: existe el estado intermedio «Pago por verificar»", () => {
  assert.ok(PAYMENT_STATUSES.includes("Pago por verificar"));
});

test("V5: el alumno puede reportar su pago, pero no marcarlo como Pagado", () => {
  assert.equal(validatePaymentTransition(replacement(), "Pago por verificar", "alumno").ok, true);
  assert.equal(validatePaymentTransition(replacement(), "Pagado", "alumno").ok, false);
});

test("V5: el alumno no puede reportar dos veces", () => {
  const reported = replacement({ paymentStatus: "Pago por verificar" });
  const check = validatePaymentTransition(reported, "Pago por verificar", "alumno");
  assert.equal(check.ok, false);
  assert.match(check.message, /verificando|verificación/);
});

test("V5: Servicios Escolares confirma solo pagos reportados", () => {
  assert.equal(validatePaymentTransition(replacement(), "Pagado", "admin").ok, false);
  const reported = replacement({ paymentStatus: "Pago por verificar" });
  assert.equal(validatePaymentTransition(reported, "Pagado", "admin").ok, true);
  assert.equal(validatePaymentTransition(reported, "Pago pendiente", "admin").ok, true);
});

test("V5: un pago por verificar todavía no permite pasar a impresión", () => {
  const reported = replacement({ paymentStatus: "Pago por verificar" });
  assert.equal(validateStatusTransition(reported, "Credencial lista").code, "PAYMENT_REQUIRED");
  const confirmed = replacement({ paymentStatus: "Pagado" });
  assert.equal(validateStatusTransition(confirmed, "Credencial lista").ok, true);
});

test("V5: Primera vez y solicitudes cerradas no aceptan pagos", () => {
  assert.equal(validatePaymentTransition(replacement({ type: "Primera vez" }), "Pago por verificar", "alumno").ok, false);
  assert.equal(validatePaymentTransition(replacement({ status: "Rechazada" }), "Pago por verificar", "alumno").ok, false);
  assert.equal(validatePaymentTransition(replacement({ status: "Entregada" }), "Pago por verificar", "alumno").ok, false);
  assert.equal(validatePaymentTransition(replacement(), "Pagado", "otro").ok, false);
});

test("V5: la referencia conserva su número y actualiza el estado", () => {
  assert.equal(getPaymentRefBase("REF-991045 (Pago pendiente)"), "REF-991045");
  assert.equal(formatPaymentRef("REF-991045 (Pago pendiente)", "Pago por verificar"), "REF-991045 (Pago por verificar)");
  assert.equal(formatPaymentRef("Sin referencia", "Pagado"), "Sin referencia");
});

// Corrección 13 (N5)
const { getPaymentLabel } = require("../core.js");

test("N5: Primera vez se muestra como «Sin costo», no como «Pagado»", () => {
  assert.equal(getPaymentLabel({ type: "Primera vez", paymentStatus: "Pagado" }), "Sin costo");
  assert.equal(getPaymentLabel(replacement({ paymentStatus: "Pagado" })), "Pagado");
  assert.equal(getPaymentLabel(replacement()), "Pago pendiente");
  assert.equal(getPaymentLabel(replacement({ paymentStatus: "Pago por verificar" })), "Pago por verificar");
});
