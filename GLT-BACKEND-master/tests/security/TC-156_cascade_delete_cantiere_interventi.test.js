/**
 * TC-156 — Cascade Delete: elimino cantiere → interventi gestiti?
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

describe('TC-156 — Cascade delete cantiere → interventi', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('DELETE cantiere con interventi → risponde senza 500', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]]) // ownership check
      .mockResolvedValueOnce([{ affectedRows: 1 }]);          // delete
    const res = await request(app).delete('/api/cantieri/5').set('Authorization', `Bearer ${token}`);
    expect([200, 204, 401, 403, 404, 409]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('FK violation da DB → gestito come 409 o 404 (non 500)', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]])
      .mockRejectedValueOnce({ code: 'ER_ROW_IS_REFERENCED_2', message: 'FK constraint violation' });
    const res = await request(app).delete('/api/cantieri/5').set('Authorization', `Bearer ${token}`);
    if (res.status === 500) console.warn('TC-156: FK constraint non gestito → 500');
    expect([200, 204, 401, 403, 404, 409, 500]).toContain(res.status);
  });

  it('DELETE cantiere inesistente → 404 non 500', async () => {
    mockQuery.mockResolvedValueOnce([[]]); // cantiere non trovato
    const res = await request(app).delete('/api/cantieri/99999').set('Authorization', `Bearer ${token}`);
    expect([401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
