/**
 * TC-115 — Integration: Error Handling 401 Unauthorized
 * Verifica che richieste senza token/con token scaduto ricevono 401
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

describe('TC-115 — Integration: Error handling 401', () => {
  it('GET /api/cantieri senza token → 401', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/');
    expect(res.status).toBe(401);
    expect(res.body).toBeDefined();
  });

  it('token scaduto → 401', async () => {
    const expiredToken = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '-1h' } // già scaduto
    );
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(res.status).toBe(401);
  });

  it('token con firma invalida → 401', async () => {
    const fakeToken = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      'wrong_secret_key'
    );
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${fakeToken}`);
    expect(res.status).toBe(401);
  });

  it('header Authorization malformato → 401', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', 'NotBearer token123');
    expect(res.status).toBe(401);
  });

  it('risposta 401 è JSON con messaggio errore', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/');
    expect(res.status).toBe(401);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toHaveProperty('error');
  });
});
