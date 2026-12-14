// RN-03 (solicitud única activa) y RN-05 (credencial digital solo cuando está lista).
const test = require("node:test");
const assert = require("node:assert/strict");
const { hasActiveRequest, canDownloadCredential, ACTIVE_REQUEST_STATUSES, REQUEST_STATUSES } = require("../core.js");

test("RN-03: con una solicitud En revisión, En impresión o Lista para recoger no se abre otra", () => {
  for (const status of ["En revisión", "En impresión", "Lista para recoger"]) {
    const requests = [{ studentControl: "22660101", status }];
    assert.equal(hasActiveRequest("22660101", requests), true, status);
  }
});

test("RN-03: Entregada y Rechazada son finales y permiten una solicitud nueva", () => {
  const requests = [
    { studentControl: "22660101", status: "Entregada" },
    { studentControl: "22660101", status: "Rechazada" }
  ];
  assert.equal(hasActiveRequest("22660101", requests), false);
});

test("RN-03: la solicitud activa de otro alumno no bloquea", () => {
  const requests = [{ studentControl: "22660145", status: "En revisión" }];
  assert.equal(hasActiveRequest("22660101", requests), false);
  assert.equal(hasActiveRequest("22660101", null), false);
});

test("RN-03: los estados activos son exactamente los no finales", () => {
  const finals = REQUEST_STATUSES.filter((status) => !ACTIVE_REQUEST_STATUSES.includes(status));
  assert.deepEqual([...finals].sort(), ["Entregada", "Rechazada"]);
});

test("RN-05: la credencial se descarga solo en Lista para recoger o Entregada", () => {
  assert.equal(canDownloadCredential({ status: "Lista para recoger" }), true);
  assert.equal(canDownloadCredential({ status: "Entregada" }), true);
  for (const status of ["En revisión", "En impresión", "Rechazada"]) {
    assert.equal(canDownloadCredential({ status }), false, status);
  }
  assert.equal(canDownloadCredential(undefined), false);
});
