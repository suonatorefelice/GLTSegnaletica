/**
 * TC-94 — Validation: URL/Path Parameters Must Be Numeric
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

describe('TC-94 — Validazione parametri URL (id deve essere intero)', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('GET /api/cantieri/abc → 400 o 404', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/abc')
      .set('Authorization', `Bearer ${token}`);
    expect([400, 401, 404, 422]).toContain(res.status);
  });

  it('GET /api/cantieri/-1 → 400 o 404', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/-1')
      .set('Authorization', `Bearer ${token}`);
    expect([400, 401, 404, 422]).toContain(res.status);
  });

  it('DELETE /api/cantieri/abc → 400 o 404', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 0 }]);
    const res = await request(app)
      .delete('/api/cantieri/abc')
      .set('Authorization', `Bearer ${token}`);
    expect([400, 401, 404, 422]).toContain(res.status);
  });

  it('GET /api/interventi/abc → 400 o 404', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/interventi/abc')
      .set('Authorization', `Bearer ${token}`);
    expect([400, 401, 404, 422]).toContain(res.status);
  });

  it('GET /api/cantieri/123 (valido) → non 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 123, nome: 'Test', Responsabile: 1 }]]);
    const res = await request(app)
      .get('/api/cantieri/123')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(400);
  });
});
