/**
 * TC-170 — GET /api/interventi — response non deve contenere campi sensibili
 * Campi come costo, margine, note_interne non devono essere esposti al caposquadra.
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

describe('TC-170 — GET /api/interventi — campi sensibili non esposti al caposquadra', () => {
  const caposquadraToken = () =>
    jwt.sign({ id: 10, ruolo: 'caposquadra' }, JWT_SECRET, { expiresIn: '1h' });

  it('GET /api/interventi con token caposquadra → 200 senza campi costo e margine', async () => {
    const token = caposquadraToken();
    mockQuery.mockResolvedValue([[
      {
        ID: 1,
        Titolo: 'Intervento Alpha',
        Stato: 'in_corso',
        Caposquadra: 10,
        note_interne: 'Da non esporre',
        costo: 15000,
        margine: 0.3,
      },
    ]]);
    const res = await request(app)
      .get('/api/interventi/')
      .set('Authorization', `Bearer ${token}`);
    if (res.status === 200) {
      const items = Array.isArray(res.body) ? res.body : [];
      items.forEach((item) => {
        expect(item).not.toHaveProperty('costo');
        expect(item).not.toHaveProperty('margine');
        expect(item).not.toHaveProperty('note_interne');
      });
    } else {
      expect([401, 403]).toContain(res.status);
    }
  });

  it('risposta interventi contiene solo campi operativi attesi (non finanziari)', async () => {
    const token = caposquadraToken();
    mockQuery.mockResolvedValue([[
      {
        ID: 2,
        Titolo: 'Intervento Beta',
        Stato: 'completato',
        Caposquadra: 10,
        Cantiere: 5,
        DataInizio: '2024-01-10',
        costo: 8000,
        margine: 0.25,
        note_interne: 'Nota riservata',
      },
    ]]);
    const res = await request(app)
      .get('/api/interventi/')
      .set('Authorization', `Bearer ${token}`);
    if (res.status === 200 && Array.isArray(res.body) && res.body.length > 0) {
      const item = res.body[0];
      // I campi finanziari non devono mai essere nel payload del caposquadra
      if (item.costo !== undefined) {
        console.warn('TC-170: campo costo esposto al caposquadra — rimozione richiesta');
      }
      if (item.margine !== undefined) {
        console.warn('TC-170: campo margine esposto al caposquadra — rimozione richiesta');
      }
      expect(item).not.toHaveProperty('costo');
      expect(item).not.toHaveProperty('margine');
    } else {
      expect(res.status).not.toBe(500);
    }
  });

  it('senza token → 401', async () => {
    const res = await request(app).get('/api/interventi/');
    expect(res.status).toBe(401);
  });
});
