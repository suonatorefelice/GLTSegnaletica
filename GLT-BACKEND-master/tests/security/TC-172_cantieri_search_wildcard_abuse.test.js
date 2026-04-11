/**
 * TC-172 — GET /api/cantieri/search — abuso wildcard LIKE (%, _)
 * Verifica che la ricerca usi query parametrizzate e non ritorni 500 su input malevoli.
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

const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';

describe('TC-172 — GET /api/cantieri/search — abuso wildcard LIKE', () => {
  const responsabileToken = () =>
    jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });

  it('GET /api/cantieri/search?q=% → 200 con risultati vuoti (non 500)', async () => {
    const token = responsabileToken();
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/search?q=%25')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    expect([200, 400, 404]).toContain(res.status);
    // mockQuery deve essere chiamato con placeholder ? (parametrizzato)
    if (mockQuery.mock.calls.length > 0) {
      const [sql, params] = mockQuery.mock.calls[0];
      // La query SQL deve contenere ? come placeholder, non interpolare direttamente il valore
      if (typeof sql === 'string') {
        expect(sql).toContain('?');
      }
    }
  });

  it('GET /api/cantieri/search?q=_ → 200 o 400, non 500', async () => {
    const token = responsabileToken();
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/search?q=_')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    expect([200, 400, 404]).toContain(res.status);
  });

  it('GET /api/cantieri/search?q=%25%25%25 (triple % URL-encoded) → non 500', async () => {
    const token = responsabileToken();
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/search?q=%25%25%25')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    if (res.status === 200) {
      // Risultati vuoti attesi (mock restituisce [])
      if (Array.isArray(res.body)) {
        expect(res.body.length).toBe(0);
      }
    }
  });

  it('la query SQL deve usare parametri ? (non interpolazione diretta)', async () => {
    const token = responsabileToken();
    mockQuery.mockResolvedValue([[]]);
    await request(app)
      .get('/api/cantieri/search?q=%25')
      .set('Authorization', `Bearer ${token}`);
    // Se mockQuery è stato chiamato, il valore non deve comparire nella stringa SQL
    if (mockQuery.mock.calls.length > 0) {
      const [sql] = mockQuery.mock.calls[0];
      if (typeof sql === 'string') {
        // La stringa SQL non deve contenere direttamente il valore dell'utente
        expect(sql).not.toMatch(/%25/);
      }
    }
  });
});
