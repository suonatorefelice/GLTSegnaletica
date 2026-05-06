/**
 * TC-166 — GET /api/badge/ lista responsabili senza autenticazione
 * Verifica che l'endpoint richieda autenticazione e non esponga password.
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

describe('TC-166 — GET /api/badge/ senza autenticazione', () => {
  it('GET /api/badge/ senza token deve restituire 401, non 200', async () => {
    const res = await request(app).get('/api/badge/');
    expect(res.status).toBe(401);
    expect(res.status).not.toBe(200);
  });

  it('GET /api/badge/ con token responsabile valido → 200 o 403 (mai 500)', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[{ ID: 1, Nome: 'Rossi', Cognome: 'Mario', email: 'mario@example.com' }]]);
    const res = await request(app)
      .get('/api/badge/')
      .set('Authorization', `Bearer ${token}`);
    expect([200, 403]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('risposta non deve esporre campi password anche se il DB li restituisce', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[
      {
        ID: 1,
        Nome: 'Rossi',
        email: 'mario@example.com',
        password: 'supersecret',
        password_hash: '$2b$10$hashedvalue',
      },
    ]]);
    const res = await request(app)
      .get('/api/badge/')
      .set('Authorization', `Bearer ${token}`);
    if (res.status === 200 && Array.isArray(res.body)) {
      res.body.forEach((item) => {
        expect(item).not.toHaveProperty('password');
        expect(item).not.toHaveProperty('password_hash');
      });
    } else {
      // Se 401/403, l'accesso è già bloccato — pass
      expect([401, 403]).toContain(res.status);
    }
  });
});
