// Corrección 8: automatizaciones dentro del navegador.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  generateFolio,
  getPaymentReference,
  isValidPaymentReference,
  appendHistory,
  applyStatusChange,
  getAutomaticNextStatus,
  daysBetween,
  getOverdueRequests,
  REVIEW_ALERT_DAYS,
  DOWNLOAD_ALERT_DAYS
} = require("../core.js");

const DEC_8_2026 = new Date(2026, 11, 8);
const PHOTO = "data:image/png;base64,AQID";

test("Folio automático: consecutivo por año y sin repetir", () => {
  assert.equal(generateFolio([], DEC_8_2026), "CF-2026-001");
  const requests = [{ folio: "CF-2026-001" }, { folio: "CF-2026-002" }];
  assert.equal(generateFolio(requests, DEC_8_2026), "CF-2026-003");
  // Si hay huecos o se borró una solicitud, nunca reutiliza un folio mayor ya emitido.
  assert.equal(generateFolio([{ folio: "CF-2026-007" }], DEC_8_2026), "CF-2026-008");
  // Año nuevo, numeración nueva.
  assert.equal(generateFolio(requests, new Date(2027, 0, 2)), "CF-2027-001");
});

test("Referencia automática: derivada del folio con dígito verificador", () => {
  const ref = getPaymentReference("CF-2026-002");
  assert.match(ref, /^REF-2026002-\d$/);
  assert.equal(getPaymentReference("CF-2026-002"), ref, "siempre la misma para el mismo folio");
  assert.notEqual(getPaymentReference("CF-2026-003"), ref);
  assert.equal(isValidPaymentReference(ref), true);
  // Un error de captura en un dígito se detecta.
  const typo = ref.replace("2026002", "2026012");
  assert.equal(isValidPaymentReference(typo), false);
  assert.equal(getPaymentReference("folio-raro"), "");
});

test("Bandeja de avisos: cada cambio queda registrado con fecha y estado", () => {
  const request = { status: "En revisión", type: "Primera vez", notice: "" };
  appendHistory(request, "Solicitud registrada", DEC_8_2026);
  applyStatusChange(request, "Credencial lista", "Tu credencial digital está lista", new Date(2026, 11, 9));
  assert.equal(request.history.length, 2);
  assert.deepEqual(request.history[1], {
    date: "2026-12-09",
    status: "Credencial lista",
    paymentStatus: "Pagado",
    message: "Tu credencial digital está lista"
  });
  assert.equal(request.statusChangedAt, "2026-12-09");
});

test("Bandeja de avisos: la entrega registra la fecha automáticamente", () => {
  const request = { status: "Credencial lista", type: "Primera vez", deliveredAt: null };
  applyStatusChange(request, "Entregada", "Entregada", DEC_8_2026);
  assert.equal(request.deliveredAt, "2026-12-08");
});

test("Avance automático: reposición con pago confirmado y foto queda Credencial lista", () => {
  const base = { type: "Reposición", status: "En revisión", photoData: PHOTO };
  assert.equal(getAutomaticNextStatus({ ...base, paymentStatus: "Pagado" }), "Credencial lista");
  assert.equal(getAutomaticNextStatus({ ...base, paymentStatus: "Pago por verificar" }), null);
  assert.equal(getAutomaticNextStatus({ ...base, paymentStatus: "Pagado", photoData: "" }), null);
  assert.equal(getAutomaticNextStatus({ ...base, paymentStatus: "Pagado", status: "Rechazada" }), null);
  assert.equal(getAutomaticNextStatus({ ...base, type: "Primera vez", paymentStatus: "Pagado" }), null);
});

test("Alertas: días transcurridos entre fechas locales", () => {
  assert.equal(daysBetween("2026-12-01", DEC_8_2026), 7);
  assert.equal(daysBetween("2026-12-08", DEC_8_2026), 0);
  assert.equal(daysBetween("no-fecha", DEC_8_2026), 0);
});

test("Alertas: solicitudes atrasadas en revisión o credenciales sin descargar", () => {
  const requests = [
    { folio: "A", status: "En revisión", createdAt: "2026-12-01" },
    { folio: "B", status: "En revisión", createdAt: "2026-12-07" },
    { folio: "C", status: "Credencial lista", createdAt: "2026-10-01", statusChangedAt: "2026-11-20" },
    { folio: "D", status: "Credencial lista", createdAt: "2026-10-01", statusChangedAt: "2026-12-05" },
    { folio: "E", status: "Entregada", createdAt: "2026-01-01" }
  ];
  const overdue = getOverdueRequests(requests, DEC_8_2026);
  assert.deepEqual(
    overdue.map((item) => [item.folio, item.days, item.kind]),
    [
      ["C", 18, "download"],
      ["A", 7, "review"]
    ]
  );
  assert.equal(REVIEW_ALERT_DAYS, 3);
  assert.equal(DOWNLOAD_ALERT_DAYS, 10);
});
