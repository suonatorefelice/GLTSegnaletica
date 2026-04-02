/**
 * TC-06 — IDOR: Accesso a Dati di Altri Utenti
 * File: interventoRoutes.js:24-40
 * Severity: HIGH
 */

const request = require('supertest');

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
  it('GET /api/interventi/caposquadra/:id deve restituire 403 se il token non corrisponde all\'id', async () => {
    // Utente autenticato ha id=2, tenta di accedere agli interventi di id=1
    const res = await request(app)
      .get('/api/interventi/caposquadra/1')
      .set('Authorization', 'Bearer token_utente_id_2');

    expect(res.status).toBe(403);
  });

  it('DELETE /api/cantieri/:id deve restituire 401 o 403 senza token valido', async () => {
    const res = await request(app)
      .delete('/api/cantieri/99');

    expect([401, 403]).toContain(res.status);
  });

  it('GET /api/badge/:id non deve esporre dati di un responsabile diverso dall\'utente loggato', async () => {
    const res = await request(app)
      .get('/api/badge/1');

    // Senza auth: 401. Con auth di un altro utente: 403.
    expect([401, 403]).toContain(res.status);
  });
});
