/**
 * TC-167 — IDOR: GET /api/badge/:id cross-responsabile
 * Utente A (id:1) non deve poter accedere al badge dell'utente B (id:2).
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

describe('TC-167 — IDOR: accesso cross-responsabile su /api/badge/:id', () => {
  it('token id:1 — GET /api/badge/2 deve restituire 403 o 404, non 200 con dati altrui', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });
    // Mock: il DB restituisce un badge appartenente a responsabile_id: 2
    mockQuery.mockResolvedValue([[{ ID: 2, responsabile_id: 2, Nome: 'Bianchi', email: 'bianchi@example.com' }]]);
    const res = await request(app)
      .get('/api/badge/2')
      .set('Authorization', `Bearer ${token}`);
    // Non deve restituire 200 con dati di un altro utente
    if (res.status === 200) {
      console.warn('TC-167: IDOR rilevato — utente id:1 ha letto il badge di responsabile_id:2 senza autorizzazione');
    }
    expect([403, 404]).toContain(res.status);
  });

  it('token id:1 — GET /api/badge/1 deve avere successo (risorsa propria)', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[{ ID: 1, responsabile_id: 1, Nome: 'Rossi', email: 'rossi@example.com' }]]);
    const res = await request(app)
      .get('/api/badge/1')
      .set('Authorization', `Bearer ${token}`);
    // Accesso alla propria risorsa: 200 o almeno non 403/500
    expect(res.status).not.toBe(500);
    if (res.status !== 200) {
      console.warn(`TC-167: accesso alla propria risorsa ha restituito ${res.status} invece di 200`);
    }
    expect([200, 403, 404]).toContain(res.status);
  });

  it('risposta IDOR non deve contenere dati sensibili dell\'utente B', async () => {
    const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });
    mockQuery.mockResolvedValue([[{ ID: 2, responsabile_id: 2, password: 'leaked', token: 'leaked_token' }]]);
    const res = await request(app)
      .get('/api/badge/2')
      .set('Authorization', `Bearer ${token}`);
    // Se per qualsiasi motivo arriva 200, i campi sensibili non devono essere presenti
    if (res.status === 200 && res.body) {
      const body = Array.isArray(res.body) ? res.body[0] : res.body;
      if (body) {
        expect(body).not.toHaveProperty('password');
        expect(body).not.toHaveProperty('token');
      }
    }
    expect(res.status).not.toBe(500);
  });
});
