/**
 * TC-118 — Integration: Concurrent API Calls (Promise.all)
 * Simula la dashboard che fa 3 fetch simultanee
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

describe('TC-118 — Integration: 3 chiamate API concorrenti', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('3 GET paralleli → tutti completano senza 500', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);

    const [resDash, resOperai, resCantieri] = await Promise.all([
      request(app).get('/api/cantieriDash/').set('Authorization', `Bearer ${token}`),
      request(app).get('/api/operai/').set('Authorization', `Bearer ${token}`),
      request(app).get('/api/cantieri/').set('Authorization', `Bearer ${token}`),
    ]);

    expect(resDash.status).not.toBe(500);
    expect(resOperai.status).not.toBe(500);
    expect(resCantieri.status).not.toBe(500);

    [resDash, resOperai, resCantieri].forEach(res => {
      expect([200, 401, 403]).toContain(res.status);
    });
  });

  it('10 GET paralleli sullo stesso endpoint → nessun crash', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app).get('/api/cantieri/').set('Authorization', `Bearer ${token}`)
      )
    );

    results.forEach(res => {
      expect(res.status).not.toBe(500);
    });
  }, 30000);

  it('risposta ha Content-Type json su tutti gli endpoint principali', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);

    const endpoints = ['/api/cantieri/', '/api/operai/', '/api/cantieriDash/'];
    const results = await Promise.all(
      endpoints.map(ep => request(app).get(ep).set('Authorization', `Bearer ${token}`))
    );

    results.forEach(res => {
      expect(res.headers['content-type']).toMatch(/json/);
    });
  });
});
