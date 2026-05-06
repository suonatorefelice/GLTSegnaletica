/**
 * TC-60 — DELETE /api/foto/:id senza autenticazione
 * File: routes/fotoRoutes.js
 * Severity: HIGH
 *
 * Chiunque conosca l'id può cancellare una foto. Documenta la falla.
 * Include inoltre una verifica che fotoRoutes NON sia montato nell'app
 * principale (bug strutturale da sistemare in app.js).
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
const mainApp = require('../../app');

const buildApp = () => {
  const app = express();
  app.use('/api/foto', fotoRoutes);
  return app;
};

beforeEach(() => jest.clearAllMocks());

describe('TC-60 — DELETE foto richiede autenticazione', () => {
  it('DELETE senza token deve restituire 401', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app).delete('/api/foto/1');

    expect(res.status).toBe(401);
  });

  it('DELETE senza token NON deve eseguire la query DELETE', async () => {
    const app = buildApp();
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    await request(app).delete('/api/foto/1');

    const deleteCalls = mockQuery.mock.calls.filter(c => /DELETE FROM foto/i.test(c[0]));
    expect(deleteCalls.length).toBe(0);
  });

  it('operaio NON deve poter cancellare foto', async () => {
    const app = buildApp();
    const token = jwt.sign(
      { id: 50, ruolo: 'operaio' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .delete('/api/foto/1')
      .set('Authorization', `Bearer ${token}`);

    expect([401, 403]).toContain(res.status);
  });

  it('fotoRoutes deve essere montato in app.js (bug strutturale)', async () => {
    // Se il router non è montato, l'app principale risponde 404 per QUALUNQUE
    // richiesta a /api/foto/*. Questo test documenta il bug.
    const res = await request(mainApp).get('/api/foto/intervento/1');
    expect(res.status).not.toBe(404);
  });
});
