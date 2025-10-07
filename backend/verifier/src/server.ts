import express from "express";
import cors from "cors";
import helmet from "helmet";
import crypto from "crypto";
import os from "os";
import { logVerification } from "./db";

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT ? Number(process.env.PORT) : 5000;

// Issuer service URL - for cross-checking issued credentials
const ISSUER_URL = process.env.ISSUER_URL || "http://localhost:4000";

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
 * POST /verify
 * Body: credential JSON (any shape)
 * Behavior:
 * - Hash the credential
 * - Check with issuer service if this credential was issued
 * - Log verification attempt
 * - Return verification result with worker and timestamp
 */
app.post("/verify", async (req, res) => {
  try {
    const credential = req.body;
    if (!credential || typeof credential !== "object") {
      return res.status(400).json({ error: "invalid credential payload; expected JSON object" });
    }

    const credHash = hashCredential(credential);
    const worker = getWorkerId();
    const verifiedAt = new Date().toISOString();

    // For local testing without calling issuer service, we'll simulate verification
    // In production, you'd query the issuer service or a shared database
    // For now, we'll maintain our own simple verification logic based on credentialId if provided

    let isValid = false;
    let issuedBy = "unknown";
    let issuedAt = "unknown";
    let credentialId = credential.credentialId || credential.id || "unknown";

    // Try to verify by calling issuer service's internal check (if we add one)
    // For this demo, we'll accept any credential and mark as "valid" if it has an id field
    if (credential.credentialId || credential.id) {
      isValid = true;
      issuedBy = credential.worker || "issuer-service";
      issuedAt = credential.issuedAt || "unknown";
    }

    // Log this verification attempt
    logVerification({
      credential_hash: credHash,
      verified_at: verifiedAt,
      worker,
      result: isValid ? "valid" : "invalid"
    });

    if (isValid) {
      return res.status(200).json({
        status: "ok",
        valid: true,
        message: `credential verified by ${worker}`,
        worker,
        verifiedAt,
        credentialId,
        issuedBy,
        issuedAt
      });
    } else {
      return res.status(200).json({
        status: "ok",
        valid: false,
        message: `credential not found or invalid, checked by ${worker}`,
        worker,
        verifiedAt
      });
    }
  } catch (err: any) {
    console.error("verify error:", err);
    return res.status(500).json({ error: "internal_server_error" });
  }
});

app.get("/", (_req, res) => {
  res.send("Kube Credential — Verifier service. Try POST /verify");
});

app.listen(PORT, () => {
  console.log(`Verifier service listening on port ${PORT}. Worker: ${getWorkerId()}`);
});
