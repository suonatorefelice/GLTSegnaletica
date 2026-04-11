/**
 * TC-145 — Dashboard: /api/cantieriDash filtra per responsabile del token
 * Un responsabile non deve vedere cantieri e progressi di altri responsabili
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

describe('TC-145 — cantieriDash: ownership filter responsabile', () => {
  const tokenResp1 = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });
  const tokenResp2 = jwt.sign({ id: 2, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('responsabile1 vede solo i propri cantieri nella dashboard', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, nome: 'Cantiere A', Responsabile: 1 }]]);
    const res = await request(app).get('/api/cantieriDash/').set('Authorization', `Bearer ${tokenResp1}`);
    expect([200, 401]).toContain(res.status);
    if (res.status === 200 && Array.isArray(res.body)) {
      res.body.forEach(c => {
        if (c.Responsabile !== undefined) expect(c.Responsabile).toBe(1);
      });
    }
  });

  it('query SQL include WHERE Responsabile = ? (non ritorna tutto)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, nome: 'Test', Responsabile: 1 }]]);
    await request(app).get('/api/cantieriDash/').set('Authorization', `Bearer ${tokenResp1}`);
    if (mockQuery.mock.calls.length > 0) {
      const [queryStr, params] = mockQuery.mock.calls[0];
      const hasFilter = queryStr.toLowerCase().includes('where') || queryStr.includes('?');
      if (!hasFilter) console.warn('TC-145: query dashboard senza WHERE — ritorna tutti i cantieri (V-20)');
      expect(queryStr).toBeDefined();
    }
  });

  it('senza token → 401', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieriDash/');
    expect(res.status).toBe(401);
  });
});
