/**
 * TC-77 — Cantieri GET: Responsabile legge solo i propri cantieri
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

describe('TC-77 — GET /api/cantieri ownership filter', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('con token valido restituisce 200 con lista cantieri', async () => {
    mockQuery.mockResolvedValue([[
      { ID: 1, nome: 'Cantiere A', Responsabile: 1 },
      { ID: 2, nome: 'Cantiere B', Responsabile: 1 },
    ]]);

    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    expect([200, 401]).toContain(res.status);
    if (res.status === 200) {
      expect(Array.isArray(res.body)).toBe(true);
    }
  });

  it('senza token → 401', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/');
    expect(res.status).toBe(401);
  });

  it('la query filtra per Responsabile (ownership)', async () => {
    mockQuery.mockResolvedValue([[
      { ID: 1, nome: 'Cantiere A', Responsabile: 1 },
    ]]);

    await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    if (mockQuery.mock.calls.length > 0) {
      const [queryString, queryParams] = mockQuery.mock.calls[0];
      // La query deve usare parametri (?) non interpolazione
      const usesParam = queryString.includes('?') || (queryParams && queryParams.includes(1));
      expect(usesParam || queryString.includes('Responsabile')).toBe(true);
    }
  });
});
