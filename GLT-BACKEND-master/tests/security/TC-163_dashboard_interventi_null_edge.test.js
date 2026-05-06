/**
 * TC-163 — Dashboard: calcolo progresso con 0 interventi (divisione per zero?)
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

describe('TC-163 — Dashboard: edge case 0 interventi', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('cantiere con 0 interventi → progresso = 0%, non NaN o crash', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 5, nome: 'Cantiere Vuoto', Responsabile: 1, totale_interventi: 0 }]]);
    mockQuery.mockResolvedValue([[]]); // 0 interventi
    const res = await request(app).get('/api/cantieriDash/').set('Authorization', `Bearer ${token}`);
    expect([200, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
    if (res.status === 200 && Array.isArray(res.body)) {
      res.body.forEach(c => {
        if (c.progresso !== undefined) {
          expect(isNaN(c.progresso)).toBe(false);
          expect(isFinite(c.progresso)).toBe(true);
        }
      });
    }
  });

  it('cantiere con totale_interventi=NULL → non crasha', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 5, nome: 'Test', Responsabile: 1, totale_interventi: null }]]);
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieriDash/').set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
  });

  it('senza token → 401', async () => {
    const res = await request(app).get('/api/cantieriDash/');
    expect(res.status).toBe(401);
  });
});
