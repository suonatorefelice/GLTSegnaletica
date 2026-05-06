/**
 * TC-138 — Business Logic: Responsabile non può creare intervento su cantiere altrui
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

describe('TC-138 — Responsabile non crea intervento su cantiere altrui', () => {
  const tokenResp2 = jwt.sign({ id: 2, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('POST intervento su cantiere di responsabile1 (token di responsabile2) → 403', async () => {
    // Cantiere 5 appartiene a responsabile 1, non a responsabile 2
    mockQuery.mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]]); // cantiere esiste ma non appartiene a resp2
    const res = await request(app).post('/api/interventi/')
      .set('Authorization', `Bearer ${tokenResp2}`)
      .send({ Cantiere: 5, Caposquadra: 12, descrizione: 'Test', data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00', tipo_lavorazione: 'posizionamento', stato: 'aperto' });
    if (res.status === 201 || res.status === 200) {
      console.warn('TC-138: responsabile2 ha creato intervento su cantiere di responsabile1 (violazione ownership)');
    }
    expect([401, 403, 404]).toContain(res.status);
  });

  it('cantiere inesistente → 404', async () => {
    mockQuery.mockResolvedValueOnce([[]]); // cantiere non trovato
    const res = await request(app).post('/api/interventi/')
      .set('Authorization', `Bearer ${tokenResp2}`)
      .send({ Cantiere: 99999, Caposquadra: 12, descrizione: 'Test', data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00', tipo_lavorazione: 'posizionamento', stato: 'aperto' });
    expect([401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
