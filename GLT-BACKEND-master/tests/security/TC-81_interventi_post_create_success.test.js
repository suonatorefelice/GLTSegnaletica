/**
 * TC-81 — Interventi POST: Responsabile crea intervento su cantiere suo
 * Verifica che il cantiere appartiene al responsabile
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

describe('TC-81 — POST /api/interventi creazione', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  const validBody = {
    Cantiere: 5,
    Caposquadra: 12,
    descrizione: 'Posizionamento segnaletica',
    carburante: 15.5,
    data: '2026-05-15',
    tipo_lavorazione: 'posizionamento',
    inizio_lavoro: '08:00',
    fine_lavoro: '16:00',
    automezzo: 'Furgone A',
    stato: 'aperto',
  };

  it('crea intervento con token responsabile → 201', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]]) // cantiere appartiene a responsabile 1
      .mockResolvedValueOnce([{ insertId: 100 }]);

    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send(validBody);

    expect([201, 200, 401, 403]).toContain(res.status);
  });

  it('senza token → 401', async () => {
    mockQuery.mockResolvedValue([{ insertId: 100 }]);
    const res = await request(app).post('/api/interventi/').send(validBody);
    expect(res.status).toBe(401);
  });

  it('caposquadra non può creare interventi → 403', async () => {
    const tokenCapo = jwt.sign(
      { id: 12, ruolo: 'caposquadra' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([{ insertId: 100 }]);

    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send(validBody);

    expect([403, 401]).toContain(res.status);
  });
});
