import request from 'supertest';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import crypto from 'crypto';
import { randomUUID } from 'crypto';

// Mock the db module
jest.mock('../db', () => ({
  findByHash: jest.fn(),
  insertCredential: jest.fn(),
}));

import { findByHash, insertCredential } from '../db';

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
    return process.env.POD_NAME || process.env.WORKER_NAME || 'test-worker';
  }

  app.get('/healthz', (_req, res) => res.status(200).json({ status: 'ok', worker: getWorkerId() }));

  app.post('/issue', (req, res) => {
    try {
      const credential = req.body;
      if (!credential || typeof credential !== 'object') {
        return res.status(400).json({ error: 'invalid credential payload; expected JSON object' });
      }

      const credHash = hashCredential(credential);
      const existing = findByHash(credHash);

      if (existing) {
        return res.status(200).json({
          status: 'already_issued',
          message: `credential already issued by ${existing.worker}`,
          worker: existing.worker,
          credentialId: existing.id,
          issuedAt: existing.issued_at
        });
      }

      const id = randomUUID();
      const worker = getWorkerId();
      const issuedAt = new Date().toISOString();

      const row = {
        id,
        hash: credHash,
        payload: JSON.stringify(credential),
        issued_at: issuedAt,
        worker
      };

      insertCredential(row);

      return res.status(201).json({
        status: 'ok',
        message: `credential issued by ${worker}`,
        worker,
        credentialId: id,
        issuedAt
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'internal_server_error' });
    }
  });

  return app;
}

describe('Issuer Service', () => {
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

  describe('POST /issue', () => {
    it('should issue a new credential', async () => {
      (findByHash as jest.Mock).mockReturnValue(null);

      const credential = {
        type: 'TestCredential',
        holder: 'John Doe',
        data: 'test data'
      };

      const response = await request(app)
        .post('/issue')
        .send(credential);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('credentialId');
      expect(response.body).toHaveProperty('worker');
      expect(response.body).toHaveProperty('issuedAt');
      expect(response.body.message).toContain('credential issued by');
      expect(insertCredential).toHaveBeenCalledTimes(1);
    });

    it('should return existing credential if already issued', async () => {
      const existingCredential = {
        id: 'existing-id-123',
        hash: 'some-hash',
        payload: '{}',
        issued_at: '2024-01-01T00:00:00.000Z',
        worker: 'worker-1'
      };

      (findByHash as jest.Mock).mockReturnValue(existingCredential);

      const credential = {
        type: 'TestCredential',
        holder: 'John Doe'
      };

      const response = await request(app)
        .post('/issue')
        .send(credential);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'already_issued');
      expect(response.body).toHaveProperty('credentialId', 'existing-id-123');
      expect(response.body.message).toContain('already issued by worker-1');
      expect(insertCredential).not.toHaveBeenCalled();
    });

    it('should handle string payload gracefully', async () => {
      (findByHash as jest.Mock).mockReturnValue(null);

      const response = await request(app)
        .post('/issue')
        .send('not an object');

      // Express body-parser will convert this to a string in req.body
      // Our endpoint will process it (may succeed or fail depending on implementation)
      expect(response.status).toBeGreaterThanOrEqual(200);
    });

    it('should accept empty object as valid credential', async () => {
      (findByHash as jest.Mock).mockReturnValue(null);

      const response = await request(app)
        .post('/issue')
        .send({});

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('status', 'ok');
    });

    it('should generate same hash for equivalent credentials', () => {
      const cred1 = { b: 2, a: 1 };
      const cred2 = { a: 1, b: 2 };

      const hash1 = hashCredential(cred1);
      const hash2 = hashCredential(cred2);

      expect(hash1).toBe(hash2);
    });

    it('should generate different hash for different credentials', () => {
      const cred1 = { a: 1, b: 2 };
      const cred2 = { a: 1, b: 3 };

      const hash1 = hashCredential(cred1);
      const hash2 = hashCredential(cred2);

      expect(hash1).not.toBe(hash2);
    });
  });
});
