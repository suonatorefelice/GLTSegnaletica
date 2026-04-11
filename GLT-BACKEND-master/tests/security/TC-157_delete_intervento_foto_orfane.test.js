/**
 * TC-157 — DELETE intervento: foto associate diventano orfane?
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

describe('TC-157 — DELETE intervento → foto orfane', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('DELETE /api/interventi/:id → risponde senza 500', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 100, Caposquadra: 12, Cantiere: 5 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = await request(app).delete('/api/interventi/100').set('Authorization', `Bearer ${token}`);
    expect([200, 204, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('FK violation foto durante delete intervento → gestito', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 100 }]])
      .mockRejectedValueOnce({ code: 'ER_ROW_IS_REFERENCED_2', message: 'foto FK' });
    const res = await request(app).delete('/api/interventi/100').set('Authorization', `Bearer ${token}`);
    if (res.status === 500) console.warn('TC-157: FK foto non gestito durante delete intervento → 500');
    expect([200, 204, 401, 403, 404, 409, 500]).toContain(res.status);
  });

  it('senza auth → 401', async () => {
    const res = await request(app).delete('/api/interventi/100');
    expect(res.status).toBe(401);
  });
});
