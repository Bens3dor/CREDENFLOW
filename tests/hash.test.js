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

test("V2 (revisión 10 dic): no hay clave del panel fija en el código ni publicada en el README", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const readme = fs.readFileSync(path.join(__dirname, "..", "README.md"), "utf8");
  assert.equal(app.includes("admin2026"), false);
  assert.equal(readme.includes("admin2026"), false);
  assert.equal(/ADMIN_PASSCODE_SHA256/.test(app), false, "ya no hay hash fijo de una clave conocida");
  assert.ok(app.includes("ADMIN_HASH_STORAGE_KEY"), "la clave se crea y se guarda por navegador");
});

// Respaldo sin crypto.subtle: el navegador no lo ofrece al abrir el servidor de
// prueba por la IP de la red (http://192.168.x.x), y el registro con NIP fallaba.
const { sha256HexPure } = require("../core.js");
const crypto = require("node:crypto");

test("SHA-256 propio: coincide con los vectores estándar y con node:crypto", () => {
  assert.equal(sha256HexPure("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(sha256HexPure(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(
    sha256HexPure("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"),
    "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1"
  );
  for (const text of ["credenflow-nip:22660342:1234", "ñandú «Ñ» 😀", "x".repeat(55), "y".repeat(64), "z".repeat(1000)]) {
    assert.equal(sha256HexPure(text), crypto.createHash("sha256").update(text, "utf8").digest("hex"), text.slice(0, 20));
  }
});

test("SHA-256 propio: sin crypto.subtle, sha256Hex da el mismo hash del NIP", async () => {
  const withSubtle = await getNipHashForTest("22660101", "1234");
  const original = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  Object.defineProperty(globalThis, "crypto", { value: {}, configurable: true });
  try {
    assert.equal(await getNipHashForTest("22660101", "1234"), withSubtle);
  } finally {
    Object.defineProperty(globalThis, "crypto", original);
  }
});

async function getNipHashForTest(control, nip) {
  return require("../core.js").getNipHash(control, nip);
}

const { isValidAdminPasscode, isValidHash, MIN_ADMIN_PASSCODE_LENGTH } = require("../core.js");

test("Clave del panel: mínimo 8 caracteres con letras y números", () => {
  assert.equal(MIN_ADMIN_PASSCODE_LENGTH, 8);
  assert.equal(isValidAdminPasscode("Escolares2027"), true);
  assert.equal(isValidAdminPasscode("abc12"), false, "muy corta");
  assert.equal(isValidAdminPasscode("solamenteletras"), false, "sin números");
  assert.equal(isValidAdminPasscode("12345678"), false, "sin letras");
  assert.equal(isValidAdminPasscode(" clave2027 "), false, "espacios al inicio o al final");
  assert.equal(isValidAdminPasscode("a1".repeat(33)), false, "más de 64 caracteres");
  assert.equal(isValidAdminPasscode(undefined), false);
});

test("Clave del panel: solo se acepta un hash SHA-256 guardado con formato válido", async () => {
  assert.equal(isValidHash(await sha256Hex("Escolares2027")), true);
  assert.equal(isValidHash("admin2026"), false);
  assert.equal(isValidHash("A".repeat(64)), false);
  assert.equal(isValidHash(null), false);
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
