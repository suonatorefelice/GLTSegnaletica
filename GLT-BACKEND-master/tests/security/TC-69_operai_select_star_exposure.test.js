/**
 * TC-69 — /api/operai: SELECT * espone campi sensibili
 * File: routes/operaiRoutes.js
 * Severity: HIGH
 *
 * La query attuale è `SELECT * FROM operaio ORDER BY Cognome`. Questo test
 * documenta la falla e richiede whitelist esplicita (ID, Nome, Cognome).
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

describe('TC-69 — /api/operai non deve esporre campi sensibili', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('la query NON deve usare SELECT *', async () => {
    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);

    const call = mockQuery.mock.calls.find(c => /FROM operaio/i.test(c[0]));
    expect(call).toBeDefined();
    expect(call[0]).not.toMatch(/SELECT\s+\*/i);
  });

  it('la risposta non deve contenere password/password_hash/codice_fiscale', async () => {
    // Simula cosa tornerebbe il DB con SELECT *
    mockQuery.mockResolvedValue([[
      {
        ID: 1,
        Nome: 'Mario',
        Cognome: 'Rossi',
        password: 'SECRET',
        password_hash: '$2b$10$abc',
        codice_fiscale: 'RSSMRA80A01H501Z',
        badge_code: 'B-001',
      },
    ]]);

    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && Array.isArray(res.body)) {
      res.body.forEach(op => {
        expect(op).not.toHaveProperty('password');
        expect(op).not.toHaveProperty('password_hash');
        expect(op).not.toHaveProperty('codice_fiscale');
        expect(op).not.toHaveProperty('badge_code');
      });
    }
  });

  it('la risposta contiene solo ID/Nome/Cognome', async () => {
    mockQuery.mockResolvedValue([[
      { ID: 1, Nome: 'Mario', Cognome: 'Rossi' },
    ]]);

    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body[0]) {
      const allowed = new Set(['ID', 'Nome', 'Cognome']);
      Object.keys(res.body[0]).forEach(k => {
        expect(allowed.has(k)).toBe(true);
      });
    }
  });
});
