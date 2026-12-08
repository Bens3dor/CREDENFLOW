// Corrección 10 (V6): isValidState valida valores, no solo tipos.
const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidState, migrateState } = require("../core.js");

function validState() {
  return {
    students: [
      {
        control: "22660101",
        name: "Ana Sofía Mendoza Cruz",
        email: "l22660101@matehuala.tecnm.mx",
        career: "Ing. en Sistemas Computacionales",
        semester: "5.º semestre"
      }
    ],
    requests: [
      {
        folio: "CF-2026-001",
        studentControl: "22660101",
        type: "Reposición",
        status: "En revisión",
        paymentStatus: "Pago pendiente",
        paymentRef: "REF-2026001-8 (Pago pendiente)",
        photoData: "data:image/png;base64,AQID",
        notice: "Solicitud registrada.",
        createdAt: "2026-12-01",
        statusChangedAt: "2026-12-01",
        deliveredAt: null,
        history: [{ date: "2026-12-01", status: "En revisión", paymentStatus: "Pago pendiente", message: "Solicitud registrada." }]
      }
    ]
  };
}

function withStudent(changes) {
  const state = validState();
  Object.assign(state.students[0], changes);
  return state;
}

function withRequest(changes) {
  const state = validState();
  Object.assign(state.requests[0], changes);
  return state;
}

test("V6: un estado correcto es válido", () => {
  assert.equal(isValidState(validState()), true);
});

test("V6: rechaza valores de alumno fuera de las listas o formatos", () => {
  assert.equal(isValidState(withStudent({ semester: "15.º semestre" })), false);
  assert.equal(isValidState(withStudent({ career: "Medicina" })), false);
  assert.equal(isValidState(withStudent({ email: "ana@gmail.com" })), false);
  assert.equal(isValidState(withStudent({ control: "ABC" })), false);
  assert.equal(isValidState(withStudent({ name: "" })), false);
});

test("V6: rechaza valores de solicitud fuera de las listas o formatos", () => {
  assert.equal(isValidState(withRequest({ status: "Aprobada sin revisión" })), false);
  assert.equal(isValidState(withRequest({ type: "Gratis" })), false);
  assert.equal(isValidState(withRequest({ paymentStatus: "Regalado" })), false);
  assert.equal(isValidState(withRequest({ folio: "<script>" })), false);
  assert.equal(isValidState(withRequest({ createdAt: "ayer" })), false);
  assert.equal(isValidState(withRequest({ deliveredAt: 5 })), false);
  assert.equal(isValidState(withRequest({ photoData: "javascript:alert(1)" })), false);
  assert.equal(isValidState(withRequest({ notice: "x".repeat(5000) })), false);
});

test("V6: rechaza solicitudes de alumnos inexistentes y duplicados", () => {
  assert.equal(isValidState(withRequest({ studentControl: "99999999" })), false);
  const duplicatedFolio = validState();
  duplicatedFolio.requests.push({ ...duplicatedFolio.requests[0] });
  assert.equal(isValidState(duplicatedFolio), false);
  const duplicatedStudent = validState();
  duplicatedStudent.students.push({ ...duplicatedStudent.students[0] });
  assert.equal(isValidState(duplicatedStudent), false);
});

test("V6: valida el historial de avisos", () => {
  assert.equal(isValidState(withRequest({ history: "no es lista" })), false);
  assert.equal(isValidState(withRequest({ history: [{ date: "x", status: "En revisión", message: "" }] })), false);
  const withoutHistory = validState();
  delete withoutHistory.requests[0].history;
  assert.equal(isValidState(withoutHistory), true, "el historial es opcional (datos anteriores)");
});

test("V6: migra la etiqueta antigua «3.º semestre» en lugar de descartar los datos", () => {
  const legacy = withStudent({ semester: "3.º semestre" });
  assert.equal(isValidState(legacy), false);
  assert.equal(isValidState(migrateState(legacy)), true);
  assert.equal(legacy.students[0].semester, "3.er semestre");
});
