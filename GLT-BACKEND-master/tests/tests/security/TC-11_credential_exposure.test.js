/**
 * TC-11 — Credential Exposure: Hash Password Esposto nella Risposta di Login
 * File: loginRoutes.js:27-37
 * Severity: HIGH
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-11 — Credential Exposure: hash password non esposto', () => {
  it('la risposta del login non deve includere il campo password o password_hash', async () => {
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash('password_corretta', 10);

    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Mario', Cognome: 'Rossi',
      nome_utente: 'mario.rossi', password: hash,
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'mario.rossi', password: 'password_corretta' });

    if (res.status === 200) {
      expect(res.body.user).not.toHaveProperty('password');
      expect(res.body.user).not.toHaveProperty('password_hash');
      expect(JSON.stringify(res.body)).not.toContain(hash);
    }
  });

  it('la risposta non deve contenere campi interni del record DB non necessari', async () => {
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash('pwd', 10);

    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Luigi', Cognome: 'Bianchi',
      nome_utente: 'luigi', password: hash,
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'luigi', password: 'pwd' });

    if (res.status === 200) {
      const userKeys = Object.keys(res.body.user || {});
      expect(userKeys).not.toContain('password');
      // Campi attesi: id, nome, cognome, username, ruolo
      expect(userKeys.sort()).toEqual(['cognome', 'id', 'nome', 'ruolo', 'username'].sort());
    }
  });
});
