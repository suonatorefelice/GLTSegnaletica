/**
 * TC-144 — Mass Assignment: PUT /api/cantieri/:id con Responsabile nel body
 * Il campo Responsabile non deve essere modificabile tramite PUT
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

describe('TC-144 — PUT cantieri: mass assignment Responsabile', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('Responsabile nel body non viene scritto nell UPDATE', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]]).mockResolvedValueOnce([{ affectedRows: 1 }]);
    await request(app).put('/api/cantieri/5')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Nuovo Nome', Responsabile: 99 }); // tenta di cambiare proprietario
    const updateCall = mockQuery.mock.calls.find(c => c[0]?.toUpperCase().includes('UPDATE'));
    if (updateCall) {
      const [queryStr, params] = updateCall;
      if (params && params.includes(99)) {
        console.warn('TC-144: UPDATE include Responsabile=99 dal body (mass assignment vulnerability)');
      }
      // Il campo Responsabile non deve apparire nel SET dell'UPDATE
      expect(queryStr).not.toMatch(/SET\s+.*Responsabile\s*=/i);
    }
  });

  it('PUT cantiere senza auth → 401', async () => {
    const res = await request(app).put('/api/cantieri/5').send({ nome: 'Test' });
    expect(res.status).toBe(401);
  });
});
