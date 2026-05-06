/**
 * TC-27 — No role-based authorization (caposquadra can DELETE cantiere)
 * File: tutti i route backend
 * Severity: MEDIUM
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

describe('TC-27 — No role-based authorization', () => {
  const tokenCaposquadra = jwt.sign(
    { id: 1, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenOperaio = jwt.sign(
    { id: 1, ruolo: 'operaio' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenResponsabile = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('caposquadra non deve poter eliminare un cantiere (DELETE)', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .delete('/api/cantieri/1')
      .set('Authorization', `Bearer ${tokenCaposquadra}`);

    expect([401, 403]).toContain(res.status);
  });

  it('operaio non deve poter creare nuovi cantieri (POST)', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${tokenOperaio}`)
      .send({ nome: 'Cantiere 1' });

    expect([401, 403]).toContain(res.status);
  });

  it('solo responsabile deve poter eliminare cantieri', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .delete('/api/cantieri/1')
      .set('Authorization', `Bearer ${tokenResponsabile}`);

    expect(res.status).not.toBe(403);
  });

  it('non deve permettere a caposquadra di modificare dati sensibili del cantiere', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    await request(app)
      .put('/api/cantieri/1')
      .set('Authorization', `Bearer ${tokenCaposquadra}`)
      .send({
        nome: 'Test',
        id_responsabile: 999
      });

    const [queryString] = mockQuery.mock.calls[0] || [];
    if (queryString && queryString.includes('UPDATE')) {
      expect(queryString).not.toContain('id_responsabile');
    }
  });

  it('deve verificare il ruolo per ogni operazione critica', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const criticalOps = [
      { method: 'delete', path: '/api/cantieri/1', expectedStatus: [401, 403] },
      { method: 'post', path: '/api/cantieri/', expectedStatus: [401, 403] }
    ];

    for (const op of criticalOps) {
      const res = await request(app)[op.method](op.path)
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect(op.expectedStatus).toContain(res.status);
    }
  });
});
