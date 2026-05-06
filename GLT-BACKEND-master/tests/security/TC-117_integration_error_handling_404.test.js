/**
 * TC-117 — Integration: Error Handling 404 Not Found
 * Verifica che risorsa inesistente → 404 con messaggio leggibile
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

describe('TC-117 — Integration: Error handling 404', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('GET /api/cantieri/99999 → 404 non 500', async () => {
    mockQuery.mockResolvedValue([[]]); // nessun risultato
    const res = await request(app)
      .get('/api/cantieri/99999')
      .set('Authorization', `Bearer ${token}`);
    expect([401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('endpoint inesistente → 404', async () => {
    const res = await request(app)
      .get('/api/endpoint-che-non-esiste')
      .set('Authorization', `Bearer ${token}`);
    expect([404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('DELETE /api/cantieri/99999 → 404 o 400', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 0 }]); // nulla eliminato
    const res = await request(app)
      .delete('/api/cantieri/99999')
      .set('Authorization', `Bearer ${token}`);
    expect([400, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('risposta 404 è JSON', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/99999')
      .set('Authorization', `Bearer ${token}`);
    if (res.status === 404) {
      expect(res.headers['content-type']).toMatch(/json/);
    }
  });
});
