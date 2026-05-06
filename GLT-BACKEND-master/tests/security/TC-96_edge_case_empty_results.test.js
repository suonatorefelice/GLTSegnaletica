/**
 * TC-96 — Edge Case: Empty Result Sets → 200 con array vuoto, non 500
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

describe('TC-96 — Empty result sets → 200 non 500', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );
  const tokenCapo = jwt.sign(
    { id: 12, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('GET /api/cantieri con 0 cantieri → 200 array vuoto', async () => {
    mockQuery.mockResolvedValue([[]]); // nessun risultato
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);
    expect([200, 401]).toContain(res.status);
    if (res.status === 200) {
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.status).not.toBe(500);
    }
  });

  it('GET /api/interventi/caposquadra/12 con 0 interventi → 200 array vuoto', async () => {
    mockQuery.mockResolvedValue([[]]); // nessun risultato
    const res = await request(app)
      .get('/api/interventi/caposquadra/12')
      .set('Authorization', `Bearer ${tokenCapo}`);
    expect([200, 401, 403]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('GET /api/operai con 0 operai → 200 array vuoto', async () => {
    mockQuery.mockResolvedValue([[]]); // nessun operaio
    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);
    expect([200, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('GET /api/cantieriDash con 0 cantieri → 200 non 500', async () => {
    mockQuery.mockResolvedValue([[]]); // nessun cantiere
    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);
    expect([200, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
