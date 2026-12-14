// Métrica «tiempo del trámite» (revisión del 10 de diciembre).
const test = require("node:test");
const assert = require("node:assert/strict");
const { getProcessTimeStats, applyStatusChange } = require("../core.js");

test("Tiempo del trámite: días hasta Lista para recoger y hasta Entregada", () => {
  const request = { folio: "CF-2026-010", status: "En revisión", createdAt: "2026-12-01", history: [] };
  applyStatusChange(request, "En revisión", "Solicitud registrada", new Date(2026, 11, 1));
  applyStatusChange(request, "En impresión", "En impresión", new Date(2026, 11, 2));
  applyStatusChange(request, "Lista para recoger", "Lista", new Date(2026, 11, 4));
  applyStatusChange(request, "Entregada", "Entregada", new Date(2026, 11, 9));
  const stats = getProcessTimeStats([request]);
  assert.deepEqual(stats.toReady, { count: 1, average: 3, max: 3 });
  assert.deepEqual(stats.toDelivered, { count: 1, average: 8, max: 8 });
});

test("Tiempo del trámite: promedio con un decimal y máximo", () => {
  const make = (createdAt, readyAt) => ({
    status: "Lista para recoger",
    createdAt,
    history: [
      { date: createdAt, status: "En revisión" },
      { date: readyAt, status: "Lista para recoger" }
    ]
  });
  const stats = getProcessTimeStats([make("2026-12-01", "2026-12-02"), make("2026-12-01", "2026-12-03"), make("2026-12-01", "2026-12-03")]);
  assert.deepEqual(stats.toReady, { count: 3, average: 1.7, max: 2 });
  assert.deepEqual(stats.toDelivered, { count: 0, average: null, max: null });
});

test("Tiempo del trámite: sin datos o con fechas inválidas no inventa valores", () => {
  assert.deepEqual(getProcessTimeStats([]).toReady, { count: 0, average: null, max: null });
  assert.deepEqual(getProcessTimeStats(null).toDelivered, { count: 0, average: null, max: null });
  const broken = {
    status: "Entregada",
    createdAt: "fecha",
    deliveredAt: "2026-12-09",
    history: [{ date: "fecha", status: "En revisión" }]
  };
  assert.equal(getProcessTimeStats([broken]).toDelivered.count, 0);
});

test("Tiempo del trámite: no cuenta solicitudes sin registro desde el inicio (datos de ejemplo)", () => {
  const sample = {
    status: "Lista para recoger",
    createdAt: "2026-11-12",
    history: [{ date: "2026-11-12", status: "Lista para recoger" }]
  };
  assert.equal(getProcessTimeStats([sample]).toReady.count, 0);
});
