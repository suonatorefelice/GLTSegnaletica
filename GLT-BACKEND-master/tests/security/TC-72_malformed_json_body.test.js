/**
 * TC-72 — Body parser: JSON malformato
 * File: app.js
 * Severity: LOW
 *
 * Un body JSON invalido deve restituire 400 JSON pulito, non 500 con stack trace.
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-72 — Body JSON malformato', () => {
  it('POST con body JSON malformato risponde 400', async () => {
    const res = await request(app)
      .post('/api/cantieri')
      .set('Content-Type', 'application/json')
      .send('{"nome": "x"'); // JSON troncato

    expect(res.status).toBe(400);
  });

  it('la risposta a JSON malformato non contiene stack trace', async () => {
    const res = await request(app)
      .post('/api/cantieri')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    const body = JSON.stringify(res.body);
    expect(body).not.toMatch(/SyntaxError[\s\S]*at\s+/);
    expect(body).not.toMatch(/node_modules/);
    expect(res.body).not.toHaveProperty('stack');
  });

  it('body JSON valido non genera errore di parsing', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1, affectedRows: 1 }]);
    const res = await request(app)
      .post('/api/cantieri')
      .set('Content-Type', 'application/json')
      .send({ nomeCantiere: 'X' });

    expect(res.status).not.toBe(400);
  });
});
