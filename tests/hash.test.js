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
