/**
 * TC-155 — GET /api/foto/:id senza autenticazione → 401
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

describe('TC-155 — GET foto senza autenticazione', () => {
  it('GET /api/foto/1 senza token → 401 o 404 (route non montata)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, filename: 'test.jpg' }]]);
    const res = await request(app).get('/api/foto/1');
    expect([401, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
    if (res.status === 200) {
      console.warn('TC-155: foto accessibile senza autenticazione (V-19)');
    }
  });

  it('GET /api/foto/1/immagine senza token → 401 o 404', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, data: Buffer.from('img'), filename: 'test.jpg' }]]);
    const res = await request(app).get('/api/foto/1/immagine');
    expect([401, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('GET /api/foto/1 con token valido → risponde senza 500', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[{ ID: 1, filename: 'test.jpg' }]]);
    const res = await request(app).get('/api/foto/1').set('Authorization', `Bearer ${token}`);
    expect([200, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
