/**
 * TC-151 — File Upload: Size Limit (DoS prevention)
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

describe('TC-151 — File upload size limit', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('file da 1KB → accettato o rifiutato (non crash)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100 }], [{ insertId: 1 }]]);
    const smallFile = Buffer.alloc(1024, 'a');
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', smallFile, 'small.jpg');
    expect(res.status).not.toBe(500);
  });

  it('file da 11MB → 413 o rifiutato (oltre il limite di multer)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100 }], [{ insertId: 1 }]]);
    const largeFile = Buffer.alloc(11 * 1024 * 1024, 'x'); // 11MB
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', largeFile, 'large.jpg');
    expect(res.status).not.toBe(500);
    expect([400, 401, 403, 404, 413, 422]).toContain(res.status);
    if (res.status === 200 || res.status === 201) {
      console.warn('TC-151: file da 11MB accettato — configurare maxSize in multer');
    }
  }, 30000);

  it('nessun file allegato → 400 non 500', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100 }]]);
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
    expect([400, 401, 403, 404, 422]).toContain(res.status);
  });
});
