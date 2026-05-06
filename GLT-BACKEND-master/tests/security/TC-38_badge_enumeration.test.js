/**
 * TC-38 — GET /api/badge/ enumerates all responsabili with nome_utente without auth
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

describe('TC-38 — GET /api/badge/ user enumeration', () => {
  it('deve richiedere autenticazione per evitare enumerazione di responsabili', async () => {
    const res = await request(app)
      .get('/api/badge/');

    expect(res.status).toBe(401);
  });

  it('non deve esporre lista di nome_utente pubblicamente', async () => {
    mockQuery.mockResolvedValue([[
      { id_responsabile: 1, nome_utente: 'admin' },
      { id_responsabile: 2, nome_utente: 'user2' },
      { id_responsabile: 3, nome_utente: 'user3' }
    ]]);

    const res = await request(app)
      .get('/api/badge/');

    if (res.status === 200) {
      // Non dovrebbe contenere informazioni di enumerazione senza auth
      expect(res.status).not.toBe(200);
    } else {
      expect(res.status).toBe(401);
    }
  });

  it('con token valido, GET /api/badge/ deve essere accessibile', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([[{
      id_responsabile: 1,
      nome_utente: 'admin'
    }]]);

    const res = await request(app)
      .get('/api/badge/')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(401);
  });

  it('non deve esporre password_hash anche se lista è accessibile', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([[{
      id_responsabile: 1,
      nome_utente: 'admin',
      password_hash: 'secret_hash'
    }]]);

    const res = await request(app)
      .get('/api/badge/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body && Array.isArray(res.body)) {
      res.body.forEach(item => {
        expect(item).not.toHaveProperty('password_hash');
        expect(item).not.toHaveProperty('password');
      });
    }
  });

  it('deve verificare verifyToken middleware su /api/badge/', async () => {
    const fs = require('fs');
    const path = require('path');
    
    const routePath = path.join(__dirname, '../../routes/badgeRespRoutes.js');
    const content = fs.readFileSync(routePath, 'utf-8');

    expect(content).toContain('verifyToken');
  });
});
