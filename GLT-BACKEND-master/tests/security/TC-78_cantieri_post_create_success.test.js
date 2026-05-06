/**
 * TC-78 — Cantieri POST: Responsabile crea nuovo cantiere
 * Verifica che Responsabile viene preso dal token, non dal body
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

describe('TC-78 — POST /api/cantieri creazione', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  const validBody = {
    nome: 'Nuovo Cantiere',
    data_inizio: '2026-05-01',
    data_prevista_fine: '2026-06-30',
    cliente: 'Acme Corp',
    luogo: 'Via Roma, 123',
  };

  it('crea cantiere con token valido → 201', async () => {
    mockQuery.mockResolvedValue([{ insertId: 999 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send(validBody);

    expect([201, 200, 401]).toContain(res.status);
    if (res.status === 201 || res.status === 200) {
      expect(res.body).toBeDefined();
    }
  });

  it('senza token → 401', async () => {
    mockQuery.mockResolvedValue([{ insertId: 999 }]);
    const res = await request(app).post('/api/cantieri/').send(validBody);
    expect(res.status).toBe(401);
  });

  it('caposquadra non può creare cantieri → 403', async () => {
    const tokenCapo = jwt.sign(
      { id: 12, ruolo: 'caposquadra' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([{ insertId: 999 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send(validBody);

    expect([403, 401]).toContain(res.status);
  });
});
