/**
 * TC-67 — /api/cantieriDash: filtro di ownership mancante
 * File: routes/cantiereDashRoutes.js
 * Severity: HIGH
 *
 * La query attuale è `SELECT c.ID, c.nome, COUNT(i.ID) FROM cantiere c LEFT JOIN
 * intervento i ... GROUP BY c.ID` — NON filtra per Responsabile = req.user.id.
 * Questo test documenta la falla: un responsabile vede cantieri altrui.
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

describe('TC-67 — Ownership filter su /api/cantieriDash', () => {
  const tokenRespA = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('la query aggregata deve filtrare per Responsabile (WHERE c.Responsabile = ?)', async () => {
    mockQuery.mockResolvedValueOnce([[]]);

    await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${tokenRespA}`);

    const aggregateCall = mockQuery.mock.calls.find(c => /FROM cantiere/i.test(c[0]));
    expect(aggregateCall).toBeDefined();
    // Post-fix: deve contenere WHERE su Responsabile e il param [1]
    expect(aggregateCall[0]).toMatch(/WHERE[\s\S]*Responsabile/i);
    expect(aggregateCall[1]).toEqual([1]);
  });

  it('response non deve contenere cantieri di altri responsabili', async () => {
    // Il mock simula cosa succederebbe se il DB ritornasse cantieri di A e B
    mockQuery
      .mockResolvedValueOnce([[
        { ID: 1, titolo: 'Cantiere A', totale_interventi: 0, Responsabile: 1 },
        { ID: 2, titolo: 'Cantiere B', totale_interventi: 0, Responsabile: 99 },
      ]])
      .mockResolvedValue([[]]); // interventi vuoti per entrambi

    const res = await request(app)
      .get('/api/cantieriDash/')
      .set('Authorization', `Bearer ${tokenRespA}`);

    if (res.status === 200 && Array.isArray(res.body)) {
      // Post-fix: il backend (non il mock DB) filtra / oppure il DB riceve WHERE
      const ids = res.body.map(c => c.ID);
      expect(ids).not.toContain(2);
    }
  });
});
