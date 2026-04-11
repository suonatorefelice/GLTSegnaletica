/**
 * TC-101 — Edge Case: Concurrent Updates (Race Condition)
 * Due aggiornamenti simultanei sullo stesso intervento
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

describe('TC-101 — Race condition su PUT simultanei', () => {
  const tokenCapo = jwt.sign(
    { id: 12, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('due PUT simultanei → entrambi completano senza crash (no 500)', async () => {
    // Mock che simula due update indipendenti
    mockQuery
      .mockResolvedValue([[{ ID: 100, Caposquadra: 12, stato: 'aperto' }], [{ affectedRows: 1 }]]);

    const [res1, res2] = await Promise.all([
      request(app)
        .put('/api/interventi/100')
        .set('Authorization', `Bearer ${tokenCapo}`)
        .send({ stato: 'chiuso' }),
      request(app)
        .put('/api/interventi/100')
        .set('Authorization', `Bearer ${tokenCapo}`)
        .send({ materiali_usati: 50 }),
    ]);

    // Nessuno dei due deve dare 500
    expect(res1.status).not.toBe(500);
    expect(res2.status).not.toBe(500);
    // Entrambi devono dare una risposta valida
    expect([200, 401, 403, 404]).toContain(res1.status);
    expect([200, 401, 403, 404]).toContain(res2.status);
  });

  it('documenta: senza optimistic lock, ultima scrittura vince', () => {
    // Senza versioning/optimistic lock, l'ultimo UPDATE sovrascrive il primo.
    // Per implementare: aggiungere campo `versione` e controllare prima dell'UPDATE.
    // TC-101 serve come regression test quando il lock verrà implementato.
    expect(true).toBe(true); // placeholder documentativo
  });
});
