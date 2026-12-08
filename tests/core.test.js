const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CONTROL_NUMBER_PATTERN,
  escapeHtml,
  getLocalDate,
  getSafePhotoData,
  isValidState
} = require("../core.js");

test("validates eight-digit control numbers", () => {
  assert.equal(CONTROL_NUMBER_PATTERN.test("22660101"), true);
  assert.equal(CONTROL_NUMBER_PATTERN.test("2266010"), false);
  assert.equal(CONTROL_NUMBER_PATTERN.test("22660A01"), false);
});

test("escapes HTML metacharacters in user-provided values", () => {
  assert.equal(
    escapeHtml(`<script>alert("x")</script> & 'student'`),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;student&#39;"
  );
  assert.equal(escapeHtml(null), "");
});

test("accepts only supported base64 image data URLs", () => {
  assert.equal(getSafePhotoData("data:image/png;base64,AQID"), "data:image/png;base64,AQID");
  assert.equal(getSafePhotoData("data:image/svg+xml;base64,PHN2Zz4="), "");
  assert.equal(getSafePhotoData("https://example.com/photo.png"), "");
  assert.equal(getSafePhotoData(null), "");
});

test("validates stored student and request records", () => {
  const state = {
    students: [
      {
        control: "22660101",
        name: "Ana Estudiante",
        // Corrección 10 (V6): la prueba original usaba "ana@example.edu",
        // "Ingeniería" y "5.º Semestre", valores que la app nunca genera.
        // Ahora isValidState valida contra las listas, así que se usan
        // valores reales; los casos inválidos están en tests/state.test.js.
        email: "l22660101@matehuala.tecnm.mx",
        career: "Ing. en Sistemas Computacionales",
        semester: "5.º semestre"
      }
    ],
    requests: [
      {
        folio: "CF-2026-001",
        studentControl: "22660101",
        type: "Primera vez",
        status: "En revisión",
        paymentRef: "Referencia de demostración",
        photoData: "",
        notice: "Solicitud registrada",
        createdAt: "2026-11-23",
        deliveredAt: null
      }
    ]
  };

  assert.equal(isValidState(state), true);
  assert.equal(isValidState({ students: {}, requests: [] }), false);
  assert.equal(isValidState({ ...state, requests: [{ folio: "incompleta" }] }), false);
});

test("formats the current local date as YYYY-MM-DD", () => {
  assert.match(getLocalDate(), /^\d{4}-\d{2}-\d{2}$/);
});

// --- Corrección 1 (V1, XSS): escapeHtml debe neutralizar HTML inyectado ---

test("V1: un nombre con <img onerror> queda como texto, sin etiquetas", () => {
  const malicious = `<img src=x onerror="alert('xss')">`;
  const escaped = escapeHtml(malicious);
  assert.equal(escaped.includes("<"), false);
  assert.equal(escaped.includes(">"), false);
  assert.equal(
    escaped,
    "&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;"
  );
});

test("V1: las comillas no permiten salir de un atributo value=\"...\"", () => {
  const attack = `" autofocus onfocus="alert(1)`;
  const html = `<input value="${escapeHtml(attack)}">`;
  assert.equal(html, `<input value="&quot; autofocus onfocus=&quot;alert(1)">`);
});

test("V1: la comilla simple también se escapa", () => {
  assert.equal(escapeHtml("O'Brien"), "O&#39;Brien");
});

test("V1: el ampersand se escapa primero y no se duplica", () => {
  assert.equal(escapeHtml("&lt;"), "&amp;lt;");
  assert.equal(escapeHtml("Ingeniería & Sistemas"), "Ingeniería &amp; Sistemas");
});

test("V1: el texto normal con acentos y ñ no se modifica", () => {
  const name = "Ana Sofía Muñoz Cruz";
  assert.equal(escapeHtml(name), name);
});

test("V1: valores no string se convierten a texto de forma segura", () => {
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml(26660988), "26660988");
  assert.equal(escapeHtml(false), "false");
});
