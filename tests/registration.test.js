// Corrección 5 (V4/L8): validación del registro de alumnos.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CAREER_OPTIONS,
  getInstitutionalEmail,
  isValidInstitutionalEmail,
  normalizeStudentName,
  isValidStudentName
} = require("../core.js");

test("V4: el correo institucional se construye con el número de control", () => {
  assert.equal(getInstitutionalEmail("26660500"), "l26660500@matehuala.tecnm.mx");
});

test("V4: solo se acepta el correo l<control>@matehuala.tecnm.mx", () => {
  assert.equal(isValidInstitutionalEmail("l26660500@matehuala.tecnm.mx", "26660500"), true);
  assert.equal(isValidInstitutionalEmail("  L26660500@Matehuala.TecNM.mx ", "26660500"), true);
  assert.equal(isValidInstitutionalEmail("alumno@gmail.com", "26660500"), false);
  assert.equal(isValidInstitutionalEmail("l22660101@matehuala.tecnm.mx", "26660500"), false);
  assert.equal(isValidInstitutionalEmail("l26660500@matehuala.tecnm.mx.evil.com", "26660500"), false);
  assert.equal(isValidInstitutionalEmail(undefined, "26660500"), false);
});

test("L8: el nombre acepta letras con acentos, ñ y ü", () => {
  assert.equal(isValidStudentName("Ana Sofía Mendoza Cruz"), true);
  assert.equal(isValidStudentName("José Ñúñez Güemes"), true);
});

test("L8: el nombre rechaza números, símbolos, HTML y una sola palabra", () => {
  assert.equal(isValidStudentName("Ana123 López"), false);
  assert.equal(isValidStudentName("<img src=x onerror=alert(1)>"), false);
  assert.equal(isValidStudentName("Ana_López"), false);
  assert.equal(isValidStudentName("Ana"), false);
  assert.equal(isValidStudentName("   "), false);
  assert.equal(isValidStudentName(null), false);
});

test("L8: el nombre se normaliza quitando espacios repetidos", () => {
  assert.equal(normalizeStudentName("  Luis   Fernando  Pérez "), "Luis Fernando Pérez");
  assert.equal(isValidStudentName("  Luis   Fernando  Pérez "), true);
});

test("L8: el nombre no puede pasar de 100 caracteres", () => {
  const longName = "Ana " + "A".repeat(100);
  assert.equal(isValidStudentName(longName), false);
});

test("V4: la lista de carreras coincide con las opciones del formulario", () => {
  assert.equal(CAREER_OPTIONS.length, 5);
  assert.ok(CAREER_OPTIONS.includes("Ing. en Sistemas Computacionales"));
});
