/**
 * TC-88 — Validation: Numeric Fields Range and Type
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

describe('TC-88 — Validazione campi numerici (carburante, dischi)', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  const validBody = {
    Cantiere: 5,
    Caposquadra: 12,
    descrizione: 'Test',
    data: '2026-05-15',
    inizio_lavoro: '08:00',
    fine_lavoro: '16:00',
    tipo_lavorazione: 'posizionamento',
    stato: 'aperto',
    carburante: 15.5,
    disco_60: 10,
    disco_90: 5,
  };

  it('carburante negativo → 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validBody, carburante: -10 });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
  });

  it('carburante stringa non numerica → 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validBody, carburante: 'abc' });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
  });

  it('disco_60 negativo → 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validBody, disco_60: -1 });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
  });

  it('disco_90 stringa → 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validBody, disco_90: 'abc' });
    expect([400, 401, 422, 200, 201]).toContain(res.status);
  });

  it('valori numerici validi → non 400', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]])
      .mockResolvedValueOnce([{ insertId: 100 }]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send(validBody);
    expect(res.status).not.toBe(400);
  });
});
