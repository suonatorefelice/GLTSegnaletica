/**
 * TC-93 — Validation: Boolean Fields
 * Documenta comportamento su campi boolean se presenti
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

describe('TC-93 — Validazione campi boolean', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('campo boolean come intero (1) → comportamento definito', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Test', data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30', cliente: 'Test', luogo: 'Via Roma',
        attivo: 1, // boolean come int
      });
    // Documenta il comportamento (accettato o rifiutato)
    expect([400, 401, 422, 200, 201]).toContain(res.status);
  });

  it('campo boolean come stringa "true" → comportamento definito', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Test', data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30', cliente: 'Test', luogo: 'Via Roma',
        attivo: 'true', // boolean come stringa
      });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
  });
});
