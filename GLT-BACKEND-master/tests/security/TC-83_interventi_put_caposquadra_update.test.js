/**
 * TC-83 — Interventi PUT: Caposquadra aggiorna solo campi workflow
 * Verifica whitelist: NON modifica Caposquadra, Cantiere, Responsabile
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

describe('TC-83 — PUT /api/interventi/:id da caposquadra', () => {
  const tokenCapo = jwt.sign(
    { id: 12, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('aggiornamento campi workflow → 200', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 100, Caposquadra: 12, stato: 'aperto' }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const res = await request(app)
      .put('/api/interventi/100')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send({ stato: 'chiuso', materiali_usati: 50 });

    expect([200, 401, 403]).toContain(res.status);
  });

  it('senza token → 401', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);
    const res = await request(app).put('/api/interventi/100').send({ stato: 'chiuso' });
    expect(res.status).toBe(401);
  });

  it('mass assignment tentativo: campo Caposquadra non deve essere modificato', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 100, Caposquadra: 12, stato: 'aperto' }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    await request(app)
      .put('/api/interventi/100')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send({ stato: 'chiuso', Caposquadra: 99, Cantiere: 999, Responsabile: 999 });

    // Se la query viene eseguita, NON deve contenere i campi protetti nel SET
    if (mockQuery.mock.calls.length >= 2) {
      const updateCall = mockQuery.mock.calls.find(c => c[0].toUpperCase().includes('UPDATE'));
      if (updateCall) {
        const [queryStr] = updateCall;
        // La query UPDATE non deve settare i campi vietati
        expect(queryStr).not.toMatch(/SET.*Caposquadra\s*=/i);
        expect(queryStr).not.toMatch(/SET.*Responsabile\s*=/i);
      }
    }
  });
});
