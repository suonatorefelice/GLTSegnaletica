/**
 * TC-02 — SQL Injection: Authentication Bypass (tabella operaio)
 * File: loginRoutes.js:41-43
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

describe('TC-02 — SQL Injection: Auth Bypass (operaio)', () => {
  const payload = "' OR 1=1 LIMIT 1 -- ";

  it('non deve autenticare con payload SQLi che bypassa la seconda query', async () => {
    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: payload, password: 'x' });

    expect(res.status).toBe(401);
    expect(res.body).not.toHaveProperty('user');
  });

  it('entrambe le query (responsabile e operaio) devono usare placeholder (?)', async () => {
    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .post('/api/login/login')
      .send({ username: payload, password: 'x' });

    expect(mockQuery).toHaveBeenCalledTimes(2);

    mockQuery.mock.calls.forEach(([queryString]) => {
      expect(queryString).toContain('?');
      expect(queryString).not.toContain(payload);
    });
  });
});
