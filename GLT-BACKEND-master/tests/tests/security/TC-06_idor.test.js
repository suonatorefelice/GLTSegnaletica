/**
 * TC-06 — IDOR: Accesso a Dati di Altri Utenti
 * File: interventoRoutes.js:24-40
 * Severity: HIGH
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => {
  jest.clearAllMocks();
  mockQuery.mockResolvedValue([[{ ID: 1, descrizione: 'Intervento altrui' }]]);
});

describe('TC-06 — IDOR: accesso a risorse di altri utenti', () => {
  it('GET /api/interventi/caposquadra/:id deve restituire 403 se il token appartiene a un altro caposquadra', async () => {
    // Utente autenticato id=2, tenta di accedere agli interventi di id=1
    const token = jwt.sign(
      { id: 2, ruolo: 'caposquadra' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .get('/api/interventi/caposquadra/1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body).toHaveProperty('message', 'Accesso negato.');
  });

  it('DELETE /api/cantieri/:id deve restituire 401 con token non valido', async () => {
    const res = await request(app)
      .delete('/api/cantieri/99')
      .set('Authorization', 'Bearer token_non_valido');

    expect(res.status).toBe(401);
  });

  it('GET /api/badge/:id deve restituire 401 senza token', async () => {
    const res = await request(app).get('/api/badge/1');

    expect(res.status).toBe(401);
  });
});
