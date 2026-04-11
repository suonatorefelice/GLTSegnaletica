/**
 * TC-98 — Edge Case: Boundary Date Values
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

describe('TC-98 — Date boundary values', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('data_inizio > data_prevista_fine → 400 o accettato (documenta)', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Test', cliente: 'Test', luogo: 'Via Roma',
        data_inizio: '2026-12-01',
        data_prevista_fine: '2026-01-01', // < data_inizio
      });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('data molto nel passato (1970-01-01) → non causa crash', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Test Storico', cliente: 'Test', luogo: 'Via Roma',
        data_inizio: '1970-01-01',
        data_prevista_fine: '1970-12-31',
      });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('data molto nel futuro (9999-12-31) → non causa crash', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Test Futuro', cliente: 'Test', luogo: 'Via Roma',
        data_inizio: '2026-01-01',
        data_prevista_fine: '9999-12-31',
      });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
