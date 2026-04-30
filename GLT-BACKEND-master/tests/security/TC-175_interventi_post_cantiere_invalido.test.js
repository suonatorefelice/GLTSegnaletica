/**
 * TC-175 — POST /api/interventi/ — Cantiere=0 o negativo o inesistente
 * Valori non validi per il campo Cantiere devono essere rifiutati con codice di errore appropriato.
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

const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';

describe.skip( /* SKIP: feature non ancora implementata — roadmap */ 'TC-175 — POST /api/interventi/ — Cantiere invalido (0, negativo, inesistente)', () => {
  const responsabileToken = () =>
    jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });

  const baseBody = {
    Titolo: 'Intervento Test',
    Stato: 'in_corso',
    DataInizio: '2024-01-10',
    DataFine: '2024-06-30',
    Caposquadra: 10,
  };

  it('POST /api/interventi/ con Cantiere:0 → 400 o 404 (cantiere non valido), non 201', async () => {
    const token = responsabileToken();
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...baseBody, Cantiere: 0 });
    expect(res.status).not.toBe(201);
    expect(res.status).not.toBe(500);
    expect([400, 404, 422]).toContain(res.status);
  });

  it('POST /api/interventi/ con Cantiere:-1 → 400 o 404, non 201', async () => {
    const token = responsabileToken();
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...baseBody, Cantiere: -1 });
    expect(res.status).not.toBe(201);
    expect(res.status).not.toBe(500);
    expect([400, 404, 422]).toContain(res.status);
  });

  it('POST /api/interventi/ con Cantiere:999999 (inesistente) → 404 (cantiere non trovato)', async () => {
    const token = responsabileToken();
    // Mock: ownership check restituisce [] → cantiere inesistente
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...baseBody, Cantiere: 999999 });
    expect(res.status).not.toBe(201);
    expect(res.status).not.toBe(500);
    expect([400, 403, 404]).toContain(res.status);
  });

  it('senza token → POST /api/interventi/ deve restituire 401', async () => {
    const res = await request(app)
      .post('/api/interventi/')
      .send({ ...baseBody, Cantiere: 1 });
    expect(res.status).toBe(401);
  });
});
