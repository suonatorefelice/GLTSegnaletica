/**
 * TC-132 — Login: password_hash esposto nel branch operaio/caposquadra
 * La response non deve includere il campo password/password_hash
 */
const request = require('supertest');
const bcrypt = require('bcryptjs');
const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));
const app = require('../../app');
beforeEach(() => jest.clearAllMocks());

describe('TC-132 — Login password_hash non esposto (branch operaio)', () => {
  it('login caposquadra → response non contiene password_hash', async () => {
    const hash = await bcrypt.hash('pass456', 10);
    mockQuery
      .mockResolvedValueOnce([[]]) // responsabile non trovato
      .mockResolvedValueOnce([[{ ID: 12, Nome: 'Carlo', Cognome: 'Squadra', nome_utente: 'csquadra', password: hash }]]);

    const res = await request(app).post('/api/login/login').send({ username: 'csquadra', password: 'pass456' });
    if (res.status === 200) {
      expect(res.body.user).not.toHaveProperty('password');
      expect(res.body.user).not.toHaveProperty('password_hash');
    }
    expect(res.status).not.toBe(500);
  });

  it('login responsabile → response non contiene password', async () => {
    const hash = await bcrypt.hash('password123', 10);
    mockQuery.mockResolvedValue([[{ ID: 1, Nome: 'Mario', Cognome: 'Rossi', nome_utente: 'mario', password: hash }]]);
    const res = await request(app).post('/api/login/login').send({ username: 'mario', password: 'password123' });
    if (res.status === 200) {
      expect(res.body.user).not.toHaveProperty('password');
      expect(res.body.user).not.toHaveProperty('password_hash');
      const bodyStr = JSON.stringify(res.body);
      expect(bodyStr).not.toMatch(/\$2[aby]\$\d+\$/); // bcrypt hash pattern
    }
  });

  it('credenziali errate → no body con dati utente', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).post('/api/login/login').send({ username: 'nessuno', password: 'sbagliata' });
    expect([401, 400]).toContain(res.status);
    expect(res.body).not.toHaveProperty('user');
    expect(res.body).not.toHaveProperty('token');
  });
});
