// Base de datos compartida DE PRUEBA para CredenFlow.
//
// Guarda alumnos y solicitudes en un solo archivo JSON en el servidor, para
// que el alumno y Servicios Escolares vean los mismos datos desde equipos
// distintos (por ejemplo, el celular del alumno y la computadora del
// departamento conectados a la misma red).
//
// Es de prueba: no tiene usuarios ni contraseñas en el servidor, no cifra los
// datos y no está pensada para información real. Antes de guardar, valida los
// datos con las mismas reglas de core.js que usa el navegador.
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { migrateState, isValidState } = require("../core.js");

// Las fotos se guardan reducidas (unos 70 KB cada una); 20 MB alcanzan para
// cientos de solicitudes de prueba.
const MAX_BODY_BYTES = 20 * 1024 * 1024;

function emptyRecord() {
  return { version: 0, updatedAt: null, state: null };
}

function readRecord(file) {
  try {
    const record = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!record || !Number.isInteger(record.version) || record.version < 0) return emptyRecord();
    if (record.state !== null && !isValidState(migrateState(record.state))) return emptyRecord();
    return record;
  } catch (error) {
    if (error.code === "ENOENT") return emptyRecord();
    throw error;
  }
}

// Escritura atómica: primero a un archivo temporal y luego se renombra, para
// no dejar el archivo a medias si el proceso se interrumpe.
function writeRecord(file, record) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(record), "utf8");
  fs.renameSync(temp, file);
}

// Guarda un estado nuevo solo si quien lo envía partió de la versión vigente.
// Si otra persona guardó antes, responde «conflict» con la versión actual para
// que el navegador se actualice en lugar de borrar los cambios del otro.
function saveState(file, baseVersion, state, now = new Date()) {
  const current = readRecord(file);
  if (!Number.isInteger(baseVersion) || baseVersion !== current.version) {
    return { ok: false, code: "CONFLICT", record: current };
  }
  const migrated = migrateState(state);
  if (!isValidState(migrated)) {
    return { ok: false, code: "INVALID_STATE", record: current };
  }
  const record = { version: current.version + 1, updatedAt: now.toISOString(), state: migrated };
  writeRecord(file, record);
  return { ok: true, code: "SAVED", record };
}

module.exports = { MAX_BODY_BYTES, emptyRecord, readRecord, writeRecord, saveState };
