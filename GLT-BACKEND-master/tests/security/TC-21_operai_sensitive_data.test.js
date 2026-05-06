/**
 * TC-21 — GET /api/operai/ exposes sensitive data without authentication
 * File: operaiRoutes.js
 * Severity: HIGH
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

describe('TC-21 — GET /api/operai/ exposes sensitive data', () => {
  it('deve richiedere autenticazione per accedere a /api/operai/', async () => {
    const res = await request(app)
      .get('/api/operai/');

    expect(res.status).toBe(401);
  });

  it('non deve rispondere 200 a richieste senza token', async () => {
    const res = await request(app)
      .get('/api/operai/');

    expect(res.status).not.toBe(200);
  });

  it('con token valido, non deve esporre password_hash nella risposta', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([[
      {
        id_operaio: 1,
        nome_utente: 'operaio1',
        password_hash: 'secret_hash',
        nome: 'Mario Rossi'
      }
    ]]);

    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body && Array.isArray(res.body)) {
      res.body.forEach(operaio => {
        expect(operaio).not.toHaveProperty('password_hash');
        expect(operaio).not.toHaveProperty('password');
      });
    }
  });

  it('non deve usare SELECT * se espone dati sensibili', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);

    const [queryString] = mockQuery.mock.calls[0] || [];
    
    // Se la query contiene password_hash nel SELECT, è vulnerabile
    if (queryString && queryString.includes('SELECT')) {
      const selectPart = queryString.match(/SELECT\s+([^FROM]+)/i);
      if (selectPart && selectPart[1].includes('*')) {
        // Usa SELECT * - alto rischio
        expect(selectPart).toBeFalsy();
      }
    }
  });
});
