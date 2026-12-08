// V2/V3: hash SHA-256 de claves (no es seguridad real en un sitio estático).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { sha256Hex } = require("../core.js");

test("V2: sha256Hex coincide con el vector de prueba estándar", async () => {
  // SHA-256("abc"), FIPS 180-2
  assert.equal(
    await sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
});

test("V2: app.js ya no contiene la clave en texto plano, solo su hash", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.equal(source.includes('"admin2026"'), false);
  const match = source.match(/ADMIN_PASSCODE_SHA256 = "([0-9a-f]{64})"/);
  assert.ok(match, "no se encontró ADMIN_PASSCODE_SHA256");
  // La clave de demostración documentada en el README sigue funcionando.
  assert.equal(await sha256Hex("admin2026"), match[1]);
  assert.notEqual(await sha256Hex("Admin2026"), match[1]);
});

// V3: NIP del alumno
const { isValidNip, getNipHash, isValidState, MAX_NIP_ATTEMPTS } = require("../core.js");

test("V3: el NIP debe tener exactamente 4 dígitos", () => {
  assert.equal(isValidNip("1234"), true);
  assert.equal(isValidNip("123"), false);
  assert.equal(isValidNip("12345"), false);
  assert.equal(isValidNip("12a4"), false);
  assert.equal(isValidNip(1234), false);
  assert.equal(MAX_NIP_ATTEMPTS, 5);
});

test("V3: el mismo NIP produce hashes distintos para alumnos distintos", async () => {
  const a = await getNipHash("22660101", "1234");
  const b = await getNipHash("22660145", "1234");
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.notEqual(a, b);
  assert.equal(await getNipHash("22660101", "1234"), a, "es determinista");
  assert.notEqual(await getNipHash("22660101", "4321"), a);
});

test("V3: los alumnos de ejemplo usan el NIP documentado 1234", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const pairs = [...source.matchAll(/control: "(\d{8})",[\s\S]*?nipHash: "([0-9a-f]{64})"/g)];
  assert.equal(pairs.length, 3);
  for (const [, control, hash] of pairs) {
    assert.equal(await getNipHash(control, "1234"), hash, control);
  }
});

test("V3: isValidState acepta nipHash ausente (datos anteriores) y rechaza valores inválidos", () => {
  const student = {
    control: "22660101",
    name: "Ana Sofía Mendoza Cruz",
    email: "l22660101@matehuala.tecnm.mx",
    career: "Ing. en Sistemas Computacionales",
    semester: "5.º semestre"
  };
  assert.equal(isValidState({ students: [student], requests: [] }), true);
  assert.equal(isValidState({ students: [{ ...student, nipHash: "1234" }], requests: [] }), false);
  assert.equal(isValidState({ students: [{ ...student, nipHash: "a".repeat(64) }], requests: [] }), true);
});
