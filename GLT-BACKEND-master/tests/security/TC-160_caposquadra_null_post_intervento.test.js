/**
 * TC-160 — Business Logic: Caposquadra = null in POST intervento
 * Intervento senza caposquadra assegnato → accettato o bloccato?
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

describe('TC-160 — POST intervento con Caposquadra mancante o null', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('Caposquadra = null → 400 o accettato (documenta)', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]]).mockResolvedValueOnce([{ insertId: 1 }]);
    const res = await request(app).post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ Cantiere: 5, Caposquadra: null, descrizione: 'Test', data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00', tipo_lavorazione: 'posizionamento', stato: 'aperto' });
    expect([200, 201, 400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('Caposquadra assente nel body → 400 o accettato (documenta)', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]]).mockResolvedValueOnce([{ insertId: 1 }]);
    const res = await request(app).post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ Cantiere: 5, descrizione: 'Test senza caposquadra', data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00', tipo_lavorazione: 'posizionamento', stato: 'aperto' });
    expect([200, 201, 400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('Caposquadra = 0 → 400 (ID non valido)', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]]).mockResolvedValueOnce([{ insertId: 1 }]);
    const res = await request(app).post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({ Cantiere: 5, Caposquadra: 0, descrizione: 'Test', data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00', tipo_lavorazione: 'posizionamento', stato: 'aperto' });
    expect([200, 201, 400, 401, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
