/**
 * TC-07 — Information Disclosure: Debug Endpoint Esposto
 * File: app.js:29-35
 * Severity: HIGH
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

describe('TC-07 — Debug Endpoint: espone process.env', () => {
  it('GET /api/debug non deve essere accessibile senza autenticazione', async () => {
    const res = await request(app).get('/api/debug');

    expect([401, 403, 404]).toContain(res.status);
  });

  it('GET /api/debug non deve esporre variabili d\'ambiente nella risposta', async () => {
    const res = await request(app).get('/api/debug');

    if (res.status === 200) {
      expect(res.body).not.toHaveProperty('env');
      expect(res.body).not.toHaveProperty('nodeVersion');
      expect(res.body).not.toHaveProperty('memory');
    }
  });

  it('GET /api/debug non deve esporre JWT_SECRET o DB_PASSWORD', async () => {
    process.env.JWT_SECRET = 'test_secret_12345';
    process.env.DB_PASSWORD = 'test_db_password';

    const res = await request(app).get('/api/debug');
    const bodyStr = JSON.stringify(res.body);

    expect(bodyStr).not.toContain('test_secret_12345');
    expect(bodyStr).not.toContain('test_db_password');

    delete process.env.JWT_SECRET;
    delete process.env.DB_PASSWORD;
  });
});
