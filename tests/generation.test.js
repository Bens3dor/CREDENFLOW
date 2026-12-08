// Corrección 3 (L1): el rango de generaciones se calcula con la fecha actual.
// Todas las pruebas pasan una fecha fija para no depender del día de ejecución.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getGenerationRange,
  isValidControlGeneration,
  getInvalidGenerationMessage,
  getAllowedSemestersForControl,
  isSemesterAllowedForControl
} = require("../core.js");

const DEC_2026 = new Date(2026, 11, 8);
const JAN_2027 = new Date(2027, 0, 15);
const AUG_2027 = new Date(2027, 7, 20);

test("L1: en 2026 se aceptan las generaciones 21 a 26 (comportamiento original)", () => {
  assert.deepEqual(getGenerationRange(DEC_2026), { minYY: 21, maxYY: 26 });
  assert.equal(isValidControlGeneration("21660988", DEC_2026), true);
  assert.equal(isValidControlGeneration("26660988", DEC_2026), true);
  assert.equal(isValidControlGeneration("20660988", DEC_2026), false);
  assert.equal(isValidControlGeneration("27660988", DEC_2026), false);
});

test("L1: desde enero de 2027 se acepta la generación 27", () => {
  assert.deepEqual(getGenerationRange(JAN_2027), { minYY: 22, maxYY: 27 });
  assert.equal(isValidControlGeneration("27660988", JAN_2027), true);
  assert.deepEqual(getAllowedSemestersForControl("27660988", JAN_2027), ["1.er semestre"]);
});

test("L1: el mensaje de error muestra el rango vigente, no uno fijo", () => {
  assert.match(getInvalidGenerationMessage(DEC_2026), /del 21 al 26/);
  assert.match(getInvalidGenerationMessage(JAN_2027), /del 22 al 27/);
});

test("L1: el semestre máximo avanza con la fecha", () => {
  // Generación 26: ingresó en agosto de 2026.
  assert.equal(getAllowedSemestersForControl("26660988", DEC_2026).at(-1), "1.er semestre");
  assert.equal(getAllowedSemestersForControl("26660988", JAN_2027).at(-1), "2.º semestre");
  assert.equal(getAllowedSemestersForControl("26660988", AUG_2027).at(-1), "3.er semestre");
  // Generación 22 en diciembre de 2026: 9.º semestre.
  assert.equal(getAllowedSemestersForControl("22660101", DEC_2026).at(-1), "9.º semestre");
  // Generación 21 en diciembre de 2026: más de 9 semestres.
  assert.equal(getAllowedSemestersForControl("21660988", DEC_2026).at(-1), "Más de 9 semestres");
});

test("L1: no se puede declarar un semestre mayor al que permite la generación", () => {
  assert.equal(isSemesterAllowedForControl("26660988", "5.º semestre", DEC_2026), false);
  assert.equal(isSemesterAllowedForControl("23660089", "7.º semestre", DEC_2026), true);
  assert.equal(isSemesterAllowedForControl("23660089", "8.º semestre", DEC_2026), false);
});

test("L1: una fecha inválida no rompe el cálculo (usa la fecha actual)", () => {
  const range = getGenerationRange(new Date("no-es-fecha"));
  assert.equal(range.maxYY, new Date().getFullYear() % 100);
});
