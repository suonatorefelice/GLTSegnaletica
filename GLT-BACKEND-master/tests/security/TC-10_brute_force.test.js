/**
 * TC-10 — Brute Force: Assenza di Rate Limiting sul Login
 * File: loginRoutes.js:8
 * Severity: MEDIUM
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => {
  jest.clearAllMocks();
  // Utente trovato ma password sempre sbagliata
  mockQuery.mockResolvedValue([[{
    ID: 1, Nome: 'Admin', Cognome: 'Test',
    nome_utente: 'admin', password: '$2b$10$invalidhashstring',
  }]]);
});

describe('TC-10 — Brute Force: assenza rate limiting', () => {
  it('dopo 5 tentativi falliti deve restituire 429 Too Many Requests', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/api/login/login')
        .send({ username: 'admin', password: `wrong_${i}` });
    }

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'admin', password: 'wrong_6' });

    expect(res.status).toBe(429);
    expect(res.headers).toHaveProperty('retry-after');
  });

  it('la risposta 429 deve includere un messaggio leggibile e il tempo di attesa', async () => {
    for (let i = 0; i < 6; i++) {
      await request(app)
        .post('/api/login/login')
        .send({ username: 'admin', password: `wrong_${i}` });
    }

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'admin', password: 'wrong_7' });

    if (res.status === 429) {
      expect(res.body).toHaveProperty('message');
      expect(res.body.message).toMatch(/troppi tentativi|too many/i);
    }
  });
});
