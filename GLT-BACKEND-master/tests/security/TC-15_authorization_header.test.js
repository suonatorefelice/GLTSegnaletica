/**
 * TC-15 — Malformed Authorization Header
 * File: middleware/verifyToken.js
 * Severity: MEDIUM
 * Vulnerabilità: CWE-287 (Improper Authentication)
 *
 * Verifica che il middleware verifyToken gestisca correttamente
 * tutti i formati malformati dell'header Authorization:
 *   - schema diverso da Bearer (es. Token, Basic)
 *   - "Bearer" senza token dopo
 *   - header vuoto
 *   - schema corretto ma token vuoto
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

const PROTECTED_ENDPOINT = '/api/cantieri/';

beforeEach(() => {
  jest.clearAllMocks();
  mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test' }]]);
});

describe('TC-15 — Malformed Authorization Header: deve sempre restituire 401', () => {
  it('Authorization con schema "Token" invece di "Bearer" deve restituire 401', async () => {
    const res = await request(app)
      .get(PROTECTED_ENDPOINT)
      .set('Authorization', 'Token qualche_valore_a_caso');

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('message');
  });

  it('"Authorization: Bearer" senza token dopo lo spazio deve restituire 401', async () => {
    const res = await request(app)
      .get(PROTECTED_ENDPOINT)
      .set('Authorization', 'Bearer ');

    expect(res.status).toBe(401);
  });

  it('"Authorization: Basic ..." (HTTP Basic Auth) deve restituire 401', async () => {
    const fakeBasic = Buffer.from('admin:password').toString('base64');

    const res = await request(app)
      .get(PROTECTED_ENDPOINT)
      .set('Authorization', `Basic ${fakeBasic}`);

    expect(res.status).toBe(401);
  });

  it('Authorization header con sola stringa vuota deve restituire 401', async () => {
    const res = await request(app)
      .get(PROTECTED_ENDPOINT)
      .set('Authorization', '');

    expect(res.status).toBe(401);
  });
});
