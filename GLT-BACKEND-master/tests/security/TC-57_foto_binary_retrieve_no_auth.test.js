/**
 * TC-57 — GET /api/foto/:id/immagine senza autenticazione
 * File: routes/fotoRoutes.js
 * Severity: HIGH
 *
 * L'endpoint serve direttamente il blob binario di una foto.
 * Documenta la falla: oggi è raggiungibile senza token.
 */

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const fotoRoutes = require('../../routes/fotoRoutes');

const buildApp = () => {
  const app = express();
  app.use('/api/foto', fotoRoutes);
  return app;
};

beforeEach(() => jest.clearAllMocks());

describe('TC-57 — GET /api/foto/:id/immagine richiede autenticazione', () => {
  it('richiesta senza token deve restituire 401', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([
      [{ immagine: Buffer.from('fake-image-bytes'), mime_type: 'image/jpeg' }],
    ]);

    const res = await request(app).get('/api/foto/1/immagine');

    expect(res.status).toBe(401);
  });

  it('con token valido restituisce il binario', async () => {
    const app = buildApp();
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );
    mockQuery.mockResolvedValue([
      [{ immagine: Buffer.from('fake-image-bytes'), mime_type: 'image/png' }],
    ]);

    const res = await request(app)
      .get('/api/foto/1/immagine')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(401);
  });

  it('la query usa parametri, non string interpolation', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([
      [{ immagine: Buffer.from('x'), mime_type: 'image/jpeg' }],
    ]);

    await request(app).get("/api/foto/1%20OR%201=1/immagine");

    const selectCall = mockQuery.mock.calls.find(c => /SELECT.*FROM foto/i.test(c[0]));
    if (selectCall) {
      expect(selectCall[0]).toContain('?');
      expect(Array.isArray(selectCall[1])).toBe(true);
    }
  });
});
