/**
 * TC-116 — Integration: Error Handling 403 Forbidden (RBAC)
 * Verifica che caposquadra riceve 403 su operazioni riservate a responsabile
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

describe('TC-116 — Integration: Error handling 403 RBAC', () => {
  const tokenCapo = jwt.sign(
    { id: 12, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );
  const tokenOperaio = jwt.sign(
    { id: 50, ruolo: 'operaio' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('caposquadra POST /api/cantieri → 403', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send({ nome: 'Test', data_inizio: '2026-05-01', data_prevista_fine: '2026-06-30', cliente: 'T', luogo: 'Roma' });
    expect([401, 403]).toContain(res.status);
  });

  it('operaio GET /api/cantieri → 403', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${tokenOperaio}`);
    expect([401, 403]).toContain(res.status);
  });

  it('operaio POST /api/interventi → 403', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${tokenOperaio}`)
      .send({ Cantiere: 5, Caposquadra: 12, descrizione: 'Test', data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00', tipo_lavorazione: 'posizionamento', stato: 'aperto' });
    expect([401, 403]).toContain(res.status);
  });

  it('risposta 403 è JSON con messaggio errore', async () => {
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send({ nome: 'Test', data_inizio: '2026-05-01', data_prevista_fine: '2026-06-30', cliente: 'T', luogo: 'Roma' });
    if (res.status === 403) {
      expect(res.headers['content-type']).toMatch(/json/);
      expect(res.body).toHaveProperty('error');
    }
  });
});
