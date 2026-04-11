/**
 * TC-137 — Operaio non deve accedere a badge e cantieriDash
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

describe('TC-137 — Operaio blocco accesso badge e dashboard', () => {
  const tokenOperaio = jwt.sign({ id: 50, ruolo: 'operaio' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('operaio GET /api/badge/ → 401 o 403', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/badge/').set('Authorization', `Bearer ${tokenOperaio}`);
    expect([401, 403]).toContain(res.status);
  });

  it('operaio GET /api/badge/1 → 401 o 403', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1 }]]);
    const res = await request(app).get('/api/badge/1').set('Authorization', `Bearer ${tokenOperaio}`);
    expect([401, 403]).toContain(res.status);
  });

  it('operaio GET /api/cantieriDash/ → 401 o 403', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieriDash/').set('Authorization', `Bearer ${tokenOperaio}`);
    expect([401, 403]).toContain(res.status);
  });

  it('operaio GET /api/interventi/ → 401 o 403', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/interventi/').set('Authorization', `Bearer ${tokenOperaio}`);
    expect([401, 403]).toContain(res.status);
  });
});
