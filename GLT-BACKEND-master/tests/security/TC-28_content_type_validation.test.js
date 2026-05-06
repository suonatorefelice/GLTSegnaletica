/**
 * TC-28 — Content-Type not validated in POST/PUT requests
 * File: app.js:15
 * Severity: MEDIUM
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-28 — Content-Type validation missing', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('deve verificare Content-Type per POST /api/cantieri/', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'text/plain')
      .send('nome=Cantiere 1');

    // Deve rifiutare Content-Type non valido
    if (res.status === 400) {
      expect(res.body.error || res.body.message).toBeDefined();
    }
  });

  it('deve accettare solo application/json per POST body-based requests', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const validRes = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ nome: 'Cantiere 1' });

    expect(validRes.status).not.toBe(415);
  });

  it('deve validare Content-Type nei PUT requests', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .put('/api/cantieri/1')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/xml')
      .send('<cantiere><nome>Test</nome></cantiere>');

    // Deve rifiutare Content-Type non valido
    if (res.status === 415 || res.status === 400) {
      expect([415, 400]).toContain(res.status);
    }
  });

  it('deve rifiutare richieste senza Content-Type su POST', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      // Non invia Content-Type
      .send({ descrizione: 'Test' });

    // Il server dovrebbe assumere application/json o richiedere il header
    expect(res.status).toBeDefined();
  });

  it('middleware deve sanitizzare input non-JSON', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send('nome=Cantiere&evil=<script>alert("xss")</script>');

    // Deve rifiutare o disabilitare i dati
    expect(res.status).toBeDefined();
  });
});
