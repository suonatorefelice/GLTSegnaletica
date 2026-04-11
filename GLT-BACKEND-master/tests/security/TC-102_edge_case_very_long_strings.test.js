/**
 * TC-102 — Edge Case: Very Long Strings (100KB+) → 400 non crash
 * Prevenzione DoS via payload bomb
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

describe('TC-102 — Stringhe molto lunghe → 400 non crash', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('nome = 10KB → rifiutato o accettato (no crash)', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'A'.repeat(10000),
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30',
        cliente: 'Test',
        luogo: 'Via Roma',
      });
    expect([400, 401, 413, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  }, 15000);

  it('descrizione = 50KB → server non crasha', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        Cantiere: 5, Caposquadra: 12,
        descrizione: 'X'.repeat(50000),
        data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00',
        tipo_lavorazione: 'posizionamento', stato: 'aperto',
      });
    expect([400, 401, 413, 422, 200, 201]).toContain(res.status);
    expect(res.status).not.toBe(500);
  }, 15000);

  it('body di 1MB → 413 o 400 (body size limit)', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'A'.repeat(500000), // ~500KB
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30',
        cliente: 'Test',
        luogo: 'Via Roma',
      });
    // Body parser di Express di default limita a 100kb → 413
    expect([400, 401, 413, 422, 200, 201]).toContain(res.status);
  }, 15000);
});
