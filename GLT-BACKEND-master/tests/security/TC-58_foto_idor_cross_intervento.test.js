/**
 * TC-58 — IDOR: foto di interventi altrui
 * File: routes/fotoRoutes.js
 * Severity: HIGH
 *
 * Un caposquadra non deve vedere le foto di un intervento che non gli appartiene.
 * Oggi l'endpoint non applica alcun filtro di ownership: restituisce qualunque foto
 * conoscendo l'interventoId.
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

describe('TC-58 — IDOR cross-intervento su /api/foto/intervento/:interventoId', () => {
  const tokenCapoA = jwt.sign(
    { id: 10, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('caposquadra NON deve accedere a foto di intervento non suo', async () => {
    const app = buildApp();
    // Mock: intervento 999 appartiene al caposquadra 20 (non al 10)
    mockQuery.mockResolvedValue([
      [{ ID: 1, data: '2026-04-01', ora: '10:00:00', luogo: 'X', mime_type: 'image/jpeg', Intervento: 999 }],
    ]);

    const res = await request(app)
      .get('/api/foto/intervento/999')
      .set('Authorization', `Bearer ${tokenCapoA}`);

    // Atteso post-fix: 403; oggi ritorna 200 con i dati → red test
    expect([401, 403]).toContain(res.status);
  });

  it('richiesta senza token deve restituire 401', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([[]]);

    const res = await request(app).get('/api/foto/intervento/1');

    expect(res.status).toBe(401);
  });

  it('la query deve filtrare per ownership del caposquadra', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .get('/api/foto/intervento/1')
      .set('Authorization', `Bearer ${tokenCapoA}`);

    // Post-fix: la query dovrebbe joinare con intervento e filtrare
    // per Caposquadra = req.user.id. Oggi non accade → red test.
    const selectCall = mockQuery.mock.calls.find(c => /SELECT.*foto/i.test(c[0]));
    if (selectCall) {
      expect(selectCall[0]).toMatch(/Caposquadra|Responsabile|JOIN/i);
    }
  });
});
