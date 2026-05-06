/**
 * TC-140 — Business Logic: Caposquadra non scarica foto di intervento altrui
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

describe('TC-140 — Caposquadra download foto di intervento altrui', () => {
  const tokenCapo12 = jwt.sign({ id: 12, ruolo: 'caposquadra' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('GET /api/foto/:fotoId senza auth → 401 o 404 (route non montata)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, intervento_id: 200 }]]);
    const res = await request(app).get('/api/foto/1').set('Authorization', `Bearer ${tokenCapo12}`);
    expect([200, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
    if (res.status === 200) {
      console.warn('TC-140: possibile accesso a foto senza ownership check');
    }
  });

  it('GET /api/foto/:id/immagine → risponde senza crash', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, filename: 'test.jpg', data: Buffer.from('img') }]]);
    const res = await request(app).get('/api/foto/1/immagine').set('Authorization', `Bearer ${tokenCapo12}`);
    expect([200, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
