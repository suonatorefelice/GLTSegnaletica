/**
 * TC-08 — CORS Misconfiguration: Access-Control-Allow-Origin Wildcard
 * File: app.js:14 (app.use(cors()))
 * Severity: HIGH
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

describe('TC-08 — CORS: Access-Control-Allow-Origin non deve essere *', () => {
  it('una richiesta da origine non autorizzata non deve ricevere Access-Control-Allow-Origin: *', async () => {
    const res = await request(app)
      .get('/')
      .set('Origin', 'https://sito-malevolo.evil');

    const header = res.headers['access-control-allow-origin'];

    expect(header).not.toBe('*');
  });

  it('una richiesta da origine autorizzata deve ricevere l\'header CORS corretto', async () => {
    const allowedOrigin = 'https://glt-segnaletica.it';

    const res = await request(app)
      .get('/')
      .set('Origin', allowedOrigin);

    const header = res.headers['access-control-allow-origin'];
    if (header) {
      expect(header).toBe(allowedOrigin);
      expect(header).not.toBe('*');
    }
  });

  it('una richiesta OPTIONS preflight da origine non autorizzata non deve ricevere Allow: *', async () => {
    const res = await request(app)
      .options('/api/cantieri/')
      .set('Origin', 'https://sito-malevolo.evil')
      .set('Access-Control-Request-Method', 'DELETE');

    if (res.headers['access-control-allow-origin']) {
      expect(res.headers['access-control-allow-origin']).not.toBe('*');
    }
  });
});
