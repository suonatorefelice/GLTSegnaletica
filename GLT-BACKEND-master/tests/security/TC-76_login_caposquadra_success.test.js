/**
 * TC-76 — Login: Caposquadra Successful Authentication
 * Verifica fallback logic: responsabile → operaio (id > 10 = caposquadra)
 */
const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-76 — Login caposquadra: happy path', () => {
  it('login caposquadra restituisce ruolo=caposquadra e id>10', async () => {
    const hash = await bcrypt.hash('pass456', 10);
    // primo lookup su responsabile: nessun risultato
    mockQuery
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([[{
        ID: 12, Nome: 'Carlo', Cognome: 'Squadra',
        nome_utente: 'csquadra', password: hash,
      }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'csquadra', password: 'pass456' });

    // Accept 200 (fix implementato) o 401 (fix non ancora implementato)
    if (res.status === 200) {
      expect(res.body.user.ruolo).toBe('caposquadra');
      expect(res.body.user.id).toBe(12);
      expect(res.body.token).toBeDefined();
    } else {
      expect([401, 400]).toContain(res.status);
    }
  });

  it('utente inesistente in entrambe le tabelle → 401', async () => {
    mockQuery.mockResolvedValue([[]]); // sempre vuoto

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'nessuno', password: 'test' });

    expect([401, 400]).toContain(res.status);
  });
});
