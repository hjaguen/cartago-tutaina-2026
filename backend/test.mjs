import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  computeCorridorHealthIndex,
  computeStats,
  corridorsToGeoJSON,
  detectCluster,
  findNearestCorridor,
  haversineMeters,
  pointToSegmentMeters,
  reportsToCSV,
  reportsToGeoJSON
} from "./geo.js";

import os from "node:os";
process.env.DISABLE_EMAIL_FOR_TEST = "1";
import { createApp } from "./server.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORRIDORS_FILE = path.resolve(__dirname, "../data/corridors.json");
const SEED_REPORTS_FILE = path.resolve(__dirname, "../data/reports.json");

test("haversineMeters returns 0 for identical coordinates and realistic distance in Cartago", () => {
  assert.equal(haversineMeters(4.7469, -75.9119, 4.7469, -75.9119), 0);
  const d = haversineMeters(4.7495, -75.9152, 4.7245, -75.9320);
  assert.ok(d > 2500 && d < 4000, `Expected ~3.3km, got ${d}m`);
});

test("pointToSegmentMeters finds shortest distance to line midpoint", () => {
  const dist = pointToSegmentMeters(4.7500, -75.9150, 4.7500, -75.9200, 4.7500, -75.9100);
  assert.equal(dist, 0);
});

test("findNearestCorridor resolves Parque de la Isleta for nearby coordinates", () => {
  const { corridors } = JSON.parse(fs.readFileSync(CORRIDORS_FILE, "utf-8"));
  const nearest = findNearestCorridor(4.7494, -75.9150, corridors);
  assert.match(nearest.name, /Isleta/i);
  assert.ok(nearest.distanceMeters < 100);
});

test("detectCluster detects nearby unresolved reports within 400m", () => {
  const reports = [
    { lat: 4.7491, lng: -75.9146, status: "Recibido" },
    { lat: 4.7492, lng: -75.9147, status: "Atendido" }
  ];
  const res = detectCluster(4.7495, -75.9150, reports, 400);
  assert.equal(res.clusterDetected, true);
  assert.equal(res.clusterCount, 1);

  const far = detectCluster(4.7000, -75.9800, reports, 400);
  assert.equal(far.clusterDetected, false);
  assert.equal(far.clusterCount, 0);
});

test("computeCorridorHealthIndex and computeStats compute expected values", () => {
  const sample = [
    { category: "residuos", severity: "alta", clusterDetected: true, status: "Recibido" },
    { category: "fauna", severity: "baja", clusterDetected: false, status: "Recibido" },
    { category: "vertimiento", severity: "critica", clusterDetected: false, status: "Atendido" },
    { category: "emergencia", severity: "critica", clusterDetected: false, status: "Recibido" }
  ];
  assert.equal(computeCorridorHealthIndex(sample), 63);
  const stats = computeStats(sample);
  assert.equal(stats.byCategory.residuos, 1);
  assert.equal(stats.byCategory.emergencia, 1);
  assert.equal(stats.byStatus.Atendido, 1);
});

test("GeoJSON and CSV exports produce valid output", () => {
  const { corridors } = JSON.parse(fs.readFileSync(CORRIDORS_FILE, "utf-8"));
  const cg = corridorsToGeoJSON(corridors);
  assert.equal(cg.type, "FeatureCollection");
  assert.ok(cg.features.length >= 6);

  const sample = [
    {
      id: "r1",
      createdAt: "2026-12-19T14:00:00Z",
      category: "residuos",
      severity: "alta",
      status: "Recibido",
      title: "Escombros",
      summary: "Resumen",
      lat: 4.7491,
      lng: -75.9146,
      nearestCorridor: { name: "Parque de la Isleta", distanceMeters: 50 },
      clusterDetected: false,
      authority: { name: "Cartaseo" }
    }
  ];
  const rg = reportsToGeoJSON(sample);
  assert.equal(rg.features[0].geometry.coordinates[0], -75.9146);
  const csv = reportsToCSV(sample);
  assert.match(csv, /^id,createdAt,category/);
  assert.match(csv, /"Escombros"/);
});

test("HTTP integration: analyze, followup, status update, export, and demo reset", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "yaguarundi-test-"));
  const tmpReports = path.join(tmpDir, "reports.json");
  fs.copyFileSync(SEED_REPORTS_FILE, tmpReports);

  const app = createApp({
    corridorsFile: CORRIDORS_FILE,
    reportsFile: tmpReports,
    uploadsDir: path.join(tmpDir, "uploads")
  });
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.ok, true);

    const form = new FormData();
    form.append("lat", "4.7490");
    form.append("lng", "-75.9145");
    form.append("note", "Vertimiento con espuma blanca en la ribera");
    const tinyPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64"
    );
    form.append("photo", new Blob([tinyPng], { type: "image/png" }), "evidencia.png");

    const created = await fetch(`${baseUrl}/api/analyze`, { method: "POST", body: form }).then((r) => r.json());
    assert.equal(created.category, "vertimiento");
    assert.equal(created.clusterDetected, true);
    assert.ok(created.followUpQuestion);
    assert.match(created.caseCode, /^YAG-\d+$/);
    assert.equal(created.timeline.length, 1);
    assert.match(created.photoUrl, /^uploads\/rep-\d+\.png$/);

    const filed = await fetch(`${baseUrl}/api/reports/${created.id}/file-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    }).then((r) => r.json());
    assert.equal(filed.ok, true);
    assert.equal(filed.report.timeline.at(-1).type, "filed");

    const replied = await fetch(`${baseUrl}/api/reports/${created.caseCode}/authority-reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "operaciones@cartaseo.com",
        message: "Punto atendido y limpiado por cuadrilla operativa esta mañana."
      })
    }).then((r) => r.json());
    assert.equal(replied.report.status, "Atendido");
    assert.equal(replied.report.timeline.at(-1).type, "authority_reply");

    const imgRes = await fetch(`${baseUrl}/${created.photoUrl}`);
    assert.equal(imgRes.status, 200);

    const emergencyForm = new FormData();
    emergencyForm.append("lat", "4.7540");
    emergencyForm.append("lng", "-75.9210");
    emergencyForm.append("note", "Desbordamiento de quebrada con creciente súbita");
    const emergency = await fetch(`${baseUrl}/api/analyze`, {
      method: "POST",
      body: emergencyForm
    }).then((r) => r.json());
    assert.equal(emergency.category, "emergencia");
    assert.equal(emergency.authority.phone, "119 / 123");
    assert.ok(emergency.safetyProtocol);

    const prevProtocol = created.safetyProtocol;
    const follow = await fetch(`${baseUrl}/api/reports/${created.id}/followup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer: "Hay una iguana atrapada cerca de cables caídos." })
    }).then((r) => r.json());
    assert.equal(follow.report.followUpQuestion, null);
    assert.match(follow.report.formalDraft, /iguana atrapada/);
    assert.ok(follow.agentAdvice && follow.agentAdvice.length > 10);
    assert.ok(follow.report.safetyProtocol && follow.report.safetyProtocol !== prevProtocol);
    assert.equal(follow.report.timeline.at(-1).type, "followup");

    const patched = await fetch(`${baseUrl}/api/reports/${created.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Atendido" })
    }).then((r) => r.json());
    assert.equal(patched.report.status, "Atendido");

    const bad = await fetch(`${baseUrl}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat: "not-a-number", lng: "-75.9" })
    });
    assert.equal(bad.status, 400);

    const geojson = await fetch(`${baseUrl}/api/export?format=geojson`).then((r) => r.json());
    assert.equal(geojson.type, "FeatureCollection");
    assert.equal(geojson.features.length, 4);

    const reset = await fetch(`${baseUrl}/api/demo/reset`, { method: "POST" }).then((r) => r.json());
    assert.equal(reset.ok, true);
    assert.equal(reset.totalReports, 2);
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
