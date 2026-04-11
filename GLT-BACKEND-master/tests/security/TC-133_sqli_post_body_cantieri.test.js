/**
 * TC-133 — SQLi nel body POST /api/cantieri/
 * I campi del body (nome, cliente, luogo) devono usare prepared statements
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

describe('TC-133 — SQLi nel body POST /api/cantieri/', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('nome con SQLi → query usa prepared statements', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const payload = "Cantiere'); DROP TABLE cantiere;--";
    await request(app).post('/api/cantieri/').set('Authorization', `Bearer ${token}`)
      .send({ nome: payload, data_inizio: '2026-05-01', data_prevista_fine: '2026-06-30', cliente: 'Test', luogo: 'Roma' });
    if (mockQuery.mock.calls.length > 0) {
      const [queryStr, params] = mockQuery.mock.calls[0];
      expect(queryStr).toContain('?');
      expect(queryStr).not.toContain('DROP TABLE');
      if (params) expect(params).toEqual(expect.arrayContaining([payload]));
    }
  });

  it('cliente con SQLi → sanitizzato', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const payload = "'; SELECT * FROM responsabile--";
    await request(app).post('/api/cantieri/').set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Test', data_inizio: '2026-05-01', data_prevista_fine: '2026-06-30', cliente: payload, luogo: 'Roma' });
    if (mockQuery.mock.calls.length > 0) {
      const [queryStr] = mockQuery.mock.calls[0];
      expect(queryStr).not.toContain('SELECT * FROM responsabile');
      expect(queryStr).toContain('?');
    }
  });

  it('server non crasha con payload malformato', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app).post('/api/cantieri/').set('Authorization', `Bearer ${token}`)
      .send({ nome: '\x00\x01\x02', data_inizio: '2026-05-01', data_prevista_fine: '2026-06-30', cliente: 'Test', luogo: 'Roma' });
    expect(res.status).not.toBe(500);
  });
});
