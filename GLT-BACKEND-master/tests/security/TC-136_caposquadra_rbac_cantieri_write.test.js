/**
 * TC-136 — RBAC: Caposquadra non può modificare/eliminare cantieri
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

describe('TC-136 — Caposquadra RBAC su write cantieri', () => {
  const tokenCapo = jwt.sign({ id: 12, ruolo: 'caposquadra' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('caposquadra PUT /api/cantieri/5 → 403', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]]).mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = await request(app).put('/api/cantieri/5').set('Authorization', `Bearer ${tokenCapo}`).send({ nome: 'Hack' });
    expect([401, 403]).toContain(res.status);
  });

  it('caposquadra DELETE /api/cantieri/5 → 403', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]]).mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = await request(app).delete('/api/cantieri/5').set('Authorization', `Bearer ${tokenCapo}`);
    expect([401, 403]).toContain(res.status);
  });

  it('caposquadra GET /api/cantieri/ → 403 (non ha visibilità cantieri)', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${tokenCapo}`);
    expect([401, 403]).toContain(res.status);
  });

  it('caposquadra GET /api/cantieri/:id → 403', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }]]);
    const res = await request(app).get('/api/cantieri/5').set('Authorization', `Bearer ${tokenCapo}`);
    expect([401, 403]).toContain(res.status);
  });
});
