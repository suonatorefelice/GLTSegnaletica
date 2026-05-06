/**
 * TC-59 — SQL Injection: parametro interventoId in /api/foto/intervento/:interventoId
 * File: routes/fotoRoutes.js
 * Severity: CRITICAL (se non parametrizzato)
 *
 * Verifica che la query usi placeholder parametrizzato e che il payload
 * arrivi nell'array dei parametri, mai inlined nella query string.
 */

const express = require('express');
const request = require('supertest');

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

describe('TC-59 — SQLi su /api/foto/intervento/:interventoId', () => {
  it('la query deve contenere placeholder ?', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([[]]);

    await request(app).get('/api/foto/intervento/1');

    const selectCall = mockQuery.mock.calls.find(c => /SELECT.*FROM foto/i.test(c[0]));
    expect(selectCall).toBeDefined();
    expect(selectCall[0]).toContain('?');
  });

  it('payload di injection nei params NON deve essere inlined nella query string', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([[]]);

    const payload = "1 OR 1=1";
    await request(app).get(`/api/foto/intervento/${encodeURIComponent(payload)}`);

    const selectCall = mockQuery.mock.calls.find(c => /SELECT.*FROM foto/i.test(c[0]));
    expect(selectCall[0]).not.toContain('OR 1=1');
    expect(selectCall[1]).toContain(payload);
  });

  it('payload DROP TABLE viene trattato come stringa nel parameters array', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([[]]);

    const payload = "1; DROP TABLE foto;--";
    await request(app).get(`/api/foto/intervento/${encodeURIComponent(payload)}`);

    const selectCall = mockQuery.mock.calls.find(c => /SELECT.*FROM foto/i.test(c[0]));
    expect(selectCall[0]).not.toMatch(/DROP TABLE/i);
    expect(selectCall[1]).toEqual([payload]);
  });

  it('la query GET /:id/immagine è anch\'essa parametrizzata', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([
      [{ immagine: Buffer.from('x'), mime_type: 'image/jpeg' }],
    ]);

    await request(app).get('/api/foto/42/immagine');

    const selectCall = mockQuery.mock.calls.find(c => /SELECT immagine/i.test(c[0]));
    expect(selectCall).toBeDefined();
    expect(selectCall[0]).toContain('?');
    expect(selectCall[1]).toEqual(['42']);
  });
});
