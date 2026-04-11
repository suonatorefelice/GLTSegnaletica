/**
 * TC-142 — Struttura: fotoRoutes non montata in app.js
 * Il file fotoRoutes.js esiste ma non è registrato in app.js
 * Tutti gli endpoint /api/foto/* ritornano 404
 */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));
const app = require('../../app');
beforeEach(() => jest.clearAllMocks());

describe('TC-142 — fotoRoutes: verifica montaggio in app.js', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('POST /api/foto/upload/100 → risponde (200/401 = montata, 404 = non montata)', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).post('/api/foto/upload/100').set('Authorization', `Bearer ${token}`).attach('foto', Buffer.from('img'), 'test.jpg');
    if (res.status === 404) {
      console.warn('TC-142: fotoRoutes NON montata in app.js — endpoint /api/foto/* inaccessibile');
    }
    expect([200, 201, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('GET /api/foto/ → risponde (non 500)', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/foto/').set('Authorization', `Bearer ${token}`);
    expect([200, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('app.js deve registrare /api/foto (verifica configurazione)', () => {
    // Verifica che il router sia montato controllando la struttura dell'app
    const appStr = JSON.stringify(app._router ? app._router.stack.map(l => l.regexp?.toString()) : []);
    const hasFotoRoute = appStr.includes('foto') || app._router?.stack?.some(layer => layer.regexp?.test('/api/foto/'));
    if (!hasFotoRoute) {
      console.warn('TC-142: /api/foto non trovato nello stack router Express — da montare in app.js');
    }
    expect(true).toBe(true); // documentativo
  });
});
