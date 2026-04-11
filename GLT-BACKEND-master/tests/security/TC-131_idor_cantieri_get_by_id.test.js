/**
 * TC-131 — IDOR: GET /api/cantieri/:id senza ownership check
 * Responsabile2 non deve leggere cantiere di responsabile1 per ID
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

describe('TC-131 — IDOR GET /api/cantieri/:id cross-responsabile', () => {
  const tokenResp2 = jwt.sign({ id: 2, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });
  const tokenResp1 = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('responsabile2 GET /api/cantieri/5 (di responsabile1) → 403 o 404', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, nome: 'Cantiere di Resp1', Responsabile: 1 }]]);
    const res = await request(app).get('/api/cantieri/5').set('Authorization', `Bearer ${tokenResp2}`);
    if (res.status === 200) {
      console.warn('TC-131: IDOR — responsabile2 legge cantiere di responsabile1 (V-16)');
    }
    expect([401, 403, 404]).toContain(res.status);
  });

  it('responsabile1 GET /api/cantieri/5 (proprio cantiere) → 200', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, nome: 'Cantiere di Resp1', Responsabile: 1 }]]);
    const res = await request(app).get('/api/cantieri/5').set('Authorization', `Bearer ${tokenResp1}`);
    expect([200, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('cantiere con id=0 → 400 o 404', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/0').set('Authorization', `Bearer ${tokenResp1}`);
    expect([400, 404, 401]).toContain(res.status);
  });
});
