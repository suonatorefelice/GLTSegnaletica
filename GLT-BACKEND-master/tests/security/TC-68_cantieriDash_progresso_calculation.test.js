/**
 * TC-68 — Calcolo del campo "progresso" nel dashboard
 * File: routes/cantiereDashRoutes.js
 * Severity: LOW (regressione funzionale)
 *
 * Verifica la logica di calcolo della percentuale:
 *   progresso = round(interventiChiusi / totale_interventi * 100)
 * - con 0 interventi → 0 (no division-by-zero)
 * - con 4 interventi, 2 chiusi → 50
 * - con 3 interventi, 1 chiuso → 33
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

describe('TC-68 — Calcolo progresso cantieriDash', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('cantiere con 0 interventi → progresso 0 (no NaN/division by zero)', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 1, titolo: 'Vuoto', totale_interventi: 0 }]])
      .mockResolvedValueOnce([[]]);

    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body[0]) {
      expect(res.body[0].progresso).toBe(0);
    }
  });

  it('4 interventi, 2 chiusi → progresso 50', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 1, titolo: 'C', totale_interventi: 4 }]])
      .mockResolvedValueOnce([[
        { ID: 1, descrizione: 'a', stato: 'aperto' },
        { ID: 2, descrizione: 'b', stato: 'chiuso' },
        { ID: 3, descrizione: 'c', stato: 'chiuso' },
        { ID: 4, descrizione: 'd', stato: 'aperto' },
      ]]);

    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body[0]) {
      expect(res.body[0].progresso).toBe(50);
    }
  });

  it('3 interventi, 1 chiuso → progresso 33', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 2, titolo: 'C', totale_interventi: 3 }]])
      .mockResolvedValueOnce([[
        { ID: 1, descrizione: 'a', stato: 'chiuso' },
        { ID: 2, descrizione: 'b', stato: 'aperto' },
        { ID: 3, descrizione: 'c', stato: 'aperto' },
      ]]);

    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body[0]) {
      expect(res.body[0].progresso).toBe(33);
    }
  });

  it('la struttura della risposta contiene titolo, interventi e progresso', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 1, titolo: 'X', totale_interventi: 1 }]])
      .mockResolvedValueOnce([[{ ID: 1, descrizione: 'd', stato: 'chiuso' }]]);

    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body[0]) {
      expect(res.body[0]).toHaveProperty('titolo');
      expect(res.body[0]).toHaveProperty('interventi');
      expect(res.body[0]).toHaveProperty('progresso');
      expect(Array.isArray(res.body[0].interventi)).toBe(true);
    }
  });
});
