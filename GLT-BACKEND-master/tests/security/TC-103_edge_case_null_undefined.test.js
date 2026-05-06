/**
 * TC-103 — Edge Case: Null and Undefined Values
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

describe('TC-103 — Null/undefined nei campi', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('nome = null → 400 (campo obbligatorio)', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: null,
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30',
        cliente: 'Test',
        luogo: 'Via Roma',
      });
    expect([400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('cliente = null → 400 (campo obbligatorio)', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Test',
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30',
        cliente: null,
        luogo: 'Via Roma',
      });
    expect([400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('body completamente null → server non crasha', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send('null');
    expect([400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('campo numerico = null → 400 o gestito', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        Cantiere: 5, Caposquadra: 12, descrizione: 'Test',
        data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00',
        tipo_lavorazione: 'posizionamento', stato: 'aperto',
        carburante: null,
      });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
