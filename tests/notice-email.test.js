// Aviso por correo real con mailto: (revisión del 10 de diciembre).
const test = require("node:test");
const assert = require("node:assert/strict");
const { buildNoticeMailto } = require("../core.js");

const student = {
  control: "22660101",
  name: "Ana Sofía Mendoza Cruz",
  email: "l22660101@matehuala.tecnm.mx"
};
const request = {
  folio: "CF-2026-001",
  type: "Reposición",
  status: "Lista para recoger",
  notice: "Tu credencial está lista & puedes recogerla."
};

test("Aviso por correo: va al correo institucional con asunto y texto del aviso", () => {
  const url = buildNoticeMailto(student, request);
  assert.match(url, /^mailto:l22660101@matehuala\.tecnm\.mx\?subject=/);
  const params = new URLSearchParams(url.slice(url.indexOf("?") + 1));
  assert.equal(params.get("subject"), "CredenFlow · Actualización de credencial (CF-2026-001)");
  const body = params.get("body");
  assert.ok(body.includes("Hola Ana Sofía Mendoza Cruz:"));
  assert.ok(body.includes("Tu credencial está lista & puedes recogerla."), "el & no corta el mensaje");
  assert.ok(body.includes("Folio: CF-2026-001 · Trámite: Reposición · Estado: Lista para recoger"));
});

test("Aviso por correo: no arma el enlace si el correo no es el institucional del alumno", () => {
  assert.equal(buildNoticeMailto({ ...student, email: "ana@gmail.com" }, request), "");
  assert.equal(buildNoticeMailto({ ...student, email: "l22660145@matehuala.tecnm.mx" }, request), "");
  assert.equal(buildNoticeMailto(null, request), "");
  assert.equal(buildNoticeMailto(student, null), "");
});

test("Aviso por correo: un texto con saltos o parámetros no agrega destinatarios", () => {
  const url = buildNoticeMailto(student, { ...request, notice: "x&cc=otro@ejemplo.com\r\nbcc: a@b.c" });
  const params = new URLSearchParams(url.slice(url.indexOf("?") + 1));
  assert.equal(params.get("cc"), null);
  assert.equal(params.get("bcc"), null);
  assert.equal([...params.keys()].join(","), "subject,body");
});
