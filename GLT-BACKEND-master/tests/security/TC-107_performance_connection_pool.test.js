/**
 * TC-107 — Performance: Connection Pool — richieste concorrenti
 * Verifica che 20 richieste concorrenti completano senza crash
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

describe('TC-107 — Connection pool: richieste concorrenti', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('20 richieste concorrenti → nessuna risposta 500', async () => {
    mockQuery.mockResolvedValue([[
      { ID: 1, nome: 'Test', Responsabile: 1 },
    ]]);

    const requests = Array.from({ length: 20 }, () =>
      request(app)
        .get('/api/cantieri/')
        .set('Authorization', `Bearer ${token}`)
    );

    const results = await Promise.all(requests);

    results.forEach((res, i) => {
      expect(res.status).not.toBe(500);
      expect([200, 401, 403]).toContain(res.status);
    });

    console.log(`TC-107: ${results.length} richieste concorrenti completate senza 500`);
  }, 30000);

  it('20 POST concorrenti → nessun crash', async () => {
    mockQuery.mockResolvedValue([{ insertId: 999 }]);

    const posts = Array.from({ length: 20 }, (_, i) =>
      request(app)
        .post('/api/cantieri/')
        .set('Authorization', `Bearer ${token}`)
        .send({
          nome: `Cantiere ${i}`,
          data_inizio: '2026-05-01',
          data_prevista_fine: '2026-06-30',
          cliente: 'Test',
          luogo: 'Via Roma',
        })
    );

    const results = await Promise.all(posts);

    results.forEach(res => {
      expect(res.status).not.toBe(500);
    });
  }, 30000);
});
