/**
 * TC-65 — SQLi su /api/cantieriDash: query annidata sugli interventi
 * File: routes/cantiereDashRoutes.js
 * Severity: HIGH
 *
 * La seconda query nel Promise.all ("SELECT ID, descrizione, stato FROM intervento
 * WHERE Cantiere = ?") deve ricevere l'id come parametro, non interpolato.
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

describe('TC-65 — SQLi / parametrizzazione query cantieriDash', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('query aggregata iniziale NON usa SELECT *', async () => {
    mockQuery.mockResolvedValueOnce([[]]); // aggregato vuoto

    await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    const firstCall = mockQuery.mock.calls[0];
    expect(firstCall).toBeDefined();
    expect(firstCall[0]).not.toMatch(/SELECT\s+\*/i);
  });

  it('query annidata sugli interventi usa placeholder ?', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 42, titolo: 'Cantiere X', totale_interventi: 2 }]])
      .mockResolvedValueOnce([[
        { ID: 1, descrizione: 'A', stato: 'aperto' },
        { ID: 2, descrizione: 'B', stato: 'chiuso' },
      ]]);

    await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    const innerCall = mockQuery.mock.calls.find(c => /FROM intervento\s+WHERE Cantiere/i.test(c[0]));
    expect(innerCall).toBeDefined();
    expect(innerCall[0]).toContain('?');
    expect(innerCall[1]).toEqual([42]);
  });

  it('nessuna query contiene concatenazione o template literal dell\'id', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 7, titolo: 'X', totale_interventi: 0 }]])
      .mockResolvedValueOnce([[]]);

    await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${token}`);

    mockQuery.mock.calls.forEach(call => {
      // Nessuna presenza di un intero nudo incollato dentro alla query
      expect(call[0]).not.toMatch(/WHERE\s+Cantiere\s*=\s*\d+/);
    });
  });
});
