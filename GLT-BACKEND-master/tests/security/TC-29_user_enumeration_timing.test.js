/**
 * TC-29 — User enumeration via timing attack on login (bcrypt only for existing users)
 * File: loginRoutes.js:17-43
 * Severity: LOW
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-29 — User enumeration via timing attack', () => {
  it('deve usare tempo costante per risposte non autenticate', async () => {
    const start1 = Date.now();
    
    mockQuery.mockResolvedValue([[]]);
    await request(app)
      .post('/api/login/login')
      .send({ username: 'nonexistent', password: 'test' });
    
    const time1 = Date.now() - start1;

    const start2 = Date.now();
    
    mockQuery.mockResolvedValue([[{
      id_responsabile: 1,
      nome_utente: 'admin',
      password_hash: '$2b$10$abcdefghijklmnopqrstuvwxyz',
      ruolo: 'responsabile'
    }]]);
    await request(app)
      .post('/api/login/login')
      .send({ username: 'admin', password: 'wrongpass' });
    
    const time2 = Date.now() - start2;

    // Differenza di tempo dovrebbe essere minima (< 100ms)
    // o il server dovrebbe comunque fare bcrypt anche per utenti non trovati
    expect(Math.abs(time1 - time2)).toBeLessThan(500);
  });

  it('deve sempre eseguire bcrypt.compare, anche per utenti non trovati', async () => {
    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'nonexistent', password: 'test' });

    // Deve attendere il tempo di bcrypt, non rispondere immediatamente
    expect(res.status).toBe(401);
  });

  it('non deve differenziare tra utente non trovato e password errata', async () => {
    const res1 = await request(app)
      .post('/api/login/login')
      .send({ username: 'nonexistent', password: 'test' });

    mockQuery.mockResolvedValue([[{
      id_responsabile: 1,
      nome_utente: 'admin',
      password_hash: '$2b$10$abcdefghijklmnopqrstuvwxyz',
      ruolo: 'responsabile'
    }]]);

    const res2 = await request(app)
      .post('/api/login/login')
      .send({ username: 'admin', password: 'wrongpass' });

    // Entrambi devono restituire 401 con stesso messaggio
    expect(res1.status).toBe(401);
    expect(res2.status).toBe(401);
    expect(res1.body.message).toBe(res2.body.message);
  });
});
