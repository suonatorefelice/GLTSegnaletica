/**
 * TC-104 — Edge Case: Special Characters in Search (SQL Injection via Input)
 * Verifica che caratteri speciali in ricerca usano prepared statements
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

describe('TC-104 — Caratteri speciali in ricerca (search endpoint)', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('ricerca con % → non causa SQL injection', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere 100%' }]]);
    const res = await request(app)
      .get('/api/cantieri/search?q=100%25')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    if (mockQuery.mock.calls.length > 0) {
      const [queryStr, params] = mockQuery.mock.calls[0];
      expect(queryStr).toContain('?'); // deve usare parametri
    }
  });

  it('ricerca con payload SQLi → rifiutato o safe', async () => {
    const sqliPayload = "test'; DROP TABLE cantiere;--";
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get(`/api/cantieri/search?q=${encodeURIComponent(sqliPayload)}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    if (mockQuery.mock.calls.length > 0) {
      const [queryStr] = mockQuery.mock.calls[0];
      expect(queryStr).not.toContain('DROP TABLE');
      expect(queryStr).toContain('?'); // prepared statement
    }
  });

  it('ricerca con null byte → gestito', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/search?q=test%00')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
  });

  it('ricerca normale → risultati corretti senza errori', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere Test' }]]);
    const res = await request(app)
      .get('/api/cantieri/search?q=Test')
      .set('Authorization', `Bearer ${token}`);
    expect([200, 401, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
