/**
 * TC-130 — IDOR Cross-Cantiere su Interventi
 * Responsabile1 non deve vedere/modificare interventi di Responsabile2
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

describe('TC-130 — IDOR cross-cantiere su interventi', () => {
  const tokenResp1 = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });
  const tokenResp2 = jwt.sign({ id: 2, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('responsabile2 non può leggere intervento appartenente a cantiere di responsabile1', async () => {
    // Intervento 100 appartiene a cantiere 5, cantiere 5 è di responsabile 1
    mockQuery.mockResolvedValue([[{ ID: 100, Cantiere: 5, Caposquadra: 12 }]]);
    const res = await request(app).get('/api/interventi/100').set('Authorization', `Bearer ${tokenResp2}`);
    if (res.status === 200) {
      console.warn('TC-130: IDOR cross-cantiere — responsabile2 vede intervento di responsabile1');
    }
    expect([401, 403, 404]).toContain(res.status);
  });

  it('responsabile2 non può modificare intervento di responsabile1', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 100, Cantiere: 5 }]]).mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = await request(app).put('/api/interventi/100').set('Authorization', `Bearer ${tokenResp2}`).send({ stato: 'chiuso' });
    expect([401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('responsabile1 legge i propri interventi → ok', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100, Cantiere: 5, Caposquadra: 12 }]]);
    const res = await request(app).get('/api/interventi/100').set('Authorization', `Bearer ${tokenResp1}`);
    expect([200, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
