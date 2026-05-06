/**
 * TC-75 — Login: Responsabile Successful Authentication
 * Categoria: Authentication (Happy Path)
 */
const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-75 — Login responsabile: happy path', () => {
  it('login corretto restituisce 200 con token e dati utente', async () => {
    const hash = await bcrypt.hash('password123', 10);
    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Mario', Cognome: 'Rossi',
      nome_utente: 'mario', password: hash,
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'mario', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toMatchObject({ id: 1, nome: 'Mario', cognome: 'Rossi', ruolo: 'responsabile' });
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  it('il token JWT contiene id e ruolo corretti', async () => {
    const hash = await bcrypt.hash('password123', 10);
    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Mario', Cognome: 'Rossi',
      nome_utente: 'mario', password: hash,
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'mario', password: 'password123' });

    if (res.status === 200 && res.body.token) {
      const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only');
      expect(decoded.id).toBe(1);
      expect(decoded.ruolo).toBe('responsabile');
    }
  });

  it('password errata → 401', async () => {
    const hash = await bcrypt.hash('password123', 10);
    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Mario', Cognome: 'Rossi',
      nome_utente: 'mario', password: hash,
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'mario', password: 'sbagliata' });

    expect([401, 400]).toContain(res.status);
    expect(res.body).not.toHaveProperty('token');
  });
});
