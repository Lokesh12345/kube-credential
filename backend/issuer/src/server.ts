import express from "express";
import cors from "cors";
import helmet from "helmet";
import { randomUUID } from "crypto";
import crypto from "crypto";
import os from "os";
import { findByHash, insertCredential, CredentialRow } from "./db";

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

/**
 * Worker identification:
 * - In Kubernetes, we'll inject POD_NAME via Downward API into env.
 * - Fall back to hostname.
 */
function getWorkerId(): string {
  return process.env.POD_NAME || process.env.WORKER_NAME || os.hostname();
}

/**
 * Stable hash of a credential object:
 * - Use canonical JSON string (sorted keys) to create deterministic hash.
 */
function stableStringify(obj: any): string {
  if (obj === null || typeof obj !== "object") return JSON.stringify(obj);
  if (Array.isArray(obj)) return "[" + obj.map(stableStringify).join(",") + "]";
  const keys = Object.keys(obj).sort();
  return "{" + keys.map(k => JSON.stringify(k) + ":" + stableStringify(obj[k])).join(",") + "}";
}

function hashCredential(obj: any): string {
  const s = stableStringify(obj);
  return crypto.createHash("sha256").update(s).digest("hex");
}

app.get("/healthz", (_req, res) => res.status(200).json({ status: "ok", worker: getWorkerId() }));

/**
 * POST /issue
 * Body: credential JSON (any shape)
 * Behavior:
 * - Return existing if already issued (based on hash)
 * - Else insert with generated id, store payload as string, return response including worker and issuedAt
 */
app.post("/issue", (req, res) => {
  try {
    const credential = req.body;
    if (!credential || typeof credential !== "object") {
      return res.status(400).json({ error: "invalid credential payload; expected JSON object" });
    }

    const credHash = hashCredential(credential);
    const existing = findByHash(credHash);

    if (existing) {
      return res.status(200).json({
        status: "already_issued",
        message: `credential already issued by ${existing.worker}`,
        worker: existing.worker,
        credentialId: existing.id,
        issuedAt: existing.issued_at
      });
    }

    const id = randomUUID();
    const worker = getWorkerId();
    const issuedAt = new Date().toISOString();

    const row: CredentialRow = {
      id,
      hash: credHash,
      payload: JSON.stringify(credential),
      issued_at: issuedAt,
      worker
    };

    insertCredential(row);

    return res.status(201).json({
      status: "ok",
      message: `credential issued by ${worker}`,
      worker,
      credentialId: id,
      issuedAt
    });
  } catch (err: any) {
    console.error("issue error:", err);
    return res.status(500).json({ error: "internal_server_error" });
  }
});

app.get("/", (_req, res) => {
  res.send("Kube Credential — Issuer service. Try POST /issue");
});

app.listen(PORT, () => {
  console.log(`Issuer service listening on port ${PORT}. Worker: ${getWorkerId()}`);
});