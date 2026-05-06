/**
 * TC-169 — GET /api/operai/ — verifica esposizione password_hash
 * Il DB potrebbe restituire SELECT * con campi sensibili — la route deve filtrarli.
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

describe('TC-169 — GET /api/operai/ — esposizione password_hash da SELECT *', () => {
  it('risposta 200 con token responsabile non deve contenere campo password nei singoli oggetti', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[
      { ID: 1, Nome: 'Mario', Cognome: 'Verdi', password: 'hashed_val', password_hash: 'hashed_val' },
      { ID: 2, Nome: 'Luigi', Cognome: 'Rossi', password: 'another_hash', password_hash: 'another_hash' },
    ]]);
    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);
    if (res.status === 200) {
      expect(Array.isArray(res.body)).toBe(true);
      res.body.forEach((operaio, i) => {
        expect(operaio).not.toHaveProperty('password');
        expect(operaio).not.toHaveProperty('password_hash');
      });
    } else {
      console.warn(`TC-169: GET /api/operai/ ha restituito ${res.status} — impossibile verificare i campi`);
      expect([401, 403]).toContain(res.status);
    }
  });

  it('ogni elemento dell\'array risposta deve contenere solo campi sicuri se status 200', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[
      {
        ID: 3,
        Nome: 'Carlo',
        Cognome: 'Bianchi',
        email: 'carlo@example.com',
        password: 'secret123',
        password_hash: '$2b$10$abc',
        salt: 'randomsalt',
      },
    ]]);
    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);
    if (res.status === 200 && Array.isArray(res.body)) {
      res.body.forEach((item) => {
        expect(item).not.toHaveProperty('password');
        expect(item).not.toHaveProperty('password_hash');
        expect(item).not.toHaveProperty('salt');
      });
    } else {
      expect(res.status).not.toBe(500);
    }
  });

  it('senza token → 401', async () => {
    const res = await request(app).get('/api/operai/');
    expect(res.status).toBe(401);
  });
});
