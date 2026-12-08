// Corrección 12 (N3): recorte de la fotografía antes de reducirla.
// El dibujo en canvas solo existe en el navegador; aquí se prueba el cálculo.
const test = require("node:test");
const assert = require("node:assert/strict");
const { getCoverCrop, PHOTO_OUTPUT_WIDTH, PHOTO_OUTPUT_HEIGHT } = require("../core.js");

test("N3: la foto se guarda en 300×380", () => {
  assert.equal(PHOTO_OUTPUT_WIDTH, 300);
  assert.equal(PHOTO_OUTPUT_HEIGHT, 380);
});

test("N3: una foto horizontal se recorta por los lados, centrada", () => {
  // 4000×3000 (cámara de celular en horizontal)
  const crop = getCoverCrop(4000, 3000, 300, 380);
  assert.deepEqual(crop, { sx: 816, sy: 0, sw: 2368, sh: 3000 });
});

test("N3: una foto vertical muy alta se recorta arriba y abajo, centrada", () => {
  const crop = getCoverCrop(1000, 2000, 300, 380);
  assert.deepEqual(crop, { sx: 0, sy: 367, sw: 1000, sh: 1267 });
});

test("N3: si ya tiene la proporción exacta no se recorta", () => {
  assert.deepEqual(getCoverCrop(600, 760, 300, 380), { sx: 0, sy: 0, sw: 600, sh: 760 });
});

test("N3: dimensiones inválidas devuelven null", () => {
  assert.equal(getCoverCrop(0, 100, 300, 380), null);
  assert.equal(getCoverCrop(NaN, 100, 300, 380), null);
});
