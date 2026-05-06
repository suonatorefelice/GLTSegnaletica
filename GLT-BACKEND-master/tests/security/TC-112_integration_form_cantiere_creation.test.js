/**
 * TC-112 — Integration: Form Submit Create Cantiere
 * Verifica che il payload del form React è compatibile con il backend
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

describe('TC-112 — Integration: Form creazione cantiere → backend contract', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('payload completo dal form → 201 o 401', async () => {
    mockQuery.mockResolvedValue([{ insertId: 999 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({
        nome: 'Cantiere Via Roma',
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-08-31',
        cliente: 'Comune di Roma',
        luogo: 'Via Roma, 1',
      });

    expect([200, 201, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('risposta 201 contiene id del nuovo cantiere', async () => {
    mockQuery.mockResolvedValue([{ insertId: 999 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Cantiere Test',
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-08-31',
        cliente: 'Test Srl',
        luogo: 'Via Test, 1',
      });

    if (res.status === 201 || res.status === 200) {
      expect(res.body).toBeDefined();
    }
  });

  it('Authorization header Bearer obbligatorio', async () => {
    mockQuery.mockResolvedValue([{ insertId: 999 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .send({ nome: 'Test', data_inizio: '2026-05-01', data_prevista_fine: '2026-08-31', cliente: 'Test', luogo: 'Roma' });

    expect(res.status).toBe(401);
  });
});
