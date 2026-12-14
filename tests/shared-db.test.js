// Base de datos compartida de prueba (server/almacen.js y server/servidor.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { readRecord, saveState } = require("../server/almacen.js");
const { createServer } = require("../server/servidor.js");

function tempDbFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "credenflow-db-"));
  return path.join(dir, "credenflow-db.json");
}

function sampleState(status = "En revisión") {
  return {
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
      {
        folio: "CF-2026-001",
        studentControl: "22660101",
        type: "Primera vez",
        status,
        paymentStatus: "Pagado",
        paymentRef: "Trámite de primera vez (Sin cargo)",
        photoData: "data:image/png;base64,AQID",
        notice: "Aviso",
        createdAt: "2026-12-01",
        deliveredAt: null
      }
    ]
  };
}

test("Base compartida: sin archivo empieza vacía en la versión 0", () => {
  assert.deepEqual(readRecord(tempDbFile()), { version: 0, updatedAt: null, state: null });
});

test("Base compartida: guarda, sube la versión y lo lee cualquier otro equipo", () => {
  const file = tempDbFile();
  const first = saveState(file, 0, sampleState(), new Date(2026, 11, 14));
  assert.equal(first.ok, true);
  assert.equal(first.record.version, 1);
  const second = saveState(file, 1, sampleState("Credencial lista"));
  assert.equal(second.record.version, 2);
  const read = readRecord(file);
  assert.equal(read.version, 2);
  assert.equal(read.state.requests[0].status, "Credencial lista");
});

test("Base compartida: si otro guardó antes, responde conflicto y no pisa sus datos", () => {
  const file = tempDbFile();
  saveState(file, 0, sampleState());
  saveState(file, 1, sampleState("Credencial lista"));
  const late = saveState(file, 1, sampleState("Rechazada"));
  assert.equal(late.ok, false);
  assert.equal(late.code, "CONFLICT");
  assert.equal(late.record.version, 2);
  assert.equal(readRecord(file).state.requests[0].status, "Credencial lista");
});

test("Base compartida: rechaza datos que no cumplen las reglas de core.js", () => {
  const file = tempDbFile();
  const bad = sampleState();
  bad.requests[0].status = "lo que sea";
  const result = saveState(file, 0, bad);
  assert.equal(result.ok, false);
  assert.equal(result.code, "INVALID_STATE");
  assert.equal(readRecord(file).version, 0);
});

test("Servidor de prueba: dos navegadores ven los mismos datos por HTTP", async () => {
  const server = createServer(tempDbFile());
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const empty = await (await fetch(`${base}/api/estado`)).json();
    assert.equal(empty.version, 0);
    assert.equal(empty.state, null);

    // «Departamento» guarda; «alumno» lee lo mismo desde otro navegador.
    const put = await fetch(`${base}/api/estado`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ baseVersion: 0, state: sampleState("Credencial lista") })
    });
    assert.equal(put.status, 200);
    const seen = await (await fetch(`${base}/api/estado`)).json();
    assert.equal(seen.version, 1);
    assert.equal(seen.state.requests[0].status, "Credencial lista");

    // Consulta periódica sin cambios: solo la versión.
    assert.deepEqual(await (await fetch(`${base}/api/estado?version=1`)).json(), { version: 1, changed: false });

    // Guardar con una versión vieja da conflicto (409).
    const stale = await fetch(`${base}/api/estado`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ baseVersion: 0, state: sampleState() })
    });
    assert.equal(stale.status, 409);

    // Solo se publican los archivos del sitio, no el archivo de datos.
    assert.equal((await fetch(`${base}/`)).status, 200);
    assert.equal((await fetch(`${base}/datos/credenflow-db.json`)).status, 404);
    assert.equal((await fetch(`${base}/server/almacen.js`)).status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
