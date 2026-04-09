/**
 * TC-35 — Parameter :id not validated as positive integer (path traversal / anomalous values)
 * File: cantiereRoutes.js, interventoRoutes.js, badgeRespRoutes.js
 * Severity: HIGH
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

describe('TC-35 — Parameter :id validation', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('deve validare :id come intero positivo in GET /api/cantieri/:id', async () => {
    const res = await request(app)
      .get('/api/cantieri/abc')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it('deve rifiutare valori negativi per :id', async () => {
    const res = await request(app)
      .get('/api/cantieri/-1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it('deve rifiutare /api/interventi/:id con parametro non numerico', async () => {
    const res = await request(app)
      .get('/api/interventi/../../etc/passwd')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it('deve rifiutare /api/badge/:id con string al posto di numero', async () => {
    const res = await request(app)
      .get('/api/badge/test')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it('deve accettare solo ID positivi interi', async () => {
    mockQuery.mockResolvedValue([[{ id_cantiere: 1 }]]);

    const res = await request(app)
      .get('/api/cantieri/1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(400);
  });

  it('deve validare :id in PUT requests', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .put('/api/cantieri/invalid_id')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Test' });

    expect(res.status).toBe(400);
  });

  it('deve prevenire path traversal tramite :id', async () => {
    const res = await request(app)
      .get('/api/cantieri/1%20OR%201=1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it('deve validare :id in DELETE requests', async () => {
    const res = await request(app)
      .delete('/api/cantieri/xyz')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
  });
});
