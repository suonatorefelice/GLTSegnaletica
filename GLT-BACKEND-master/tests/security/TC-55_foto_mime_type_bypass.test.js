/**
 * TC-55 — Upload foto: validazione MIME type
 * File: routes/fotoRoutes.js
 * Severity: MEDIUM
 *
 * Verifica che il fileFilter di multer respinga MIME type non consentiti
 * (ALLOWED_MIME_TYPES = jpeg, png, webp, gif).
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
  app.use(express.json());
  app.use('/api/foto', fotoRoutes);
  return app;
};

beforeEach(() => jest.clearAllMocks());

describe('TC-55 — Validazione MIME type upload foto', () => {
  const forbiddenTypes = [
    { name: 'eseguibile PDF', filename: 'malware.pdf', contentType: 'application/pdf' },
    { name: 'HTML', filename: 'x.html', contentType: 'text/html' },
    { name: 'octet-stream', filename: 'x.bin', contentType: 'application/octet-stream' },
    { name: 'script JS', filename: 'x.js', contentType: 'application/javascript' },
  ];

  forbiddenTypes.forEach(({ name, filename, contentType }) => {
    it(`upload di ${name} deve essere rifiutato con 400`, async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/foto/upload/1')
        .attach('foto', Buffer.from('payload'), { filename, contentType });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Tipo file non supportato|non consentito/i);
    });
  });

  it('nessuna query INSERT eseguita se il MIME è rifiutato', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/foto/upload/1')
      .attach('foto', Buffer.from('payload'), { filename: 'x.pdf', contentType: 'application/pdf' });

    const insertCalls = mockQuery.mock.calls.filter(c => /INSERT INTO foto/i.test(c[0]));
    expect(insertCalls.length).toBe(0);
  });

  it('image/jpeg valido è accettato (passa il filter)', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([{ insertId: 1 }]);

    const res = await request(app)
      .post('/api/foto/upload/1')
      .attach('foto', Buffer.from('fake'), { filename: 'ok.jpg', contentType: 'image/jpeg' });

    // Può essere 201 (successo) o 401 (se è stato introdotto verifyToken)
    // Ma NON deve essere 400 per "tipo non supportato"
    expect(res.status).not.toBe(400);
  });
});
