/**
 * TC-161 — Input Validation: responsabileId invalido (0, -1, "abc")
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

describe('TC-161 — responsabileId invalido nei campi', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('GET /api/badge/0 → 400 o 404', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/badge/0').set('Authorization', `Bearer ${token}`);
    expect([400, 401, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('GET /api/badge/-1 → 400 o 404', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/badge/-1').set('Authorization', `Bearer ${token}`);
    expect([400, 401, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('GET /api/badge/abc → 400 o 404', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/badge/abc').set('Authorization', `Bearer ${token}`);
    expect([400, 401, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('GET /api/badge/1e10 (notazione scientifica) → 400 o 404', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/badge/1e10').set('Authorization', `Bearer ${token}`);
    expect([400, 401, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
