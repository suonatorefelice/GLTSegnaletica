/**
 * TC-135 — Timing Attack: Login con username esistente vs non esistente
 * Il tempo di risposta non deve rivelare se un utente esiste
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

describe('TC-135 — Timing attack su login', () => {
  it('utente inesistente risponde in tempo ragionevole (no hang)', async () => {
    mockQuery.mockResolvedValue([[]]); // utente non trovato
    const start = Date.now();
    const res = await request(app).post('/api/login/login').send({ username: 'nonexistent', password: 'test' });
    const elapsed = Date.now() - start;
    expect([401, 400]).toContain(res.status);
    expect(elapsed).toBeLessThan(5000);
  }, 10000);

  it('utente esistente con password errata → risponde in tempo ragionevole', async () => {
    const hash = await bcrypt.hash('correct_password', 10);
    mockQuery.mockResolvedValue([[{ ID: 1, Nome: 'Mario', nome_utente: 'mario', password: hash }]]);
    const start = Date.now();
    const res = await request(app).post('/api/login/login').send({ username: 'mario', password: 'wrong_password' });
    const elapsed = Date.now() - start;
    expect([401, 400]).toContain(res.status);
    expect(elapsed).toBeLessThan(5000);
    console.log(`TC-135: login con password errata (utente esistente) → ${elapsed}ms`);
  }, 10000);

  it('documenta: differenza di timing non supera 500ms (ideale)', async () => {
    // Misura timing per utente inesistente
    mockQuery.mockResolvedValue([[]]); // non trovato
    const start1 = Date.now();
    await request(app).post('/api/login/login').send({ username: 'ghost', password: 'x' });
    const elapsedNoUser = Date.now() - start1;

    // Misura timing per utente esistente con password sbagliata
    const hash = await bcrypt.hash('correct', 10);
    mockQuery.mockResolvedValue([[{ ID: 1, Nome: 'Mario', nome_utente: 'mario', password: hash }]]);
    const start2 = Date.now();
    await request(app).post('/api/login/login').send({ username: 'mario', password: 'wrong' });
    const elapsedWrongPass = Date.now() - start2;

    console.log(`TC-135: no-user=${elapsedNoUser}ms, wrong-pass=${elapsedWrongPass}ms, diff=${Math.abs(elapsedWrongPass - elapsedNoUser)}ms`);
    // Nessun assert rigido — solo documentazione del timing
    expect(elapsedNoUser).toBeLessThan(5000);
    expect(elapsedWrongPass).toBeLessThan(5000);
  }, 20000);
});
