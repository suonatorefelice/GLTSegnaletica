/**
 * TC-71 — Error handler: 404 su rotta non esistente
 * File: app.js
 * Severity: LOW
 *
 * Express di default risponde con HTML "Cannot GET /xxx". Post-fix deve
 * restituire JSON con 404 e senza stack trace.
 */

const request = require('supertest');

jest.mock('../../db/db', () => ({
  promise: () => ({ query: jest.fn() }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

describe('TC-71 — 404 handler', () => {
  it('rotta inesistente restituisce status 404', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
  });

  it('la risposta 404 è JSON, non HTML', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.headers['content-type']).toMatch(/json/);
  });

  it('la risposta 404 non contiene stack trace', async () => {
    const res = await request(app).get('/api/does-not-exist');
    const body = JSON.stringify(res.body);
    expect(body).not.toMatch(/at\s+\S+\s+\(.*\.js:\d+/);
    expect(body).not.toMatch(/node_modules/);
  });

  it('POST su rotta inesistente restituisce 404', async () => {
    const res = await request(app).post('/api/nope').send({});
    expect(res.status).toBe(404);
  });
});
