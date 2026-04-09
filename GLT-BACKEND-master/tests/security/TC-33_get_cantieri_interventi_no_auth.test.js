/**
 * TC-33 — GET /cantieri/:id and GET /interventi/:id without authentication
 * File: cantiereRoutes.js:19-43, interventoRoutes.js:47-66
 * Severity: CRITICAL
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

describe('TC-33 — GET /cantieri/:id and /interventi/:id without auth', () => {
  it('GET /api/cantieri/:id deve richiedere autenticazione', async () => {
    mockQuery.mockResolvedValue([[{
      id_cantiere: 1,
      nome: 'Cantiere Test'
    }]]);

    const res = await request(app)
      .get('/api/cantieri/1');

    expect(res.status).toBe(401);
  });

  it('GET /api/interventi/:id deve richiedere autenticazione', async () => {
    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      descrizione: 'Intervento Test'
    }]]);

    const res = await request(app)
      .get('/api/interventi/1');

    expect(res.status).toBe(401);
  });

  it('con token valido, GET /api/cantieri/:id deve essere accessibile', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([[{
      id_cantiere: 1,
      nome: 'Cantiere Test'
    }]]);

    const res = await request(app)
      .get('/api/cantieri/1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(401);
  });

  it('con token valido, GET /api/interventi/:id deve essere accessibile', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'caposquadra' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      descrizione: 'Intervento Test'
    }]]);

    const res = await request(app)
      .get('/api/interventi/1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(401);
  });

  it('token non valido deve restituire 401', async () => {
    const res = await request(app)
      .get('/api/cantieri/1')
      .set('Authorization', 'Bearer invalid_token');

    expect(res.status).toBe(401);
  });

  it('senza header Authorization deve restituire 401', async () => {
    const res = await request(app)
      .get('/api/interventi/1');

    expect(res.status).toBe(401);
  });
});
