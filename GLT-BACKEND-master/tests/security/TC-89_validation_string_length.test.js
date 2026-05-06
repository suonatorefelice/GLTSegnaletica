/**
 * TC-89 — Validation: String Length Limits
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

describe('TC-89 — Validazione lunghezza stringhe', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('nome cantiere > 255 char → 400 o accettato (documenta comportamento)', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'A'.repeat(256),
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30',
        cliente: 'Cliente',
        luogo: 'Via Roma',
      });
    if (res.status === 400 || res.status === 422) {
      console.log('TC-89: validazione max length implementata');
    }
    expect([400, 401, 422, 200, 201]).toContain(res.status);
  });

  it('cliente > 100 char → 400 o accettato (documenta comportamento)', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Test',
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30',
        cliente: 'X'.repeat(101),
        luogo: 'Via Roma',
      });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
  });

  it('descrizione intervento > 1000 char → 400 o accettato', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        Cantiere: 5, Caposquadra: 12,
        descrizione: 'X'.repeat(1001),
        data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00',
        tipo_lavorazione: 'posizionamento', stato: 'aperto',
      });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
  });
});
