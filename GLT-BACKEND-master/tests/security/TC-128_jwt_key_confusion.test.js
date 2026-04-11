/**
 * TC-128 — JWT Key Confusion (RS256/HS256)
 * Attacco: backend usa RS256 ma accetta HS256 firmato con la chiave pubblica
 * Per app che usa HS256: token firmato con secret sbagliato → 401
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

describe('TC-128 — JWT key confusion / wrong secret', () => {
  it('token firmato con secret errato → 401', async () => {
    const fakeToken = jwt.sign({ id: 1, ruolo: 'responsabile' }, 'completamente_sbagliato_secret', { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${fakeToken}`);
    expect(res.status).toBe(401);
  });

  it('token firmato con secret vuoto → 401', async () => {
    const fakeToken = jwt.sign({ id: 1, ruolo: 'responsabile' }, '', { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${fakeToken}`);
    expect(res.status).toBe(401);
  });

  it('token con header Authorization malformato (no Bearer) → 401', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only');
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', token); // manca "Bearer "
    expect(res.status).toBe(401);
  });

  it('token con payload modificato ma firma originale → 401', async () => {
    const validToken = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only');
    const parts = validToken.split('.');
    const tamperedPayload = Buffer.from(JSON.stringify({ id: 99, ruolo: 'responsabile' })).toString('base64url');
    const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${tamperedToken}`);
    expect(res.status).toBe(401);
  });
});
