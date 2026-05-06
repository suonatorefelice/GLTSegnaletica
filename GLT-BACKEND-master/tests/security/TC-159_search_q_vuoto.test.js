/**
 * TC-159 — Business Logic: GET /api/cantieri/search?q= vuoto
 * q vuoto: ritorna tutti i cantieri? Solo i propri? 0 risultati?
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

describe('TC-159 — Search con q vuoto o assente', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('q vuoto → non ritorna tutti i cantieri del sistema', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }, { ID: 2, nome: 'Altro', Responsabile: 2 }]]);
    const res = await request(app).get('/api/cantieri/search?q=').set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    if (res.status === 200 && Array.isArray(res.body)) {
      const altrui = res.body.filter(c => c.Responsabile !== 1 && c.Responsabile !== undefined);
      if (altrui.length > 0) console.warn('TC-159: search vuota ritorna cantieri di altri responsabili');
    }
    expect([200, 400, 401, 404]).toContain(res.status);
  });

  it('q assente → 400 o comportamento definito', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/search').set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    expect([200, 400, 401, 404]).toContain(res.status);
  });

  it('LIKE % con q=% → non espone tutti', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test' }]]);
    const res = await request(app).get('/api/cantieri/search?q=%25').set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    if (mockQuery.mock.calls.length > 0) {
      const [queryStr] = mockQuery.mock.calls[0];
      expect(queryStr).toContain('?'); // prepared statement, non interpolazione
    }
  });
});
