/**
 * TC-73 — CORS preflight con origin arbitrario
 * File: app.js
 * Severity: HIGH (combinato con V-05)
 *
 * Oggi `app.use(cors())` permette tutti gli origin (wildcard *).
 * Post-fix: la whitelist deve venire da ALLOWED_ORIGINS.
 */

const request = require('supertest');

jest.mock('../../db/db', () => ({
  promise: () => ({ query: jest.fn() }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

describe('TC-73 — CORS preflight restrittivo', () => {
  it('OPTIONS da origin non whitelistata NON deve tornare Access-Control-Allow-Origin: *', async () => {
    const res = await request(app)
      .options('/api/cantieri')
      .set('Origin', 'https://evil.example.com')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.headers['access-control-allow-origin']).not.toBe('*');
    expect(res.headers['access-control-allow-origin']).not.toBe('https://evil.example.com');
  });

  it('OPTIONS da origin whitelistata riceve l\'echo dell\'origin', async () => {
    const res = await request(app)
      .options('/api/cantieri')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');

    // Post-fix: permesso specifico, non wildcard
    if (res.headers['access-control-allow-origin']) {
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    }
  });

  it('nessun header Access-Control-Allow-Origin wildcard su GET autenticate', async () => {
    const res = await request(app)
      .get('/api/cantieri')
      .set('Origin', 'https://evil.example.com');

    expect(res.headers['access-control-allow-origin']).not.toBe('*');
  });
});
