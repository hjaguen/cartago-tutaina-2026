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

export function findNearestCorridor(lat, lng, corridors) {
  let best = { name: "Corredor Cartago", distanceMeters: 9999 };
  for (const corridor of corridors) {
    const points = corridor.coordinates?.length ? corridor.coordinates : [[corridor.center.lat, corridor.center.lng]];
    for (const [pLat, pLng] of points) {
      const dist = haversineMeters(lat, lng, pLat, pLng);
      if (dist < best.distanceMeters) {
        best = { name: corridor.name, distanceMeters: dist };
      }
    }
  }
  return best;
}

export function detectCluster(lat, lng, reports, radiusMeters = 400) {
  for (const r of reports) {
    if (r.status === "Atendido") continue;
    const dist = haversineMeters(lat, lng, r.lat, r.lng);
    if (dist <= radiusMeters) {
      return true;
    }
  }
  return false;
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
