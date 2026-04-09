/**
 * TC-24 — Missing HTTP security headers (Helmet not installed)
 * File: app.js:14
 * Severity: MEDIUM
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-24 — Missing HTTP security headers', () => {
  it('deve includere X-Content-Type-Options header', async () => {
    const res = await request(app)
      .get('/');

    expect(res.headers['x-content-type-options']).toBeDefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('deve includere X-Frame-Options header', async () => {
    const res = await request(app)
      .get('/');

    expect(res.headers['x-frame-options']).toBeDefined();
  });

  it('deve includere X-XSS-Protection header', async () => {
    const res = await request(app)
      .get('/');

    expect(res.headers['x-xss-protection']).toBeDefined();
  });

  it('deve includere Strict-Transport-Security header', async () => {
    const res = await request(app)
      .get('/');

    expect(res.headers['strict-transport-security']).toBeDefined();
  });

  it('deve includere Content-Security-Policy header', async () => {
    const res = await request(app)
      .get('/');

    expect(res.headers['content-security-policy']).toBeDefined();
  });

  it('deve includere Referrer-Policy header', async () => {
    const res = await request(app)
      .get('/');

    expect(res.headers['referrer-policy']).toBeDefined();
  });

  it('deve includere headers di sicurezza per tutte le risposte', async () => {
    const endpoints = ['/api/login/login', '/api/cantieri/', '/api/operai/'];

    for (const endpoint of endpoints) {
      mockQuery.mockResolvedValue([[]]);
      
      const res = await request(app)
        .get(endpoint)
        .catch(() => {});

      if (res && res.headers) {
        expect(res.headers['x-content-type-options']).toBeDefined();
      }
    }
  });
});
