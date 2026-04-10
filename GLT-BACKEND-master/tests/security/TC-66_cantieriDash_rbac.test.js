/**
 * TC-66 — RBAC su /api/cantieriDash
 * File: routes/cantiereDashRoutes.js
 * Severity: HIGH
 *
 * Solo il ruolo 'responsabile' autenticato dovrebbe accedere alla dashboard.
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

describe('TC-66 — RBAC su /api/cantieriDash', () => {
  const tokenResp = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );
  const tokenCapo = jwt.sign(
    { id: 10, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );
  const tokenOperaio = jwt.sign(
    { id: 50, ruolo: 'operaio' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('richiesta senza token deve restituire 401', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieriDash/');
    expect(res.status).toBe(401);
  });

  it('responsabile accede con 200', async () => {
    mockQuery.mockResolvedValueOnce([[]]);
    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${tokenResp}`);
    expect(res.status).toBe(200);
  });

  it('caposquadra NON deve accedere', async () => {
    mockQuery.mockResolvedValueOnce([[]]);
    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${tokenCapo}`);
    expect([401, 403]).toContain(res.status);
  });

  it('operaio NON deve accedere', async () => {
    mockQuery.mockResolvedValueOnce([[]]);
    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${tokenOperaio}`);
    expect([401, 403]).toContain(res.status);
  });
});
