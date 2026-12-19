import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import {
  computeCorridorHealthIndex,
  computeStats,
  corridorsToGeoJSON,
  detectCluster,
  findNearestCorridor,
  reportsToCSV,
  reportsToGeoJSON
} from "./geo.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const FRONTEND_DIR = path.join(ROOT_DIR, "frontend");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DEFAULT_CORRIDORS_FILE = path.join(DATA_DIR, "corridors.json");
const DEFAULT_REPORTS_FILE = path.join(DATA_DIR, "reports.json");

dotenv.config({ path: path.join(ROOT_DIR, ".env"), override: true });

function heuristicFallback(note, lat, lng, nearestCorridor, hasMedia) {
  const txt = (note || "").toLowerCase();
  let category = "residuos";
  let severity = "media";
  let title = "Alerta ambiental ciudadana en Cartago";
  let safetyProtocol =
    "Mantén una distancia prudente del punto reportado y evita manipular residuos o sustancias desconocidas.";
  let followUpQuestion = hasMedia
    ? null
    : "¿Hay escombros de construcción, basuras domésticas o riesgo de obstrucción de drenaje?";

  if (/incend|fuego|quema|humo|desbord|creciente|inund|avalanch|desliz|derrumbe/.test(txt)) {
    category = "emergencia";
    severity = "critica";
    title = "Emergencia ambiental: riesgo activo";
    safetyProtocol =
      "Evacúa de inmediato hacia una zona alta o segura, aléjate de cauces, laderas o humo y llama de inmediato al 119 (Bomberos) o 123.";
    followUpQuestion = "¿Hay personas, viviendas o vías bloqueadas en riesgo inmediato?";
  } else if (/yaguarund|fauna|animal|zarig|iguana|ave|serpiente|perro|gato/.test(txt)) {
    category = "fauna";
    severity = /herid|atropell|riesgo/.test(txt) ? "alta" : "media";
    title = "Avistamiento / alerta de fauna silvestre";
    safetyProtocol =
      "No te acerques, no alimentes ni intentes capturar al animal. Mantén distancia de 15 m y alerta a CVC o Bomberos.";
    followUpQuestion = "¿El animal está herido, atrapado o cerca de una vía vehicular?";
  } else if (/vertim|agua|quebrada|rio|río|espuma|aceite|olor/.test(txt)) {
    category = "vertimiento";
    severity = "alta";
    title = "Posible vertimiento o afectación hídrica";
    safetyProtocol =
      "No entres en contacto con el agua ni inhales vapores cercanos. Registra la evidencia desde la orilla segura.";
    followUpQuestion = "¿Observas cambio de color, espuma o descarga directa de tubería?";
  } else if (/árbol|arbol|tala|rama|poda|caída|caida/.test(txt)) {
    category = "arbolado";
    severity = "media";
    title = "Novedad en arbolado urbano / cobertura verde";
    safetyProtocol =
      "Si hay ramas inestables o riesgo eléctrico, mantente fuera del área de caída y señaliza a distancia.";
    followUpQuestion = "¿Hay cables eléctricos cercanos o bloqueo sobre sendero/vía?";
  }

  return {
    category,
    severity,
    title,
    summary:
      note?.trim() ||
      `Reporte georreferenciado cerca de ${nearestCorridor.name} (${nearestCorridor.distanceMeters} m).`,
    safetyProtocol,
    followUpQuestion,
    formalDraft: `Señores entidad competente: Reportamos evento de tipo ${category} (severidad ${severity}) en las coordenadas (${lat}, ${lng}), a ${nearestCorridor.distanceMeters} m de ${nearestCorridor.name}. Se solicita verificación en campo.`
  };
}

async function analyzeWithGemini({ photoFile, audioFile, note, lat, lng, nearestCorridor }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const hasMedia = Boolean(photoFile || audioFile);
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return heuristicFallback(note, lat, lng, nearestCorridor, hasMedia);
  }

  const ai = new GoogleGenAI({ apiKey });
  const parts = [
    {
      text: `Eres el agente ambiental multimodal "Ojo del Yaguarundí" en Cartago, Valle del Cauca, Colombia.
Analiza la evidencia adjunta (foto, audio y/o nota) en coordenadas (${lat}, ${lng}), ubicadas a ${nearestCorridor.distanceMeters} m del corredor "${nearestCorridor.name}".
Nota del ciudadano: "${note || "Sin nota escrita"}".

Responde EXCLUSIVAMENTE un JSON válido con esta estructura exacta:
{
  "category": "residuos" | "vertimiento" | "fauna" | "arbolado" | "emergencia",
  "severity": "baja" | "media" | "alta" | "critica",
  "title": "Título breve de máximo 60 caracteres",
  "summary": "Resumen técnico claro en español de 1 a 2 frases",
  "safetyProtocol": "Protocolo de seguridad inmediato y accionable para el ciudadano en 1 a 2 frases",
  "followUpQuestion": "Una sola pregunta corta para aclarar riesgo/detalle si falta contexto, o null si está completo",
  "formalDraft": "Borrador corto de radicado formal dirigido a la autoridad ambiental de Cartago con ubicación y hechos"
}`
    }
  ];

  if (photoFile) {
    parts.push({
      inlineData: {
        mimeType: photoFile.mimetype || "image/jpeg",
        data: photoFile.buffer.toString("base64")
      }
    });
  }
  if (audioFile) {
    parts.push({
      inlineData: {
        mimeType: audioFile.mimetype || "audio/webm",
        data: audioFile.buffer.toString("base64")
      }
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: [{ role: "user", parts }],
    config: { responseMimeType: "application/json" }
  });

  const parsed = JSON.parse(response.text);
  const validCategories = new Set(["residuos", "vertimiento", "fauna", "arbolado", "emergencia"]);
  const validSeverities = new Set(["baja", "media", "alta", "critica"]);

  return {
    category: validCategories.has(parsed.category) ? parsed.category : "residuos",
    severity: validSeverities.has(parsed.severity) ? parsed.severity : "media",
    title: parsed.title || "Reporte ambiental en Cartago",
    summary: parsed.summary || "Evidencia ambiental procesada.",
    safetyProtocol: parsed.safetyProtocol || "Mantén distancia segura del punto reportado.",
    followUpQuestion: parsed.followUpQuestion || null,
    formalDraft:
      parsed.formalDraft ||
      `Reporte ambiental en (${lat}, ${lng}) cerca de ${nearestCorridor.name}.`
  };
}

export function createApp({
  corridorsFile = DEFAULT_CORRIDORS_FILE,
  reportsFile = DEFAULT_REPORTS_FILE,
  uploadsDir = UPLOADS_DIR
} = {}) {
  const app = express();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 15 * 1024 * 1024 }
  });

  fs.mkdirSync(uploadsDir, { recursive: true });

  app.use(cors());
  app.use(express.json());
  if (fs.existsSync(FRONTEND_DIR)) {
    app.use(express.static(FRONTEND_DIR));
  }
  app.use("/uploads", express.static(uploadsDir));

  const loadCorridorsData = () => JSON.parse(fs.readFileSync(corridorsFile, "utf-8"));
  const loadReports = () =>
    fs.existsSync(reportsFile) ? JSON.parse(fs.readFileSync(reportsFile, "utf-8")) : [];
  const saveReports = (reports) => {
    const tmp = `${reportsFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(reports, null, 2), "utf-8");
    fs.renameSync(tmp, reportsFile);
  };

  const initialSeed = loadReports();

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "ojo-del-yaguarundi", timestamp: new Date().toISOString() });
  });

  app.get("/api/corridors", (_req, res) => {
    const { corridors } = loadCorridorsData();
    res.json(corridorsToGeoJSON(corridors));
  });

  app.get("/api/reports", (_req, res) => {
    const reports = loadReports();
    const corridorHealthIndex = computeCorridorHealthIndex(reports);
    const activeClusters = reports.filter((r) => r.clusterDetected && r.status !== "Atendido").length;
    res.json({
      corridorHealthIndex,
      activeClusters,
      totalReports: reports.length,
      stats: computeStats(reports),
      reports
    });
  });

  app.post(
    "/api/analyze",
    upload.fields([
      { name: "photo", maxCount: 1 },
      { name: "audio", maxCount: 1 }
    ]),
    async (req, res) => {
      try {
        const rawLat =
          req.body.lat !== undefined && req.body.lat !== "" ? Number(req.body.lat) : 4.7469;
        const rawLng =
          req.body.lng !== undefined && req.body.lng !== "" ? Number(req.body.lng) : -75.9119;
        if (
          !Number.isFinite(rawLat) ||
          !Number.isFinite(rawLng) ||
          Math.abs(rawLat) > 90 ||
          Math.abs(rawLng) > 180
        ) {
          return res.status(400).json({ error: "Coordenadas lat/lng inválidas." });
        }

        const lat = rawLat;
        const lng = rawLng;
        const note = String(req.body.note || "").slice(0, 1500);
        const photoFile = req.files?.photo?.[0] || null;
        const audioFile = req.files?.audio?.[0] || null;

        const { corridors, authorities } = loadCorridorsData();
        const existingReports = loadReports();
        const nearestCorridor = findNearestCorridor(lat, lng, corridors);
        const clusterInfo = detectCluster(lat, lng, existingReports, 400);

        let aiResult;
        try {
          aiResult = await analyzeWithGemini({
            photoFile,
            audioFile,
            note,
            lat,
            lng,
            nearestCorridor
          });
        } catch (err) {
          console.warn("Gemini fallback triggered:", err.message);
          aiResult = heuristicFallback(
            note,
            lat,
            lng,
            nearestCorridor,
            Boolean(photoFile || audioFile)
          );
        }

        const authority = authorities[aiResult.category] || authorities.residuos;
        const reportId = `rep-${Date.now()}`;
        let photoUrl = null;
        if (photoFile?.buffer?.length) {
          const extMap = {
            "image/png": ".png",
            "image/webp": ".webp",
            "image/gif": ".gif",
            "image/jpeg": ".jpg"
          };
          const ext = extMap[photoFile.mimetype] || ".jpg";
          const filename = `${reportId}${ext}`;
          fs.writeFileSync(path.join(uploadsDir, filename), photoFile.buffer);
          photoUrl = `uploads/${filename}`;
        }

        const newReport = {
          id: reportId,
          ...aiResult,
          photoUrl,
          nearestCorridor,
          ...clusterInfo,
          authority,
          lat,
          lng,
          status: "Recibido",
          createdAt: new Date().toISOString()
        };

        const updatedReports = [newReport, ...existingReports];
        saveReports(updatedReports);

        res.status(201).json({
          ...newReport,
          corridorHealthIndex: computeCorridorHealthIndex(updatedReports)
        });
      } catch (error) {
        console.error("Error in /api/analyze:", error);
        res.status(500).json({ error: "No se pudo procesar el reporte ambiental." });
      }
    }
  );

  app.post("/api/reports/:id/followup", (req, res) => {
    const { id } = req.params;
    const answer = String(req.body?.answer || "").trim().slice(0, 600);
    if (!answer) {
      return res.status(400).json({ error: "La respuesta de seguimiento es obligatoria." });
    }
    const reports = loadReports();
    const idx = reports.findIndex((r) => r.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: "Reporte no encontrado." });
    }
    const r = reports[idx];
    r.summary = `${r.summary} Detalle adicional: ${answer}`;
    r.formalDraft = `${r.formalDraft} Información complementaria: ${answer}`;
    if (/herid|atropell|químic|quimic|grave|incend/i.test(answer) && r.severity !== "critica") {
      r.severity = "alta";
    }
    r.followUpQuestion = null;
    saveReports(reports);
    res.json({ report: r, corridorHealthIndex: computeCorridorHealthIndex(reports) });
  });

  app.patch("/api/reports/:id/status", (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};
    const allowed = new Set(["Recibido", "En verificación", "Atendido"]);
    if (!allowed.has(status)) {
      return res
        .status(400)
        .json({ error: "Estado inválido. Usa: Recibido, En verificación o Atendido." });
    }

    const reports = loadReports();
    const idx = reports.findIndex((r) => r.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: "Reporte no encontrado." });
    }

    reports[idx].status = status;
    saveReports(reports);
    res.json({
      report: reports[idx],
      corridorHealthIndex: computeCorridorHealthIndex(reports)
    });
  });

  app.post("/api/demo/reset", (_req, res) => {
    saveReports(initialSeed);
    res.json({ ok: true, totalReports: initialSeed.length });
  });

  app.get("/api/export", (req, res) => {
    const format = (req.query.format || "geojson").toLowerCase();
    const reports = loadReports();

    if (format === "csv") {
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="cartago-reportes.csv"');
      return res.send(reportsToCSV(reports));
    }

    res.setHeader("Content-Type", "application/geo+json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="cartago-reportes.geojson"');
    return res.send(JSON.stringify(reportsToGeoJSON(reports), null, 2));
  });

  return app;
}

const isTestRunner = process.argv.some((a) => a.includes("test.mjs") || a === "--test");
if (!isTestRunner) {
  const PORT = Number(process.env.PORT || 3000);
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Ojo del Yaguarundí backend corriendo en http://localhost:${PORT}`);
  });
}
