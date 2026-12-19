import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { ImapFlow } from "imapflow";

export function isEmailConfigured() {
  if (process.env.DISABLE_EMAIL_FOR_TEST === "1") return false;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  return Boolean(
    user &&
      pass &&
      user !== "centinela.yaguarundi@gmail.com" &&
      pass !== "your_gmail_app_password_here"
  );
}

export async function sendOfficialReportEmail(report, overrideRecipient, uploadsDir) {
  const recipient =
    overrideRecipient ||
    process.env.DEMO_AUTHORITY_EMAIL ||
    report.authority?.email ||
    "administracion@cartaseo.com";

  const subject = `[${report.caseCode}] ${report.title} — Ojo del Yaguarundí Cartago`;
  const mapsUrl = `https://www.google.com/maps?q=${report.lat},${report.lng}`;
  const textBody = `${report.formalDraft}

--- Ficha Técnica de Trazabilidad ---
Código de caso: ${report.caseCode}
Categoría: ${report.category} | Severidad: ${report.severity}
Corredor cercano: ${report.nearestCorridor?.name || "Cartago"} (${report.nearestCorridor?.distanceMeters ?? "-"} m)
Ubicación exacta: ${report.lat}, ${report.lng} (${mapsUrl})

Por favor responda a este correo manteniendo [${report.caseCode}] en el asunto para actualizar automáticamente el estado del reporte en la plataforma ciudadana.`;

  if (!isEmailConfigured()) {
    return {
      ok: true,
      mode: "simulated",
      recipient,
      subject
    };
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  const attachments = [];
  if (uploadsDir) {
    if (report.photoUrl) {
      const photoPath = path.join(uploadsDir, path.basename(report.photoUrl));
      if (fs.existsSync(photoPath)) {
        attachments.push({ filename: path.basename(photoPath), path: photoPath });
      }
    }
    if (report.audioUrl) {
      const audioPath = path.join(uploadsDir, path.basename(report.audioUrl));
      if (fs.existsSync(audioPath)) {
        attachments.push({ filename: path.basename(audioPath), path: audioPath });
      }
    }
  }

  const info = await transporter.sendMail({
    from: `"Ojo del Yaguarundí Cartago" <${process.env.SMTP_USER}>`,
    to: recipient,
    replyTo: process.env.SMTP_USER,
    subject,
    text: textBody,
    attachments
  });

  return {
    ok: true,
    mode: "smtp",
    recipient,
    subject,
    messageId: info.messageId
  };
}

function extractPlainTextFromRawEmail(rawSource) {
  const raw = rawSource.toString("utf-8");
  const parts = raw.split(/\r?\n\r?\n/);
  if (parts.length < 2) return raw.slice(0, 1000);
  const body = parts.slice(1).join("\n\n");
  // If multipart, try to extract text/plain block
  const plainMatch = body.match(/Content-Type:\s*text\/plain[^\r\n]*\r?\n(?:[^\r\n]+\r?\n)*\r?\n([\s\S]*?)(?:\r?\n--|\s*$)/i);
  const candidate = plainMatch ? plainMatch[1] : body;
  // Strip quoted reply lines starting with '>' or 'On ... wrote:'
  const cleanLines = [];
  for (const line of candidate.split(/\r?\n/)) {
    if (/^On .+ wrote:$/i.test(line.trim()) || /^El .+ escribió:$/i.test(line.trim())) break;
    if (line.trim().startsWith(">")) continue;
    cleanLines.push(line);
  }
  return cleanLines.join("\n").replace(/<[^>]+>/g, " ").trim().slice(0, 1200);
}

export async function pollInboxForReplies(onReply) {
  if (!isEmailConfigured()) {
    return { checked: false, reason: "SMTP/IMAP no configurado", processed: 0 };
  }

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    logger: false
  });

  let processed = 0;
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    try {
      const uids = await client.search({ seen: false });
      for (const uid of uids.slice(-20)) {
        const msg = await client.fetchOne(uid, { envelope: true, source: true });
        const subject = msg.envelope?.subject || "";
        const match = subject.match(/\[(YAG-\d+)\]/i) || subject.match(/\b(YAG-\d+)\b/i);
        if (!match) continue;

        const caseCode = match[1].toUpperCase();
        const fromAddr = msg.envelope?.from?.[0]?.address || "Autoridad";
        const bodyText = msg.source ? extractPlainTextFromRawEmail(msg.source) : subject;

        await onReply({ caseCode, from: fromAddr, subject, body: bodyText });
        await client.messageFlagsAdd(uid, ["\\Seen"]);
        processed += 1;
      }
    } finally {
      lock.release();
    }
    await client.logout();
    return { checked: true, processed };
  } catch (err) {
    try {
      await client.logout();
    } catch {
      // ignore
    }
    return { checked: false, error: err.message, processed };
  }
}
