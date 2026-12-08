// Corrección 11 (L2/N2): los datos de ejemplo deben cumplir las mismas reglas
// que exige la aplicación. Se leen directamente de app.js para que la prueba
// falle si alguien vuelve a escribir datos incoherentes.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../core.js");

function loadDefaultData() {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const start = source.indexOf("const SAMPLE_PHOTO_BLUE");
  const end = source.indexOf("\n};", source.indexOf("const DEFAULT_DATA"));
  assert.ok(start >= 0 && end > start, "no se encontró DEFAULT_DATA en app.js");
  const block = source.slice(start, end + 3);
  return new Function(`${block}\nreturn DEFAULT_DATA;`)();
}

const DEC_2026 = new Date(2026, 11, 8);
const data = loadDefaultData();

test("L2: los datos de ejemplo pasan isValidState sin migración", () => {
  assert.equal(core.isValidState(JSON.parse(JSON.stringify(data))), true);
});

test("L2: cada alumno de ejemplo tiene un semestre coherente con su generación", () => {
  data.students.forEach((student) => {
    assert.equal(
      core.isSemesterAllowedForControl(student.control, student.semester, DEC_2026),
      true,
      `${student.control} en ${student.semester}`
    );
    assert.equal(core.isValidStudentName(student.name), true, student.name);
  });
});

test("N2: las solicitudes de ejemplo avanzadas tienen fotografía válida", () => {
  data.requests.forEach((request) => {
    assert.notEqual(core.getSafePhotoData(request.photoData), "", `${request.folio} sin foto`);
  });
});

test("N2: las referencias de ejemplo se derivan de su folio", () => {
  data.requests
    .filter((request) => request.type === "Reposición")
    .forEach((request) => {
      assert.equal(core.getPaymentRefBase(request.paymentRef), core.getPaymentReference(request.folio));
    });
});
