/**
 * TC-64 — Validazione parametro :id su /api/badge/:id
 * File: routes/badgeRespRoutes.js
 * Severity: MEDIUM
 *
 * Il parametro :id deve essere un intero positivo. Valori non numerici,
 * negativi o contenenti caratteri speciali devono essere respinti con 400.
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

describe('TC-64 — Validazione parametro id su /api/badge/:id', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const invalidIds = [
    { label: 'stringa alfabetica', value: 'abc' },
    { label: 'id negativo', value: '-1' },
    { label: 'float', value: '1.5' },
    { label: 'id con punto e virgola', value: '1;DROP' },
    { label: 'id zero', value: '0' },
  ];

  invalidIds.forEach(({ label, value }) => {
    it(`${label} ("${value}") deve restituire 400`, async () => {
      mockQuery.mockResolvedValue([[]]);

      const res = await request(app)
        .get(`/api/badge/${encodeURIComponent(value)}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
    });
  });

  it('id intero positivo è accettato', async () => {
    mockQuery.mockResolvedValue([[{ Nome: 'M', Cognome: 'R', nome_utente: 'mr' }]]);

    const res = await request(app)
      .get('/api/badge/1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(400);
  });
});
