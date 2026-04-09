/**
 * TC-34 — GET /api/cantieriDash/ accessible publicly without token
 * File: cantiereDashRoutes.js
 * Severity: CRITICAL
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

describe('TC-34 — GET /api/cantieriDash/ public access', () => {
  it('deve richiedere autenticazione per /api/cantieriDash/', async () => {
    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .get('/api/cantieriDash/');

    expect(res.status).toBe(401);
  });

  it('non deve rispondere 200 senza token', async () => {
    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .get('/api/cantieriDash/');

    expect(res.status).not.toBe(200);
  });

  it('con token valido deve essere accessibile', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([[]]);

    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(401);
  });

  it('token scaduto deve restituire 401', async () => {
    const expiredToken = jwt.sign(
      { id: 1, ruolo: 'responsabile', exp: Math.floor(Date.now() / 1000) - 3600 },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
  });

  it('deve implementare verifyToken middleware', async () => {
    const fs = require('fs');
    const path = require('path');
    
    const routePath = path.join(__dirname, '../../routes/cantiereDashRoutes.js');
    const content = fs.readFileSync(routePath, 'utf-8');

    expect(content).toContain('verifyToken');
  });

  it('non deve esporre dati sensibili del dashboard pubblicamente', async () => {
    mockQuery.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/cantieriDash/');

    // Senza token, non deve contenere dati
    if (res.status === 200) {
      expect(res.body).toEqual([]);
    } else {
      expect(res.status).toBe(401);
    }
  });
});
