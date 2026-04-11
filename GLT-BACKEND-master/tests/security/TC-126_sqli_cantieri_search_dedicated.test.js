/**
 * TC-126 — SQL Injection dedicato: GET /api/cantieri/search?q=
 * Vulnerabilità confermata: `LIKE '%${q}%'` — interpolazione diretta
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

describe('TC-126 — SQLi dedicato GET /api/cantieri/search', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('query usa prepared statement con ? (non interpolazione)', async () => {
    mockQuery.mockResolvedValue([[]]);
    await request(app).get("/api/cantieri/search?q=test").set('Authorization', `Bearer ${token}`);
    if (mockQuery.mock.calls.length > 0) {
      const [queryStr] = mockQuery.mock.calls[0];
      expect(queryStr).toContain('?');
      expect(queryStr).not.toMatch(/LIKE\s+'%test%'/);
    }
  });

  it("payload SQLi ' OR '1'='1 → non ritorna tutti i record", async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get("/api/cantieri/search?q=' OR '1'='1").set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    if (mockQuery.mock.calls.length > 0) {
      const [queryStr] = mockQuery.mock.calls[0];
      expect(queryStr).not.toContain("' OR '1'='1");
    }
  });

  it("payload UNION SELECT → non espone schema DB", async () => {
    mockQuery.mockResolvedValue([[]]);
    const payload = "' UNION SELECT table_name,2,3 FROM information_schema.tables--";
    const res = await request(app).get(`/api/cantieri/search?q=${encodeURIComponent(payload)}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    if (mockQuery.mock.calls.length > 0) {
      const [queryStr] = mockQuery.mock.calls[0];
      expect(queryStr).not.toContain('UNION SELECT');
    }
  });

  it("q vuoto → ritorna array vuoto o tutti (documenta comportamento)", async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test' }]]);
    const res = await request(app).get('/api/cantieri/search?q=').set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    expect([200, 401, 404]).toContain(res.status);
  });

  it("senza token → 401", async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/search?q=test');
    expect(res.status).toBe(401);
  });
});
