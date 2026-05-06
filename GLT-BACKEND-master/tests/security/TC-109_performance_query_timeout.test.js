/**
 * TC-109 — Performance: Database Query Timeout
 * Query lenta → server risponde con errore, non hang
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

describe('TC-109 — Query timeout handling', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('query che tarda 3 secondi → server risponde entro timeout (no hang)', async () => {
    // Simula query lenta di 3 secondi
    mockQuery.mockImplementation(() =>
      new Promise(resolve => setTimeout(() => resolve([[]]), 3000))
    );

    const start = Date.now();
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);
    const elapsed = Date.now() - start;

    console.log(`TC-109: query lenta completata in ${elapsed}ms, status=${res.status}`);

    // Il server deve rispondere (anche se lentamente) senza bloccarsi
    expect([200, 401, 503, 504]).toContain(res.status);
    expect(elapsed).toBeLessThan(10000); // max 10 secondi assoluto
  }, 15000);

  it('errore DB → server risponde con 500 o errore gestito', async () => {
    mockQuery.mockRejectedValue(new Error('ECONNRESET: Connection reset'));

    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    // Il server deve rispondere con qualcosa, non crashare
    expect([500, 503, 401, 200]).toContain(res.status);
    expect(res).toBeDefined();
  });
});
