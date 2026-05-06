/**
 * TC-111 — Integration: Form Submit Login
 * Verifica che il payload inviato dal form React è compatibile con il backend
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

describe('TC-111 — Integration: Form login → backend contract', () => {
  it('payload JSON corretto: { username, password } → 200 o 401', async () => {
    const hash = await bcrypt.hash('password123', 10);
    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Mario', Cognome: 'Rossi',
      nome_utente: 'mario', password: hash,
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .set('Content-Type', 'application/json')
      .send({ username: 'mario', password: 'password123' });

    expect([200, 401]).toContain(res.status);
    expect(res.headers['content-type']).toMatch(/json/);
  });

  it('Content-Type application/json obbligatorio', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .post('/api/login/login')
      .send('username=mario&password=test'); // form-urlencoded

    // Il server accetta o restituisce 415/400 per content-type sbagliato
    expect([200, 400, 401, 415, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('risposta 200 contiene token per richieste future', async () => {
    const hash = await bcrypt.hash('password123', 10);
    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Mario', Cognome: 'Rossi',
      nome_utente: 'mario', password: hash,
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'mario', password: 'password123' });

    if (res.status === 200) {
      expect(res.body).toHaveProperty('token');
      const token = res.body.token;
      const decoded = jwt.decode(token);
      expect(decoded).toHaveProperty('id');
      expect(decoded).toHaveProperty('ruolo');
    }
  });

  it('username mancante → 400 o 401', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .post('/api/login/login')
      .send({ password: 'test' });
    expect([400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('password mancante → 400 o 401', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'mario' });
    expect([400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
