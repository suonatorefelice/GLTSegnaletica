/**
 * TC-171 — PUT /api/interventi/:id — ID nel body diverso da quello nell'URL
 * L'ID nell'URL deve avere precedenza; il body id non deve essere usato per identificare la risorsa.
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

describe('TC-171 — PUT /api/interventi/:id — ID URL vs body mismatch', () => {
  it('PUT /api/interventi/5 con body { id: 999 } → deve usare ID 5, non 999', async () => {
    const token = jwt.sign({ id: 10, ruolo: 'caposquadra' }, JWT_SECRET, { expiresIn: '1h' });
    // Prima query: lettura intervento esistente con ID 5
    // Seconda query: aggiornamento
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, Caposquadra: 10, Stato: 'in_corso', Cantiere: 3 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const res = await request(app)
      .put('/api/interventi/5')
      .set('Authorization', `Bearer ${token}`)
      .send({ id: 999, stato: 'completato' });

    // Verifica che mockQuery sia stato chiamato con 5 (ID URL) e non 999 (ID body)
    const allCalls = mockQuery.mock.calls;
    const usedId999 = allCalls.some((call) => {
      const params = call[1] || [];
      return params.includes(999);
    });
    const usedId5 = allCalls.some((call) => {
      const params = call[1] || [];
      return params.includes(5);
    });

    if (usedId999) {
      console.warn('TC-171: VULNERABILITÀ — body id (999) usato nella query invece di URL id (5)');
    }
    // L'ID del body non deve mai essere passato alle query come identificatore della risorsa
    expect(usedId999).toBe(false);
    expect(usedId5).toBe(true);
    expect(res.status).not.toBe(500);
  });

  it('risposta PUT non deve riflettere l\'id del body (999) come ID aggiornato', async () => {
    const token = jwt.sign({ id: 10, ruolo: 'caposquadra' }, JWT_SECRET, { expiresIn: '1h' });
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, Caposquadra: 10, Stato: 'in_corso', Cantiere: 3 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const res = await request(app)
      .put('/api/interventi/5')
      .set('Authorization', `Bearer ${token}`)
      .send({ id: 999, Stato: 'completato' });

    // Se la risposta include un ID, deve essere 5 (URL), mai 999 (body)
    if (res.status === 200 && res.body && res.body.ID !== undefined) {
      expect(res.body.ID).not.toBe(999);
    }
    expect(res.status).not.toBe(500);
  });

  it('senza token → PUT /api/interventi/5 deve restituire 401', async () => {
    const res = await request(app)
      .put('/api/interventi/5')
      .send({ id: 999, Stato: 'completato' });
    expect(res.status).toBe(401);
  });
});
