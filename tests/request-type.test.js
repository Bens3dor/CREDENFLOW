// Corrección 4 (N1): semestre mínimo por generación y "Primera vez" una sola vez.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getAllowedSemestersForControl,
  isSemesterAllowedForControl,
  checkRequestTypeAllowed,
  getAllowedRequestTypes,
  hasUsedFirstTimeRequest
} = require("../core.js");

const DEC_2026 = new Date(2026, 11, 8);
const FEB_2027 = new Date(2027, 1, 10);

const newStudent = { control: "26660500", semester: "1.er semestre" };

test("N1: una generación antigua ya no puede declararse de 1.er semestre", () => {
  assert.equal(isSemesterAllowedForControl("22660101", "1.er semestre", DEC_2026), false);
  assert.equal(isSemesterAllowedForControl("23660089", "1.er semestre", DEC_2026), false);
  assert.equal(getAllowedSemestersForControl("23660089", DEC_2026)[0], "2.º semestre");
});

test("N1: la generación de nuevo ingreso sí puede ser de 1.er semestre", () => {
  assert.deepEqual(getAllowedSemestersForControl("26660500", DEC_2026), ["1.er semestre"]);
  // En febrero de 2027 puede ir en 1.º (baja temporal) o en 2.º.
  assert.deepEqual(getAllowedSemestersForControl("26660500", FEB_2027), ["1.er semestre", "2.º semestre"]);
});

test("N1: alumnos atrasados de generaciones anteriores conservan semestres intermedios", () => {
  assert.equal(isSemesterAllowedForControl("22660145", "3.er semestre", DEC_2026), true);
  assert.equal(isSemesterAllowedForControl("22660101", "5.º semestre", DEC_2026), true);
});

test("N1: alumno nuevo de 1.er semestre puede pedir Primera vez", () => {
  assert.deepEqual(getAllowedRequestTypes(newStudent, [], DEC_2026), ["Primera vez", "Reposición"]);
});

test("N1: un registro viejo que dice 1.er semestre no obtiene Primera vez gratis", () => {
  const oldStudent = { control: "23660089", semester: "1.er semestre" };
  const check = checkRequestTypeAllowed("Primera vez", oldStudent, [], DEC_2026);
  assert.equal(check.ok, false);
  assert.deepEqual(getAllowedRequestTypes(oldStudent, [], DEC_2026), ["Reposición"]);
});

test("N1: Primera vez solo se puede pedir una vez (incluso después de entregada)", () => {
  const history = [{ studentControl: "26660500", type: "Primera vez", status: "Entregada" }];
  assert.equal(hasUsedFirstTimeRequest("26660500", history), true);
  const check = checkRequestTypeAllowed("Primera vez", newStudent, history, DEC_2026);
  assert.equal(check.ok, false);
  assert.match(check.message, /Ya utilizaste/);
  assert.equal(checkRequestTypeAllowed("Reposición", newStudent, history, DEC_2026).ok, true);
});

test("N1: una Primera vez rechazada no consume el trámite gratuito", () => {
  const history = [{ studentControl: "26660500", type: "Primera vez", status: "Rechazada" }];
  assert.equal(checkRequestTypeAllowed("Primera vez", newStudent, history, DEC_2026).ok, true);
});

test("N1: las solicitudes de otro alumno no afectan", () => {
  const history = [{ studentControl: "26660999", type: "Primera vez", status: "Entregada" }];
  assert.equal(checkRequestTypeAllowed("Primera vez", newStudent, history, DEC_2026).ok, true);
});

test("N1: tipos de trámite desconocidos se rechazan", () => {
  assert.equal(checkRequestTypeAllowed("Gratis", newStudent, [], DEC_2026).ok, false);
});
