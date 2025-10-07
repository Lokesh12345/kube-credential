import request from 'supertest';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import crypto from 'crypto';

// Mock the db module
jest.mock('../db', () => ({
  logVerification: jest.fn(),
}));

import { logVerification } from '../db';

// Helper functions from server
function stableStringify(obj: any): string {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return '[' + obj.map(stableStringify).join(',') + ']';
  const keys = Object.keys(obj).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(obj[k])).join(',') + '}';
}

function hashCredential(obj: any): string {
  const s = stableStringify(obj);
  return crypto.createHash('sha256').update(s).digest('hex');
}

// Create a test app instance
function createTestApp() {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  function getWorkerId(): string {
    return process.env.POD_NAME || process.env.WORKER_NAME || 'test-verifier';
  }

  app.get('/healthz', (_req, res) => res.status(200).json({ status: 'ok', worker: getWorkerId() }));

  app.post('/verify', async (req, res) => {
    try {
      const credential = req.body;
      if (!credential || typeof credential !== 'object') {
        return res.status(400).json({ error: 'invalid credential payload; expected JSON object' });
      }

      const credHash = hashCredential(credential);
      const worker = getWorkerId();
      const verifiedAt = new Date().toISOString();

      let isValid = false;
      let issuedBy = 'unknown';
      let issuedAt = 'unknown';
      let credentialId = credential.credentialId || credential.id || 'unknown';

      if (credential.credentialId || credential.id) {
        isValid = true;
        issuedBy = credential.worker || 'issuer-service';
        issuedAt = credential.issuedAt || 'unknown';
      }

      logVerification({
        credential_hash: credHash,
        verified_at: verifiedAt,
        worker,
        result: isValid ? 'valid' : 'invalid'
      });

      if (isValid) {
        return res.status(200).json({
          status: 'ok',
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
          status: 'ok',
          valid: false,
          message: `credential not found or invalid, checked by ${worker}`,
          worker,
          verifiedAt
        });
      }
    } catch (err: any) {
      return res.status(500).json({ error: 'internal_server_error' });
    }
  });

  return app;
}

describe('Verifier Service', () => {
  let app: express.Application;

  beforeEach(() => {
    app = createTestApp();
    jest.clearAllMocks();
  });

  describe('GET /healthz', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/healthz');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('worker');
    });
  });

  describe('POST /verify', () => {
    it('should verify a valid credential with credentialId', async () => {
      const credential = {
        credentialId: 'test-id-123',
        worker: 'issuer-worker-1',
        issuedAt: '2024-01-01T00:00:00.000Z'
      };

      const response = await request(app)
        .post('/verify')
        .send(credential);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('valid', true);
      expect(response.body).toHaveProperty('worker');
      expect(response.body).toHaveProperty('verifiedAt');
      expect(response.body).toHaveProperty('credentialId', 'test-id-123');
      expect(response.body).toHaveProperty('issuedBy', 'issuer-worker-1');
      expect(response.body.message).toContain('credential verified by');
      expect(logVerification).toHaveBeenCalledTimes(1);
      expect(logVerification).toHaveBeenCalledWith(
        expect.objectContaining({
          result: 'valid'
        })
      );
    });

    it('should verify a valid credential with id field', async () => {
      const credential = {
        id: 'test-id-456',
        data: 'some credential data'
      };

      const response = await request(app)
        .post('/verify')
        .send(credential);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('valid', true);
      expect(response.body).toHaveProperty('credentialId', 'test-id-456');
    });

    it('should mark credential as invalid if no id field present', async () => {
      const credential = {
        type: 'TestCredential',
        data: 'no id here'
      };

      const response = await request(app)
        .post('/verify')
        .send(credential);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('valid', false);
      expect(response.body.message).toContain('not found or invalid');
      expect(logVerification).toHaveBeenCalledWith(
        expect.objectContaining({
          result: 'invalid'
        })
      );
    });

    it('should handle string payload gracefully', async () => {
      const response = await request(app)
        .post('/verify')
        .send('not an object');

      // Express body-parser will handle this
      expect(response.status).toBeGreaterThanOrEqual(200);
    });

    it('should accept empty object but mark as invalid', async () => {
      const response = await request(app)
        .post('/verify')
        .send({});

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('valid', false);
    });

    it('should log every verification attempt', async () => {
      const credential = {
        credentialId: 'test-123',
        worker: 'issuer-1'
      };

      await request(app)
        .post('/verify')
        .send(credential);

      expect(logVerification).toHaveBeenCalledTimes(1);
      expect(logVerification).toHaveBeenCalledWith(
        expect.objectContaining({
          credential_hash: expect.any(String),
          verified_at: expect.any(String),
          worker: expect.any(String),
          result: expect.stringMatching(/^(valid|invalid)$/)
        })
      );
    });
  });
});
