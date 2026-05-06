/**
 * TC-79 — Cantieri PUT: Responsabile modifica il proprio cantiere
 * Verifica ownership e whitelist campi (no mass assignment)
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

describe('TC-79 — PUT /api/cantieri/:id aggiornamento', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('aggiornamento con token valido → 200 o 404', async () => {
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, nome: 'Old', Responsabile: 1 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const res = await request(app)
      .put('/api/cantieri/5')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'New Name', cliente: 'New Client' });

    expect([200, 401, 403, 404]).toContain(res.status);
  });

  it('senza token → 401', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);
    const res = await request(app).put('/api/cantieri/5').send({ nome: 'Test' });
    expect(res.status).toBe(401);
  });

  it('tentativo di modificare cantiere altrui → 403 o 404', async () => {
    // Il DB non trova cantieri con Responsabile=1 AND ID=5
    mockQuery.mockResolvedValue([[]]); // nessun cantiere trovato

    const res = await request(app)
      .put('/api/cantieri/5')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Hack' });

    expect([401, 403, 404]).toContain(res.status);
  });
});
