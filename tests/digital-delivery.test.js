// Credencial digital (14 de diciembre): sin impresión ni entrega en ventanilla.
// La credencial queda «Credencial lista» y pasa sola a «Entregada» cuando el
// alumno la descarga. Imprimirla es decisión del alumno, fuera del sistema.
const test = require("node:test");
const assert = require("node:assert/strict");
const { REQUEST_STATUSES, markCredentialDownloaded, migrateState, isValidState } = require("../core.js");

const PHOTO = "data:image/png;base64,AQID";
const DEC_10_2026 = new Date(2026, 11, 10);

function makeRequest(status, overrides = {}) {
  return {
    folio: "CF-2026-001",
    studentControl: "22660101",
    type: "Primera vez",
    status,
    paymentStatus: "Pagado",
    paymentRef: "Trámite de primera vez (Sin cargo)",
    photoData: PHOTO,
    notice: "",
    createdAt: "2026-12-01",
    deliveredAt: null,
    history: [],
    ...overrides
  };
}

test("Credencial digital: ya no existen los estados de impresión ni de recoger", () => {
  assert.deepEqual([...REQUEST_STATUSES], ["En revisión", "Credencial lista", "Entregada", "Rechazada"]);
});

test("Entrega digital: la primera descarga marca Entregada con fecha y aviso", () => {
  const request = makeRequest("Credencial lista");
  assert.equal(markCredentialDownloaded(request, DEC_10_2026), true);
  assert.equal(request.status, "Entregada");
  assert.equal(request.deliveredAt, "2026-12-10");
  const last = request.history[request.history.length - 1];
  assert.equal(last.status, "Entregada");
  assert.match(last.message, /celular/);
});

test("Entrega digital: descargar otra vez o en otro estado no cambia nada", () => {
  const delivered = makeRequest("Entregada", { deliveredAt: "2026-12-10" });
  assert.equal(markCredentialDownloaded(delivered, new Date(2026, 11, 12)), false);
  assert.equal(delivered.deliveredAt, "2026-12-10");
  for (const status of ["En revisión", "Rechazada"]) {
    const request = makeRequest(status);
    assert.equal(markCredentialDownloaded(request, DEC_10_2026), false);
    assert.equal(request.status, status);
  }
  assert.equal(markCredentialDownloaded(null), false);
});

test("Datos guardados con el flujo anterior se convierten a Credencial lista", () => {
  const state = {
    students: [
      {
        control: "22660101",
        name: "Ana Sofía Mendoza Cruz",
        career: "Ing. en Sistemas Computacionales",
        semester: "5.º semestre",
        email: "l22660101@matehuala.tecnm.mx"
      }
    ],
    requests: [
      makeRequest("En impresión", {
        folio: "CF-2026-001",
        history: [
          { date: "2026-12-01", status: "En revisión", message: "Registrada" },
          { date: "2026-12-02", status: "En impresión", message: "En impresión" }
        ]
      }),
      makeRequest("Lista para recoger", { folio: "CF-2026-002" })
    ]
  };
  const migrated = migrateState(state);
  assert.deepEqual(migrated.requests.map((r) => r.status), ["Credencial lista", "Credencial lista"]);
  assert.equal(migrated.requests[0].history[1].status, "Credencial lista");
  assert.equal(isValidState(migrated), true);
});
