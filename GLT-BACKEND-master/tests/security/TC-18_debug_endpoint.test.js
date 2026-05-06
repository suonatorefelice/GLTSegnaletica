/**
 * TC-18 — /api/debug responds 200 with complete process.env without any controls
 * File: app.js:29-35
 * Severity: CRITICAL
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-18 — Debug endpoint exposes environment variables', () => {
  it('non deve esporre l\'endpoint /api/debug senza controlli', async () => {
    const res = await request(app)
      .get('/api/debug');

    // L'endpoint non deve esistere o deve esigere autenticazione
    expect(res.status).not.toBe(200);
  });

  it('non deve rispondere con process.env', async () => {
    const res = await request(app)
      .get('/api/debug');

    if (res.status === 200) {
      expect(res.body).not.toHaveProperty('DB_HOST');
      expect(res.body).not.toHaveProperty('DB_USER');
      expect(res.body).not.toHaveProperty('DB_PASSWORD');
      expect(res.body).not.toHaveProperty('JWT_SECRET');
    }
  });

  it('se /api/debug esiste, deve richiedere autenticazione amministratore', async () => {
    const resNoAuth = await request(app)
      .get('/api/debug');

    expect(resNoAuth.status).not.toBe(200);
    expect(resNoAuth.status).toBe(401 || 403);
  });

  it('non deve logare o espandere variabili d\'ambiente sensibili', async () => {
    const res = await request(app)
      .get('/api/debug');

    // Se risponde, non deve contenere credenziali
    if (res.body && typeof res.body === 'object') {
      expect(JSON.stringify(res.body)).not.toContain(process.env.DB_PASSWORD || '');
      expect(JSON.stringify(res.body)).not.toContain(process.env.JWT_SECRET || '');
    }
  });
});
