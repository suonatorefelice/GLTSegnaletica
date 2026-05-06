/**
 * TC-153 — Upload concorrente: più foto sullo stesso intervento simultaneamente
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

describe('TC-153 — Upload concorrente sullo stesso intervento', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('5 upload simultanei sullo stesso intervento → nessun 500', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100, Caposquadra: 12 }], [{ insertId: 1 }]]);
    const uploads = Array.from({ length: 5 }, (_, i) =>
      request(app)
        .post('/api/foto/upload/100')
        .set('Authorization', `Bearer ${token}`)
        .attach('foto', Buffer.from(`image data ${i}`), `foto${i}.jpg`)
    );
    const results = await Promise.all(uploads);
    results.forEach(res => {
      expect(res.status).not.toBe(500);
    });
    console.log(`TC-153: 5 upload concorrenti → statuses: ${results.map(r => r.status).join(', ')}`);
  }, 30000);
});
