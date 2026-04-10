/**
 * TC-63 — Data exposure: /api/badge/:id non deve restituire campi sensibili
 * File: routes/badgeRespRoutes.js
 * Severity: HIGH
 *
 * La query attuale è già whitelisted (SELECT Nome, Cognome, nome_utente) ma
 * questo test serve come regressione per impedire futuri SELECT *.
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

describe('TC-63 — /api/badge/:id non espone campi sensibili', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('la risposta non contiene password/password_hash', async () => {
    mockQuery.mockResolvedValue([
      [{
        Nome: 'Mario',
        Cognome: 'Rossi',
        nome_utente: 'mrossi',
        // Simuliamo che il DB possa ritornare anche campi sensibili
        password: '$2b$10$abcdef',
        password_hash: '$2b$10$abcdef',
      }],
    ]);

    const res = await request(app)
      .get('/api/badge/1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body).not.toHaveProperty('password');
    expect(res.body).not.toHaveProperty('password_hash');
    expect(res.body).not.toHaveProperty('hash');
  });

  it('la query SQL non deve usare SELECT *', async () => {
    mockQuery.mockResolvedValue([[{ Nome: 'M', Cognome: 'R', nome_utente: 'mr' }]]);

    await request(app)
      .get('/api/badge/1')
      .set('Authorization', `Bearer ${token}`);

    const call = mockQuery.mock.calls.find(c => /SELECT.*FROM responsabile/i.test(c[0]));
    expect(call).toBeDefined();
    expect(call[0]).not.toMatch(/SELECT\s+\*/i);
  });

  it('GET /api/badge/ lista non deve includere password', async () => {
    mockQuery.mockResolvedValue([[
      { ID: 1, Nome: 'Mario', Cognome: 'Rossi', nome_utente: 'mrossi', password: 'SECRET' },
    ]]);

    const res = await request(app)
      .get('/api/badge/')
      .set('Authorization', `Bearer ${token}`);

    if (Array.isArray(res.body)) {
      res.body.forEach(row => {
        expect(row).not.toHaveProperty('password');
        expect(row).not.toHaveProperty('password_hash');
      });
    }

    // Verifica che la query SELECT sulla lista non usi SELECT *
    const listCall = mockQuery.mock.calls.find(c => /SELECT[\s\S]*FROM\s+responsabile/i.test(c[0]));
    expect(listCall[0]).not.toMatch(/SELECT\s+\*/i);
  });
});
