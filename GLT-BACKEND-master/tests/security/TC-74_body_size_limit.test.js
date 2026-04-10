/**
 * TC-74 — Body parser: limite dimensione JSON
 * File: app.js
 * Severity: MEDIUM (DoS / memory exhaustion)
 *
 * Oggi `bodyParser.json()` è senza `limit`: il default è 100kb, ma l'applicazione
 * dovrebbe dichiararlo esplicitamente e non accettare body > 1MB.
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../../db/db', () => ({
  promise: () => ({ query: jest.fn().mockResolvedValue([{ insertId: 1, affectedRows: 1 }]) }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

describe('TC-74 — Limite dimensione body JSON', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('body JSON enorme (> 2MB) deve essere rifiutato con 413', async () => {
    // Costruisce un payload JSON di ~2MB
    const bigString = 'A'.repeat(2 * 1024 * 1024);
    const res = await request(app)
      .post('/api/cantieri')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ nomeCantiere: 'Big', descrizione: bigString });

    expect(res.status).toBe(413);
  });

  it('body JSON normale (< 10KB) è accettato', async () => {
    const res = await request(app)
      .post('/api/cantieri')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ nomeCantiere: 'Small' });

    expect(res.status).not.toBe(413);
  });
});
