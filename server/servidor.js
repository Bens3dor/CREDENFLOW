// Servidor de prueba de CredenFlow: publica el sitio y la base de datos
// compartida (server/almacen.js) en la red local. Solo usa módulos de Node.
//
// Uso:  node server/servidor.js        (puerto 3000)
//       PORT=8080 node server/servidor.js
//
// Después abre la dirección que muestra la consola desde la computadora de
// Servicios Escolares y desde el celular del alumno (misma red Wi-Fi).
"use strict";

const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { MAX_BODY_BYTES, readRecord, saveState } = require("./almacen.js");

const ROOT = path.resolve(__dirname, "..");
const DEFAULT_DB_FILE = path.join(ROOT, "datos", "credenflow-db.json");

// Solo se publican los archivos del sitio; nunca el archivo de datos ni el
// resto del repositorio.
const PUBLIC_FILES = Object.freeze({
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  "/core.js": ["core.js", "text/javascript; charset=utf-8"],
  "/styles.css": ["styles.css", "text/css; charset=utf-8"]
});

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Datos demasiado grandes."), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function createServer(dbFile = DEFAULT_DB_FILE) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    try {
      if (url.pathname === "/api/estado") {
        if (req.method === "GET") {
          const record = readRecord(dbFile);
          // ?version=n: si no hubo cambios solo se responde la versión, para
          // que la consulta periódica de cada navegador sea ligera.
          const known = url.searchParams.has("version") ? Number(url.searchParams.get("version")) : NaN;
          if (Number.isInteger(known) && known === record.version) {
            sendJson(res, 200, { version: record.version, changed: false });
          } else {
            sendJson(res, 200, { ...record, changed: true });
          }
          return;
        }
        if (req.method === "PUT") {
          let payload;
          try {
            payload = JSON.parse(await readBody(req));
          } catch (error) {
            sendJson(res, error.status || 400, { error: error.status ? error.message : "JSON no válido." });
            return;
          }
          const result = saveState(dbFile, payload && payload.baseVersion, payload && payload.state);
          if (result.ok) sendJson(res, 200, { version: result.record.version, updatedAt: result.record.updatedAt });
          else if (result.code === "CONFLICT") sendJson(res, 409, { error: "Otra persona guardó cambios antes.", ...result.record });
          else sendJson(res, 422, { error: "Los datos no cumplen las reglas de CredenFlow.", version: result.record.version });
          return;
        }
        res.setHeader("Allow", "GET, PUT");
        sendJson(res, 405, { error: "Método no permitido." });
        return;
      }

      const file = PUBLIC_FILES[url.pathname];
      if (!file || (req.method !== "GET" && req.method !== "HEAD")) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("No encontrado");
        return;
      }
      const content = fs.readFileSync(path.join(ROOT, file[0]));
      res.writeHead(200, { "Content-Type": file[1], "Cache-Control": "no-cache" });
      res.end(req.method === "HEAD" ? undefined : content);
    } catch (error) {
      console.error(error);
      sendJson(res, 500, { error: "Error interno del servidor de prueba." });
    }
  });
}

function getLanAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((item) => item && item.family === "IPv4" && !item.internal)
    .map((item) => item.address);
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, "0.0.0.0", () => {
    console.log("CredenFlow · servidor de prueba con base de datos compartida");
    console.log(`  En esta computadora:  http://localhost:${port}/`);
    getLanAddresses().forEach((ip) => console.log(`  Desde el celular (misma red Wi-Fi):  http://${ip}:${port}/`));
    console.log(`  Archivo de datos:  ${DEFAULT_DB_FILE}`);
    console.log("  Es solo para pruebas: no uses datos reales. Ctrl + C para detenerlo.");
  });
}

module.exports = { createServer, PUBLIC_FILES };
