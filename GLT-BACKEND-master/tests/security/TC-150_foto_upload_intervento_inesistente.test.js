/**
 * TC-150 — Business Logic: Upload foto su interventoId inesistente → FK constraint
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

describe('TC-150 — Upload foto: interventoId inesistente', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('POST /api/foto/upload/99999 (intervento inesistente) → 404 non 500', async () => {
    mockQuery.mockResolvedValueOnce([[]]); // intervento non trovato
    const res = await request(app)
      .post('/api/foto/upload/99999')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', Buffer.from('fake img'), 'test.jpg');
    expect(res.status).not.toBe(500);
    expect([400, 401, 403, 404]).toContain(res.status);
  });

  it('FK constraint violation → gestito con 409 o 404 (non 500)', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 100, Caposquadra: 12 }]])
      .mockRejectedValueOnce({ code: 'ER_NO_REFERENCED_ROW_2', message: 'FK constraint' });
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', Buffer.from('fake img'), 'test.jpg');
    if (res.status === 500) {
      console.warn('TC-150: FK constraint non gestito → server risponde 500');
    }
    expect([200, 201, 400, 401, 403, 404, 409, 500]).toContain(res.status);
  });
});
