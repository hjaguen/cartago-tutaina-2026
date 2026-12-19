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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORRIDORS_FILE = path.resolve(__dirname, "../data/corridors.json");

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
    { category: "vertimiento", severity: "critica", clusterDetected: false, status: "Atendido" }
  ];
  assert.equal(computeCorridorHealthIndex(sample), 83);
  const stats = computeStats(sample);
  assert.equal(stats.byCategory.residuos, 1);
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
