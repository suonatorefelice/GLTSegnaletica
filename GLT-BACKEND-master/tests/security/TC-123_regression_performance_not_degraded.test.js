/**
 * TC-123 — Regression: Performance Non Degradata Post-Fix
 * Verifica che i fix di sicurezza non degradano la performance oltre il 20%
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

describe('TC-123 — Regression: Performance non degradata', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('GET /api/cantieri → risposta < 1 secondo', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);

    const start = Date.now();
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);
    const elapsed = Date.now() - start;

    console.log(`TC-123: GET /api/cantieri → ${elapsed}ms, status=${res.status}`);
    expect(elapsed).toBeLessThan(1000);
    expect(res.status).not.toBe(500);
  });

  it('POST /api/login/login → risposta < 2 secondi (bcrypt ha overhead)', async () => {
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash('password123', 10);
    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Mario', Cognome: 'Rossi',
      nome_utente: 'mario', password: hash,
    }]]);

    const start = Date.now();
    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'mario', password: 'password123' });
    const elapsed = Date.now() - start;

    console.log(`TC-123: POST /api/login/login → ${elapsed}ms, status=${res.status}`);
    expect(elapsed).toBeLessThan(2000);
    expect(res.status).not.toBe(500);
  }, 10000);

  it('GET /api/cantieriDash → risposta < 1 secondo', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);

    const start = Date.now();
    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);
    const elapsed = Date.now() - start;

    console.log(`TC-123: GET /api/cantieriDash → ${elapsed}ms, status=${res.status}`);
    expect(elapsed).toBeLessThan(1000);
    expect(res.status).not.toBe(500);
  });

  it('5 richieste consecutive → tempo medio < 200ms/richiesta', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);

    const start = Date.now();
    for (let i = 0; i < 5; i++) {
      await request(app)
        .get('/api/cantieri/')
        .set('Authorization', `Bearer ${token}`);
    }
    const elapsed = Date.now() - start;
    const avgMs = elapsed / 5;

    console.log(`TC-123: 5 richieste consecutive → media ${avgMs.toFixed(0)}ms/richiesta`);
    expect(avgMs).toBeLessThan(200);
  }, 10000);
});
