/**
 * TC-62 — IDOR: accesso ai dettagli di altri responsabili
 * File: routes/badgeRespRoutes.js
 * Severity: HIGH
 *
 * Un responsabile A (id=1) non dovrebbe poter leggere il badge del responsabile B (id=2).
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

describe('TC-62 — IDOR cross-responsabile su /api/badge/:id', () => {
  const tokenRespA = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCapo = jwt.sign(
    { id: 10, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('responsabile A NON deve leggere badge di responsabile B', async () => {
    mockQuery.mockResolvedValue([[{ Nome: 'Luigi', Cognome: 'Verdi', nome_utente: 'lverdi' }]]);

    const res = await request(app)
      .get('/api/badge/2')
      .set('Authorization', `Bearer ${tokenRespA}`);

    // Post-fix: 403. Oggi restituisce 200 → red test
    expect([401, 403]).toContain(res.status);
  });

  it('responsabile A PUÒ leggere il proprio badge', async () => {
    mockQuery.mockResolvedValue([[{ Nome: 'Mario', Cognome: 'Rossi', nome_utente: 'mrossi' }]]);

    const res = await request(app)
      .get('/api/badge/1')
      .set('Authorization', `Bearer ${tokenRespA}`);

    expect(res.status).toBe(200);
  });

  it('caposquadra NON deve accedere a /api/badge/:id', async () => {
    mockQuery.mockResolvedValue([[{ Nome: 'x', Cognome: 'y', nome_utente: 'z' }]]);

    const res = await request(app)
      .get('/api/badge/1')
      .set('Authorization', `Bearer ${tokenCapo}`);

    expect([401, 403]).toContain(res.status);
  });

  it('richiesta senza token deve restituire 401', async () => {
    const res = await request(app).get('/api/badge/1');
    expect(res.status).toBe(401);
  });
});
