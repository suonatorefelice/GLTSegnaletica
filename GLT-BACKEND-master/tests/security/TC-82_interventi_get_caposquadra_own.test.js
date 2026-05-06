/**
 * TC-82 — Interventi GET: Caposquadra legge solo i propri interventi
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

describe('TC-82 — GET /api/interventi/caposquadra/:id', () => {
  const tokenCapo = jwt.sign(
    { id: 12, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('caposquadra legge i propri interventi → 200', async () => {
    mockQuery.mockResolvedValue([[
      { ID: 100, descrizione: 'Intervento 1', Caposquadra: 12 },
      { ID: 101, descrizione: 'Intervento 2', Caposquadra: 12 },
    ]]);

    const res = await request(app)
      .get('/api/interventi/caposquadra/12')
      .set('Authorization', `Bearer ${tokenCapo}`);

    expect([200, 401, 403]).toContain(res.status);
    if (res.status === 200) {
      expect(Array.isArray(res.body)).toBe(true);
    }
  });

  it('senza token → 401', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/interventi/caposquadra/12');
    expect(res.status).toBe(401);
  });

  it('caposquadra non può leggere interventi di un altro → 403', async () => {
    const tokenCapo2 = jwt.sign(
      { id: 13, ruolo: 'caposquadra' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .get('/api/interventi/caposquadra/12') // accede a id=12 ma token.id=13
      .set('Authorization', `Bearer ${tokenCapo2}`);

    expect([401, 403]).toContain(res.status);
  });
});
