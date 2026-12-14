// Lote de impresión (revisión del 10 de diciembre): imprimir y marcar varias credenciales a la vez.
const test = require("node:test");
const assert = require("node:assert/strict");
const { getPrintBatch, applyBatchStatus } = require("../core.js");

const PHOTO = "data:image/png;base64,AQID";
const DEC_10_2026 = new Date(2026, 11, 10);

function makeRequest(folio, status, extra = {}) {
  return {
    folio,
    studentControl: "22660101",
    type: "Primera vez",
    status,
    paymentStatus: "Pagado",
    photoData: PHOTO,
    notice: "",
    createdAt: "2026-12-01",
    history: [],
    ...extra
  };
}

test("Lote: incluye solo las solicitudes En impresión que pueden quedar listas", () => {
  const requests = [
    makeRequest("CF-2026-001", "En impresión"),
    makeRequest("CF-2026-002", "En revisión"),
    makeRequest("CF-2026-003", "En impresión", { photoData: "" }),
    makeRequest("CF-2026-004", "Entregada")
  ];
  assert.deepEqual(getPrintBatch(requests).map((r) => r.folio), ["CF-2026-001"]);
  assert.deepEqual(getPrintBatch(null), []);
});

test("Lote: marca todas como Lista para recoger y deja aviso y fecha", () => {
  const requests = [makeRequest("CF-2026-001", "En impresión"), makeRequest("CF-2026-005", "En impresión")];
  const result = applyBatchStatus(requests, ["CF-2026-001", "CF-2026-005"], "Lista para recoger", "Lista", DEC_10_2026);
  assert.deepEqual(result.changed, ["CF-2026-001", "CF-2026-005"]);
  assert.deepEqual(result.skipped, []);
  for (const request of requests) {
    assert.equal(request.status, "Lista para recoger");
    assert.equal(request.statusChangedAt, "2026-12-10");
    assert.equal(request.history.at(-1).message, "Lista");
  }
});

test("Lote: respeta el flujo de estados y reporta las que no cambian", () => {
  const requests = [
    makeRequest("CF-2026-001", "En revisión"),
    makeRequest("CF-2026-002", "Rechazada"),
    makeRequest("CF-2026-003", "Lista para recoger"),
    makeRequest("CF-2026-004", "En impresión")
  ];
  const result = applyBatchStatus(
    requests,
    ["CF-2026-001", "CF-2026-002", "CF-2026-003"],
    "Lista para recoger",
    "Lista",
    DEC_10_2026
  );
  assert.deepEqual(result.changed, []);
  assert.equal(result.skipped.length, 3);
  assert.equal(requests[0].status, "En revisión", "no salta estados");
  assert.equal(requests[1].status, "Rechazada", "no sale de un estado final");
  assert.equal(requests[3].status, "En impresión", "no toca folios que no se pidieron");
});
