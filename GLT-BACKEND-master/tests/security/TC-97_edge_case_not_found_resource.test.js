/**
 * TC-97 — Edge Case: Non-Existent Resource → 404, non 500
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

describe('TC-97 — Risorsa inesistente → 404 non 500', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('GET /api/cantieri/99999 (non esiste) → 404 o 401', async () => {
    mockQuery.mockResolvedValue([[]]); // nessun cantiere con id 99999
    const res = await request(app)
      .get('/api/cantieri/99999')
      .set('Authorization', `Bearer ${token}`);
    expect([404, 401, 403]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('PUT /api/cantieri/99999 (non esiste) → 404 o 400', async () => {
    mockQuery.mockResolvedValue([[]]); // select ritorna vuoto
    const res = await request(app)
      .put('/api/cantieri/99999')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Test' });
    expect([404, 400, 401, 403]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('DELETE /api/interventi/88888 (non esiste) → 404 o 400', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 0 }]); // nessun record eliminato
    const res = await request(app)
      .delete('/api/interventi/88888')
      .set('Authorization', `Bearer ${token}`);
    expect([404, 400, 401, 403]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('server non va in 500 su query vuota', async () => {
    mockQuery.mockResolvedValue([[]]); // sempre vuoto
    const res = await request(app)
      .get('/api/cantieri/1')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
  });
});
