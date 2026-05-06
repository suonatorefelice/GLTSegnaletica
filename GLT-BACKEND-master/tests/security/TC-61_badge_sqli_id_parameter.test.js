/**
 * TC-61 — SQLi: parametro :id in /api/badge/:id
 * File: routes/badgeRespRoutes.js
 * Severity: CRITICAL (se non parametrizzato)
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-61 — SQLi su GET /api/badge/:id', () => {
  it('la query deve usare placeholder ?', async () => {
    mockQuery.mockResolvedValue([[{ Nome: 'Mario', Cognome: 'Rossi', nome_utente: 'mrossi' }]]);

    await request(app).get('/api/badge/1');

    const call = mockQuery.mock.calls.find(c => /SELECT.*responsabile/i.test(c[0]));
    expect(call).toBeDefined();
    expect(call[0]).toContain('?');
    expect(call[1]).toEqual(['1']);
  });

  it('payload "1 OR 1=1" non deve essere inlined nella query', async () => {
    mockQuery.mockResolvedValue([[]]);

    const payload = '1 OR 1=1';
    await request(app).get(`/api/badge/${encodeURIComponent(payload)}`);

    const call = mockQuery.mock.calls.find(c => /SELECT.*responsabile/i.test(c[0]));
    if (call) {
      expect(call[0]).not.toMatch(/OR 1=1/);
      expect(call[1]).toContain(payload);
    }
  });

  it('payload UNION SELECT non deve essere eseguito', async () => {
    mockQuery.mockResolvedValue([[]]);

    const payload = '1 UNION SELECT password FROM responsabile';
    await request(app).get(`/api/badge/${encodeURIComponent(payload)}`);

    const call = mockQuery.mock.calls.find(c => /SELECT.*responsabile/i.test(c[0]));
    if (call) {
      expect(call[0]).not.toMatch(/UNION SELECT password/i);
    }
  });
});
