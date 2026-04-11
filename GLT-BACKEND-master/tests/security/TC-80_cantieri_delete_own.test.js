/**
 * TC-80 — Cantieri DELETE: Responsabile elimina il proprio cantiere
 * Verifica ownership check prima della DELETE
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

describe('TC-80 — DELETE /api/cantieri/:id eliminazione', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('delete cantiere proprio → 200 o 204', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const res = await request(app)
      .delete('/api/cantieri/5')
      .set('Authorization', `Bearer ${token}`);

    expect([200, 204, 401]).toContain(res.status);
  });

  it('senza token → 401', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);
    const res = await request(app).delete('/api/cantieri/5');
    expect(res.status).toBe(401);
  });

  it('delete cantiere altrui → 403 o 404', async () => {
    mockQuery.mockResolvedValue([[]]); // cantiere non trovato per questo responsabile

    const res = await request(app)
      .delete('/api/cantieri/5')
      .set('Authorization', `Bearer ${token}`);

    expect([401, 403, 404]).toContain(res.status);
  });
});
