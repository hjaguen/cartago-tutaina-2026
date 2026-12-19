const EARTH_RADIUS_M = 6371000;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Shortest distance in meters from point (pLat, pLng) to line segment (aLat, aLng)-(bLat, bLng).
 */
export function pointToSegmentMeters(pLat, pLng, aLat, aLng, bLat, bLng) {
  const cosLat = Math.cos(toRad(pLat));
  const ax = aLng * cosLat;
  const ay = aLat;
  const bx = bLng * cosLat;
  const by = bLat;
  const px = pLng * cosLat;
  const py = pLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  }
  const projLat = aLat + t * (bLat - aLat);
  const projLng = aLng + t * (bLng - aLng);
  return haversineMeters(pLat, pLng, projLat, projLng);
}

export function findNearestCorridor(lat, lng, corridors) {
  let best = { id: "cartago", name: "Corredor Cartago", distanceMeters: 9999 };
  for (const corridor of corridors) {
    const pts = corridor.coordinates?.length
      ? corridor.coordinates
      : [[corridor.center.lat, corridor.center.lng]];
    if (pts.length === 1) {
      const dist = haversineMeters(lat, lng, pts[0][0], pts[0][1]);
      if (dist < best.distanceMeters) {
        best = { id: corridor.id, name: corridor.name, distanceMeters: dist };
      }
      continue;
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const dist = pointToSegmentMeters(
        lat,
        lng,
        pts[i][0],
        pts[i][1],
        pts[i + 1][0],
        pts[i + 1][1]
      );
      if (dist < best.distanceMeters) {
        best = { id: corridor.id, name: corridor.name, distanceMeters: dist };
      }
    }
  }
  return best;
}

export function detectCluster(lat, lng, reports, radiusMeters = 400) {
  let nearbyCount = 0;
  for (const r of reports) {
    if (r.status === "Atendido") continue;
    const dist = haversineMeters(lat, lng, r.lat, r.lng);
    if (dist <= radiusMeters) {
      nearbyCount += 1;
    }
  }
  return {
    clusterDetected: nearbyCount > 0,
    clusterCount: nearbyCount,
    clusterRadiusMeters: radiusMeters
  };
}

export function computeCorridorHealthIndex(reports) {
  const weights = { baja: 3, media: 6, alta: 12, critica: 20 };
  let penalty = 0;
  for (const r of reports) {
    if (r.status === "Atendido") continue;
    if (r.category === "fauna" && r.severity === "baja") continue;
    penalty += weights[r.severity] || 5;
    if (r.clusterDetected) penalty += 5;
  }
  return Math.max(10, Math.min(100, 100 - penalty));
}

export function computeStats(reports) {
  const byCategory = { residuos: 0, vertimiento: 0, fauna: 0, arbolado: 0, emergencia: 0 };
  const byStatus = { Recibido: 0, "En verificación": 0, Atendido: 0 };
  for (const r of reports) {
    if (byCategory[r.category] !== undefined) byCategory[r.category] += 1;
    if (byStatus[r.status] !== undefined) byStatus[r.status] += 1;
  }
  return { byCategory, byStatus };
}

export function corridorsToGeoJSON(corridors) {
  return {
    type: "FeatureCollection",
    features: corridors.map((c) => ({
      type: "Feature",
      properties: { id: c.id, name: c.name, type: c.type },
      geometry: {
        type: "LineString",
        coordinates: c.coordinates.map(([lat, lng]) => [lng, lat])
      }
    }))
  };
}

export function reportsToGeoJSON(reports) {
  return {
    type: "FeatureCollection",
    features: reports.map((r) => ({
      type: "Feature",
      properties: {
        id: r.id,
        category: r.category,
        severity: r.severity,
        title: r.title,
        summary: r.summary,
        nearestCorridor: r.nearestCorridor?.name || "",
        distanceMeters: r.nearestCorridor?.distanceMeters ?? null,
        clusterDetected: Boolean(r.clusterDetected),
        clusterCount: r.clusterCount ?? 0,
        authority: r.authority?.name || "",
        status: r.status,
        createdAt: r.createdAt
      },
      geometry: {
        type: "Point",
        coordinates: [r.lng, r.lat]
      }
    }))
  };
}

export function reportsToCSV(reports) {
  const headers = [
    "id",
    "createdAt",
    "category",
    "severity",
    "status",
    "title",
    "lat",
    "lng",
    "nearestCorridor",
    "distanceMeters",
    "clusterDetected",
    "authority"
  ];
  const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = reports.map((r) =>
    [
      r.id,
      r.createdAt,
      r.category,
      r.severity,
      r.status,
      r.title,
      r.lat,
      r.lng,
      r.nearestCorridor?.name || "",
      r.nearestCorridor?.distanceMeters ?? "",
      Boolean(r.clusterDetected),
      r.authority?.name || ""
    ]
      .map(escape)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}
