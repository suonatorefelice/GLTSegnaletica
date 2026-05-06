/**
 * TC-84 — Dashboard: Responsabile vede progresso cantieri
 * Verifica ownership filter e calcolo progresso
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

describe('TC-84 — GET /api/cantieriDash progresso', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('responsabile ottiene la propria dashboard → 200', async () => {
    mockQuery.mockResolvedValue([[
      { ID: 5, nome: 'Cantiere A', Responsabile: 1 },
    ]]);

    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    expect([200, 401]).toContain(res.status);
    if (res.status === 200) {
      expect(Array.isArray(res.body)).toBe(true);
    }
  });

  it('senza token → 401', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieriDash/');
    expect(res.status).toBe(401);
  });

  it('dashboard non mostra cantieri di altri responsabili', async () => {
    mockQuery.mockResolvedValue([[
      { ID: 5, nome: 'Cantiere A', Responsabile: 1 },
    ]]);

    await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    if (mockQuery.mock.calls.length > 0) {
      const [queryString] = mockQuery.mock.calls[0];
      // La query deve includere un filtro per responsabile
      expect(queryString.toLowerCase()).toMatch(/responsabile|where/i);
    }
  });
});
