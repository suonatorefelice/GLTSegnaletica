/**
 * TC-164 — Security: Token reuse dopo logout client-side
 * Con JWT stateless, il token rimane valido server-side dopo logout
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

describe('TC-164 — Token reuse dopo logout', () => {
  it('token ancora valido dopo "logout" client-side → documenta vulnerabilità', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);
    // Simula: client fa logout (cancella localStorage) ma usa ancora il token
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${token}`);
    if (res.status === 200) {
      console.warn('TC-164: token ancora valido dopo logout client — aggiungere blacklist server-side');
    }
    expect([200, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('token con exp breve (1 minuto) → scade automaticamente', async () => {
    const shortToken = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1m' });
    const decoded = jwt.decode(shortToken);
    const remainingSeconds = decoded.exp - Math.floor(Date.now() / 1000);
    expect(remainingSeconds).toBeLessThanOrEqual(60);
    expect(remainingSeconds).toBeGreaterThan(0);
  });

  it('token già scaduto → 401 (blacklist non necessaria per token scaduti)', async () => {
    const expiredToken = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '-1s' });
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${expiredToken}`);
    expect(res.status).toBe(401);
  });
});
