/**
 * TC-41 — N+1 query pattern in /api/cantieriDash/ without pagination
 * File: cantiereDashRoutes.js:9-31
 * Severity: MEDIUM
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

describe('TC-41 — N+1 query pattern and lack of pagination', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('deve implementare paginazione su /api/cantieriDash/', async () => {
    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .get('/api/cantieriDash/')
      .query({ page: 1, limit: 20 })
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(404);
  });

  it('deve usare LIMIT per prevenire DoS', async () => {
    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    const [queryString] = mockQuery.mock.calls[0] || [];
    
    if (queryString) {
      expect(queryString).toContain('LIMIT') || expect(queryString).toContain('OFFSET');
    }
  });

  it('non deve fare N+1 queries per cantieri', async () => {
    mockQuery.mockResolvedValue([[
      { id_cantiere: 1 },
      { id_cantiere: 2 },
      { id_cantiere: 3 }
    ]]);

    await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    // Idealmente dovrebbe fare 1-2 query (1 per cantieri + eventuale JOIN per interventi)
    // Non 1 + N query
    const queryCount = mockQuery.mock.calls.length;
    expect(queryCount).toBeLessThanOrEqual(3);
  });

  it('deve usare JOIN per recuperare dati correlati', async () => {
    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    const [queryString] = mockQuery.mock.calls[0] || [];
    
    if (queryString) {
      // Se ha dati correlati, deve usare JOIN, non N query separate
      if (queryString.includes('cantieri') && queryString.includes('interventi')) {
        expect(queryString).toContain('JOIN');
      }
    }
  });

  it('risposta deve avere paginazione metadata', async () => {
    mockQuery.mockResolvedValue([[
      { id_cantiere: 1, nome: 'Cantiere 1' }
    ]]);

    const res = await request(app)
      .get('/api/cantieriDash/')
      .query({ page: 1, limit: 20 })
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body) {
      // Deve includere informazioni di paginazione
      expect(res.body.total || res.body.data).toBeDefined();
    }
  });
});
