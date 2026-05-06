/**
 * TC-56 — Upload foto: limite dimensione file (16 MB)
 * File: routes/fotoRoutes.js
 * Severity: MEDIUM
 *
 * Verifica che multer respinga file > 16MB con 413.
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

describe('TC-56 — Limite dimensione upload foto (16 MB)', () => {
  it('file > 16MB deve essere rifiutato con 413', async () => {
    const app = buildApp();
    const bigBuffer = Buffer.alloc(17 * 1024 * 1024, 0xff); // 17 MB

    const res = await request(app)
      .post('/api/foto/upload/1')
      .attach('foto', bigBuffer, { filename: 'huge.jpg', contentType: 'image/jpeg' });

    expect(res.status).toBe(413);
    expect(res.body.message).toMatch(/troppo grande|16MB/i);
  });

  it('file = 1KB è accettato dal size filter', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const smallBuffer = Buffer.alloc(1024, 0x00);

    const res = await request(app)
      .post('/api/foto/upload/1')
      .attach('foto', smallBuffer, { filename: 'small.jpg', contentType: 'image/jpeg' });

    expect(res.status).not.toBe(413);
  });

  it('nessuna INSERT nel DB quando il file supera il limite', async () => {
    const app = buildApp();
    const bigBuffer = Buffer.alloc(17 * 1024 * 1024, 0xff);

    await request(app)
      .post('/api/foto/upload/1')
      .attach('foto', bigBuffer, { filename: 'huge.jpg', contentType: 'image/jpeg' });

    const insertCalls = mockQuery.mock.calls.filter(c => /INSERT INTO foto/i.test(c[0]));
    expect(insertCalls.length).toBe(0);
  });
});
