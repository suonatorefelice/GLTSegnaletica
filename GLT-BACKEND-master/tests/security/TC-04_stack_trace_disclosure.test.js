/**
 * TC-04 — Stack Trace Disclosure (via SQL Error)
 * File: cantiereRoutes.js:13-16
 * Severity: HIGH
 */

const request = require('supertest');
const jwt     = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-04 — Stack Trace Disclosure', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('un errore DB non deve esporre stack trace nella risposta HTTP', async () => {
    mockQuery.mockRejectedValue(new Error("XPATH syntax error: '~10.4.32-MariaDB'"));

    const res = await request(app)
      .get('/api/cantieri/search')
      .set('Authorization', `Bearer ${token}`)
      .query({ q: "' AND EXTRACTVALUE(1,CONCAT(0x7e,VERSION())) -- " });

    expect(res.status).toBe(500);
    expect(res.body).not.toHaveProperty('stack');
    expect(res.body).not.toHaveProperty('error');
    expect(res.body).toHaveProperty('message');
  });

  it('il messaggio di errore non deve contenere versioni software o path di file', async () => {
    mockQuery.mockRejectedValue(new Error('ER_BAD_FIELD_ERROR al file /routes/cantiereRoutes.js:10'));

    const res = await request(app)
      .get('/api/cantieri/search')
      .set('Authorization', `Bearer ${token}`)
      .query({ q: 'test' });

    if (res.status === 500) {
      const msg = res.body.message || '';
      expect(msg).not.toMatch(/\.js:\d+/);       // no path:riga
      expect(msg).not.toContain('MariaDB');
      expect(msg).not.toContain('ER_BAD_FIELD');
    }
  });
});
