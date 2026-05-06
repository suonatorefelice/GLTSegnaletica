/**
 * TC-129 — JWT kid Parameter Injection
 * Attacco: manipolazione del campo kid nell'header JWT per path traversal o SQLi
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

describe('TC-129 — JWT kid injection', () => {
  it('token con kid SQLi nel payload → 401 (non deve crashare)', async () => {
    // Costruisce header con kid malevolo
    const maliciousHeader = Buffer.from(JSON.stringify({
      alg: 'HS256', typ: 'JWT',
      kid: "' OR 1=1 -- "
    })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ id: 1, ruolo: 'responsabile' })).toString('base64url');
    // Firma con secret corretto per testare solo il parsing del kid
    const secret = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';
    const crypto = require('crypto');
    const sig = crypto.createHmac('sha256', secret).update(`${maliciousHeader}.${payload}`).digest('base64url');
    const kidToken = `${maliciousHeader}.${payload}.${sig}`;

    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${kidToken}`);
    expect(res.status).not.toBe(500);
    expect([200, 401]).toContain(res.status);
  });

  it('token con kid path traversal → non serve file di sistema', async () => {
    const maliciousHeader = Buffer.from(JSON.stringify({
      alg: 'HS256', typ: 'JWT',
      kid: '../../../etc/passwd'
    })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ id: 1, ruolo: 'responsabile' })).toString('base64url');
    const kidToken = `${maliciousHeader}.${payload}.invalidsig`;

    mockQuery.mockResolvedValue([[]]);
    const res = await request(app).get('/api/cantieri/').set('Authorization', `Bearer ${kidToken}`);
    expect(res.status).not.toBe(500);
    expect(res.status).toBe(401);
  });
});
