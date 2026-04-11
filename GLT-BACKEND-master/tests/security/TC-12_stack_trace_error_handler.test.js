/**
 * TC-12 — Stack Trace Disclosure: Error Handler Espone Dettagli Interni
 * File: app.js:38-40, cantiereRoutes.js:13-16, loginRoutes.js:68
 * Severity: LOW
 */

const request = require('supertest');
const jwt     = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

const token = jwt.sign(
  { id: 1, ruolo: 'responsabile' },
  process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
  { expiresIn: '1h' }
);

beforeEach(() => jest.clearAllMocks());

describe('TC-12 — Stack Trace Disclosure', () => {
  it('un errore DB in cantiereRoutes non deve esporre stack o error.message nella risposta', async () => {
    mockQuery.mockRejectedValue(new Error('ER_BAD_FIELD_ERROR: colonna sconosciuta in field list'));

    const res = await request(app)
      .get('/api/cantieri/search')
      .set('Authorization', `Bearer ${token}`)
      .query({ q: 'test' });

    expect(res.status).toBe(500);
    expect(res.body).not.toHaveProperty('stack');
    expect(res.body).not.toHaveProperty('error');
    expect(res.body).toHaveProperty('message');
  });

  it('un errore DB in loginRoutes non deve esporre stack o error nella risposta', async () => {
    mockQuery.mockRejectedValue(new Error('ECONNREFUSED: connessione al DB rifiutata'));

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'admin', password: 'test' });

    expect(res.status).toBe(500);
    expect(res.body).not.toHaveProperty('stack');
    expect(res.body).not.toHaveProperty('error');
  });

  it('il messaggio di errore non deve contenere path di file o numeri di riga', async () => {
    mockQuery.mockRejectedValue(new Error('Errore interno'));

    const res = await request(app)
      .get('/api/cantieri/search')
      .set('Authorization', `Bearer ${token}`)
      .query({ q: 'test' });

    if (res.status === 500) {
      const msg = JSON.stringify(res.body);
      expect(msg).not.toMatch(/\.js:\d+/);     // no "file.js:42"
      expect(msg).not.toContain('/routes/');    // no path assoluto
      expect(msg).not.toContain('node_modules');
    }
  });
});
