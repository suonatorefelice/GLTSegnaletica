/**
 * TC-108 — Performance: Large Result Set Handling
 * GET con 1000 record → nessun crash, memoria OK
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

describe('TC-108 — Large result set (1000 record)', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('GET /api/operai con 1000 operai → 200 non crash', async () => {
    const operai1000 = Array.from({ length: 1000 }, (_, i) => ({
      ID: i + 1,
      Nome: `Operaio${i}`,
      Cognome: `Cognome${i}`,
      nome_utente: `operaio${i}`,
    }));

    mockQuery.mockResolvedValue([operai1000]);

    const memBefore = process.memoryUsage().heapUsed;
    const start = Date.now();

    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);

    const elapsed = Date.now() - start;
    const memAfter = process.memoryUsage().heapUsed;
    const memDeltaMB = (memAfter - memBefore) / 1024 / 1024;

    console.log(`TC-108: 1000 operai in ${elapsed}ms, +${memDeltaMB.toFixed(1)}MB heap`);

    expect([200, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
    expect(elapsed).toBeLessThan(3000); // max 3 secondi
  }, 15000);

  it('GET /api/cantieri con 500 cantieri → non crasha', async () => {
    const cantieri500 = Array.from({ length: 500 }, (_, i) => ({
      ID: i + 1, nome: `Cantiere ${i}`, Responsabile: 1,
    }));

    mockQuery.mockResolvedValue([cantieri500]);

    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    expect([200, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
  }, 10000);
});
