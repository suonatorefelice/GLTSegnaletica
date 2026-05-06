/**
 * TC-05 — Missing Authentication: Accesso Anonimo agli Endpoint Protetti
 * File: tutti i route backend
 * Severity: HIGH
 */

const request = require('supertest');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => {
  jest.clearAllMocks();
  mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test' }]]);
});

describe('TC-05 — Missing Authentication: accesso senza token', () => {
  const protectedEndpoints = [
    { method: 'get',    path: '/api/cantieri/' },
    { method: 'get',    path: '/api/interventi/' },
    { method: 'get',    path: '/api/operai/' },
    { method: 'get',    path: '/api/badge/' },
    { method: 'get',    path: '/api/cantieriDash/' },
    { method: 'post',   path: '/api/cantieri/' },
    { method: 'delete', path: '/api/cantieri/1' },
    { method: 'put',    path: '/api/cantieri/1' },
    { method: 'post',   path: '/api/interventi/' },
    { method: 'delete', path: '/api/interventi/1' },
  ];

  protectedEndpoints.forEach(({ method, path }) => {
    it(`${method.toUpperCase()} ${path} deve restituire 401 senza Authorization header`, async () => {
      const res = await request(app)[method](path)
        .send({})
        .set('Accept', 'application/json');

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('message');
    });
  });
});
