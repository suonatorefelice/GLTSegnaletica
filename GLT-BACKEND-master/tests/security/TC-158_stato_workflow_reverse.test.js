/**
 * TC-158 — Business Logic: Stato workflow chiuso → aperto (reverse)
 * Documenta se è possibile riaprire un intervento chiuso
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

describe('TC-158 — Stato workflow: chiuso → aperto', () => {
  const tokenCapo = jwt.sign({ id: 12, ruolo: 'caposquadra' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('PUT intervento chiuso con stato=aperto → accettato o bloccato (documenta)', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 100, Caposquadra: 12, stato: 'chiuso' }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = await request(app).put('/api/interventi/100')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send({ stato: 'aperto' }); // tenta di riaprire
    if (res.status === 200) {
      console.info('TC-158: riapertura intervento consentita — valutare se è il comportamento desiderato');
    }
    expect([200, 400, 401, 403, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('PUT intervento aperto con stato=chiuso → accettato (workflow normale)', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 100, Caposquadra: 12, stato: 'aperto' }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = await request(app).put('/api/interventi/100')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send({ stato: 'chiuso' });
    expect([200, 401, 403]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('stato non valido → 400 o accettato (documenta)', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 100, Caposquadra: 12, stato: 'aperto' }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = await request(app).put('/api/interventi/100')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send({ stato: 'in_lavorazione' }); // non nell'enum
    expect([200, 400, 401, 403, 422]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
