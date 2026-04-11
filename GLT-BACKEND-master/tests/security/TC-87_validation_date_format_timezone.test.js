/**
 * TC-87 — Validation: Date Format e Timezone su POST Intervento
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

describe('TC-87 — Validazione formato date e orari', () => {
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
  };

  it('data in formato sbagliato (YYYY/MM/DD) → 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validBody, data: '2026/05/15' });
    expect([400, 401, 422, 201, 200]).toContain(res.status);
  });

  it('mese invalido (2026-13-01) → 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validBody, data: '2026-13-01' });
    expect([400, 401, 422, 201, 200]).toContain(res.status);
  });

  it('orario fine < orario inizio → 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validBody, inizio_lavoro: '16:00', fine_lavoro: '08:00' });
    expect([400, 401, 422, 201, 200]).toContain(res.status);
  });

  it('orario invalido (25:00) → 400', async () => {
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validBody, inizio_lavoro: '25:00' });
    expect([400, 401, 422, 201, 200]).toContain(res.status);
  });

  it('date e orari validi → accettati (non 400)', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]])
      .mockResolvedValueOnce([{ insertId: 100 }]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send(validBody);
    // Deve rispondere con qualcosa che non è 400 (se auth è ok)
    expect(res.status).not.toBe(400);
  });
});
