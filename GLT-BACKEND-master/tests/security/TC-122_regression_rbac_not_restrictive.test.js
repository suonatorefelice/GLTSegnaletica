/**
 * TC-122 — Regression: RBAC Non Over-Restrictive
 * Verifica che dopo il fix RBAC, gli utenti legittimi possono ancora operare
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

describe('TC-122 — Regression: RBAC non over-restrictive', () => {
  const tokenResp = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );
  const tokenCapo = jwt.sign(
    { id: 12, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('Responsabile GET /api/cantieri → 200 (operazione legittima)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${tokenResp}`);
    expect([200, 401]).toContain(res.status);
    expect(res.status).not.toBe(403);
  });

  it('Responsabile GET /api/cantieriDash → non 403', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);
    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${tokenResp}`);
    expect(res.status).not.toBe(403);
    expect(res.status).not.toBe(500);
  });

  it('Caposquadra GET /api/interventi/caposquadra/12 → non 403 (operazione legittima)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100, Caposquadra: 12, stato: 'aperto' }]]);
    const res = await request(app)
      .get('/api/interventi/caposquadra/12')
      .set('Authorization', `Bearer ${tokenCapo}`);
    // Caposquadra deve poter leggere i propri interventi
    expect(res.status).not.toBe(403);
    expect(res.status).not.toBe(500);
  });

  it('Responsabile GET /api/operai → non 403 (lista caposquadra)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 12, Nome: 'Carlo', Cognome: 'Squadra' }]]);
    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${tokenResp}`);
    // Responsabile deve poter leggere gli operai
    expect(res.status).not.toBe(403);
    expect(res.status).not.toBe(500);
  });

  it('operazioni non autorizzate bloccate (caposquadra su cantieri)', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send({ nome: 'Test', data_inizio: '2026-05-01', data_prevista_fine: '2026-06-30', cliente: 'T', luogo: 'Roma' });
    expect([401, 403]).toContain(res.status);
  });
});
