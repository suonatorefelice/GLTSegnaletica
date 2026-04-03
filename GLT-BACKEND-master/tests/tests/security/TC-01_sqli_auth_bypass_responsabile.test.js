/**
 * TC-01 — SQL Injection: Authentication Bypass (tabella responsabile)
 * File: loginRoutes.js:17-19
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

describe('TC-01 — SQL Injection: Auth Bypass (responsabile)', () => {
  const payload = "' OR '1'='1' -- ";

  it('non deve autenticare con payload SQLi nel campo username', async () => {
    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: payload, password: 'x' });

    expect(res.status).toBe(401);
    expect(res.body).not.toHaveProperty('user');
  });

  it('la query deve usare placeholder (?) e non interpolazione diretta', async () => {
    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .post('/api/login/login')
      .send({ username: payload, password: 'x' });

    const [queryString, queryParams] = mockQuery.mock.calls[0];

    expect(queryString).toContain('?');
    expect(queryParams).toEqual(expect.arrayContaining([payload]));
    expect(queryString).not.toContain(payload);
  });

  it('la risposta non deve contenere il campo password_hash', async () => {
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash('password_test', 10);
    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Mario', Cognome: 'Rossi',
      nome_utente: 'mario', password: hash,
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'mario', password: 'password_test' });

    if (res.status === 200) {
      expect(res.body.user).not.toHaveProperty('password_hash');
      expect(res.body.user).not.toHaveProperty('password');
    }
  });
});
