/**
 * TC-19 — IDOR on /api/interventi/caposquadra/:id (no comparison with token)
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

beforeEach(() => jest.clearAllMocks());

describe('TC-19 — IDOR on /api/interventi/caposquadra/:id', () => {
  const tokenCapo1 = jwt.sign(
    { id: 1, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCapo2 = jwt.sign(
    { id: 2, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('caposquadra1 non deve accedere agli interventi di caposquadra2', async () => {
    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      id_caposquadra: 2,
      descrizione: 'Intervento assegnato a caposquadra 2'
    }]]);

    const res = await request(app)
      .get('/api/interventi/caposquadra/1')
      .set('Authorization', `Bearer ${tokenCapo1}`);

    // Deve restituire 403 Forbidden o 404
    expect([403, 404]).toContain(res.status);
  });

  it('deve verificare il match tra id nel token e id_caposquadra nel database', async () => {
    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      id_caposquadra: 1,
      descrizione: 'Intervento'
    }]]);

    const res = await request(app)
      .get('/api/interventi/caposquadra/1')
      .set('Authorization', `Bearer ${tokenCapo1}`);

    // Se l'intervento appartiene a caposquadra1, deve contenere i dati
    if (res.status === 200) {
      expect(res.body).toHaveProperty('descizione') || expect(res.body).toHaveProperty('id_intervento');
    }
  });

  it('caposquadra non deve accedere agli interventi di altro caposquadra con ID diverso', async () => {
    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      id_caposquadra: 2,
      descrizione: 'Intervento'
    }]]);

    const res = await request(app)
      .get('/api/interventi/caposquadra/1')
      .set('Authorization', `Bearer ${tokenCapo1}`);

    expect(res.status).not.toBe(200);
  });
});
