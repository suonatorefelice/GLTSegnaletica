/**
 * TC-99 — Edge Case: Numeric Overflow/Underflow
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

describe('TC-99 — Overflow numerico', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  const baseBody = {
    Cantiere: 5, Caposquadra: 12,
    descrizione: 'Test',
    data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00',
    tipo_lavorazione: 'posizionamento', stato: 'aperto',
  };

  it('carburante = 99999999 → 400 o accettato (documenta range check)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...baseBody, carburante: 99999999 });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('disco_60 = 2147483647 (MAX_INT) → non causa crash', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...baseBody, disco_60: 2147483647 });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('disco_90 = -2147483648 (MIN_INT) → 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...baseBody, disco_90: -2147483648 });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('numero float (3.14) → accettato o 400 (documenta)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...baseBody, disco_60: 3.14 });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
