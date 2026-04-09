/**
 * TC-22 — GET /api/badge/ without verifyToken
 * File: badgeRespRoutes.js
 * Severity: HIGH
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

describe('TC-22 — GET /api/badge/ without authentication', () => {
  it('deve richiedere autenticazione per accedere a /api/badge/', async () => {
    const res = await request(app)
      .get('/api/badge/');

    expect(res.status).toBe(401);
  });

  it('non deve rispondere 200 senza token JWT', async () => {
    const res = await request(app)
      .get('/api/badge/');

    expect(res.status).not.toBe(200);
  });

  it('con token valido deve essere accessibile', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .get('/api/badge/')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(401);
  });

  it('deve verificare il middleware verifyToken', async () => {
    mockQuery.mockResolvedValue([[]]);

    const resNoAuth = await request(app)
      .get('/api/badge/');

    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    const resWithAuth = await request(app)
      .get('/api/badge/')
      .set('Authorization', `Bearer ${token}`);

    expect(resNoAuth.status).toBe(401);
    expect(resWithAuth.status).not.toBe(401);
  });
});
