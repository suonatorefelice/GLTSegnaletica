/**
 * TC-03 — SQL Injection: UNION-based Data Extraction
 * File: cantiereRoutes.js:9-11
 * Severity: CRITICAL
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

describe('TC-03 — SQL Injection: UNION-based Data Extraction', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  const payload = "%' UNION SELECT ID,nome_utente,password,NULL,NULL,NULL,NULL,NULL FROM responsabile -- ";

  it('la query di ricerca deve usare placeholder e non interpolazione del parametro q', async () => {
    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .get('/api/cantieri/search')
      .set('Authorization', `Bearer ${token}`)
      .query({ q: payload });

    const [queryString, queryParams] = mockQuery.mock.calls[0];

    expect(queryString).toContain('?');
    expect(queryString).not.toContain('UNION');
    expect(queryString).not.toContain(payload);
    expect(queryParams[0]).toContain(payload); // payload nei parametri separati
  });

  it('la risposta non deve contenere campi password o nome_utente da altre tabelle', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere Test', cliente: 'Srl' }]]);

    const res = await request(app)
      .get('/api/cantieri/search')
      .set('Authorization', `Bearer ${token}`)
      .query({ q: 'test' });

    expect(res.status).toBe(200);
    if (Array.isArray(res.body)) {
      res.body.forEach((row) => {
        expect(row).not.toHaveProperty('password');
        expect(row).not.toHaveProperty('nome_utente');
      });
    }
  });
});
