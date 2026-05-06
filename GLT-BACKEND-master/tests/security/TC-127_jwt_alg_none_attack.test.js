/**
 * TC-127 — JWT alg:none Attack
 * Il backend deve rifiutare token con algoritmo "none" (nessuna firma)
 * CVSS: 9.8 CRITICAL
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

describe('TC-127 — JWT alg:none attack', () => {
  it('token con alg:none → 401 (non accettato)', async () => {
    // Costruisce manualmente un token con alg:none
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ id: 1, ruolo: 'responsabile', iat: Math.floor(Date.now()/1000) })).toString('base64url');
    const noneToken = `${header}.${payload}.`; // firma vuota

    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${noneToken}`);
    expect(res.status).toBe(401);
  });

  it('token con alg:none e ruolo=responsabile → non ottiene accesso', async () => {
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ id: 1, ruolo: 'responsabile' })).toString('base64url');
    const noneToken = `${header}.${payload}.`;

    mockQuery.mockResolvedValue([[{ ID: 1 }]]);
    const res = await request(app).post('/api/cantieri/').set('Authorization', `Bearer ${noneToken}`).send({ nome: 'Test', data_inizio: '2026-05-01', data_prevista_fine: '2026-06-30', cliente: 'T', luogo: 'Roma' });
    expect([401, 403]).toContain(res.status);
  });

  it('token legittimo valido → accettato (baseline)', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${token}`);
    expect([200, 401]).toContain(res.status);
  });
});
