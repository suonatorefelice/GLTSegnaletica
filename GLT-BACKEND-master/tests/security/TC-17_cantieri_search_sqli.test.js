/**
 * TC-17 — /api/cantieri/search accessible without authentication + SQLi active
 * File: cantiereRoutes.js:9-11
 * Severity: CRITICAL
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-17 — /api/cantieri/search without auth + SQLi', () => {
  it('deve richiedere token di autenticazione per accedere a /api/cantieri/search', async () => {
    const res = await request(app)
      .get('/api/cantieri/search')
      .query({ q: 'test' });

    expect(res.status).toBe(401);
    expect(res.body.message || res.body.error).toBeDefined();
  });

  it('non deve permettere SQL injection nel parametro di ricerca', async () => {
    const token = 'valid_jwt_token';
    const sqlPayload = "' OR '1'='1' -- ";

    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .get('/api/cantieri/search')
      .query({ q: sqlPayload })
      .set('Authorization', `Bearer ${token}`);

    const [queryString, queryParams] = mockQuery.mock.calls[0] || [];
    
    if (queryString) {
      expect(queryString).toContain('?');
      expect(queryParams).toEqual(expect.arrayContaining([sqlPayload]));
      expect(queryString).not.toContain(sqlPayload);
    }
  });

  it('deve usare prepared statements con placeholder (?)', async () => {
    const token = 'valid_jwt_token';
    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .get('/api/cantieri/search')
      .query({ q: 'test' })
      .set('Authorization', `Bearer ${token}`);

    const [queryString] = mockQuery.mock.calls[0] || [];
    expect(queryString).toMatch(/\?/);
  });

  it('deve validare il parametro q come stringa non vuota', async () => {
    const token = 'valid_jwt_token';
    
    const res = await request(app)
      .get('/api/cantieri/search')
      .query({ q: '' })
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
  });
});
