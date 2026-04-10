/**
 * TC-54 — POST /api/foto/upload/:interventoId senza autenticazione
 * File: routes/fotoRoutes.js
 * Severity: HIGH
 *
 * Verifica che l'endpoint di upload foto richieda autenticazione.
 * Nota: fotoRoutes.js NON è montato in app.js, quindi questo test monta
 * il router in un mini-express dedicato per verificare la logica del route.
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
  app.use(express.json());
  app.use('/api/foto', fotoRoutes);
  // Error handler che NON espone lo stack (comportamento atteso post-fix)
  app.use((err, req, res, next) => {
    res.status(500).json({ message: 'Errore interno' });
  });
  return app;
};

beforeEach(() => jest.clearAllMocks());

describe('TC-54 — POST /api/foto/upload/:interventoId autenticazione mancante', () => {
  it('upload senza token deve restituire 401', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([{ insertId: 1 }]);

    const res = await request(app)
      .post('/api/foto/upload/1')
      .attach('foto', Buffer.from('fake-jpeg'), { filename: 'x.jpg', contentType: 'image/jpeg' });

    // Oggi NON c'è middleware verifyToken → il test è "red": documenta la falla
    expect(res.status).toBe(401);
  });

  it('upload senza token NON deve inserire la foto nel DB', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([{ insertId: 42 }]);

    await request(app)
      .post('/api/foto/upload/1')
      .attach('foto', Buffer.from('fake-jpeg'), { filename: 'x.jpg', contentType: 'image/jpeg' });

    // Atteso: nessuna INSERT perché l'auth rigetta prima
    const insertCalls = mockQuery.mock.calls.filter(c => /INSERT INTO foto/i.test(c[0]));
    expect(insertCalls.length).toBe(0);
  });

  it('con token valido deve essere accessibile (post-fix)', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const token = jwt.sign(
      { id: 1, ruolo: 'caposquadra' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    const res = await request(app)
      .post('/api/foto/upload/1')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', Buffer.from('fake-jpeg'), { filename: 'x.jpg', contentType: 'image/jpeg' });

    expect(res.status).not.toBe(401);
  });
});
