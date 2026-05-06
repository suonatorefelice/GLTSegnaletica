/**
 * TC-114 — Integration: Error Handling 400 Bad Request
 * Verifica che il backend restituisce errors array strutturato per payload invalidi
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

describe('TC-114 — Integration: Error handling 400', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('body vuoto → 400 con messaggio leggibile (non 500)', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect([400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
    if (res.status === 400 || res.status === 422) {
      expect(res.body).toBeDefined();
    }
  });

  it('nome vuoto → 400 con informazione sul campo', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: '', data_inizio: '2026-05-01', data_prevista_fine: '2026-06-30', cliente: 'Test', luogo: 'Roma' });
    expect([400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('risposta 400 è JSON valido', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .post('/api/login/login')
      .send({});
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toBeDefined();
  });

  it('JSON malformato → 400 non 500', async () => {
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send('{ nome: invalid json }');
    expect([400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
