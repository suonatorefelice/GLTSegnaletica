/**
 * TC-16 — Password hash exposed in login response
 * File: loginRoutes.js:27-37 e :55-65
 * Severity: CRITICAL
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

describe('TC-16 — Password hash exposure in login response', () => {
  it('non deve includere password_hash nella risposta di login per responsabile', async () => {
    mockQuery.mockResolvedValue([[{
      id_responsabile: 1,
      nome_utente: 'admin',
      password_hash: 'bcrypt_hash_should_not_be_exposed',
      ruolo: 'responsabile'
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'admin', password: 'test123' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('user');
    expect(res.body.user).not.toHaveProperty('password_hash');
    expect(res.body).not.toHaveProperty('password_hash');
  });

  it('non deve includere password_hash nella risposta di login per operaio', async () => {
    mockQuery.mockResolvedValue([[{
      id_operaio: 1,
      nome_utente: 'operaio1',
      password_hash: 'bcrypt_hash_should_not_be_exposed',
      ruolo: 'operaio'
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'operaio1', password: 'test123' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('user');
    expect(res.body.user).not.toHaveProperty('password_hash');
    expect(res.body).not.toHaveProperty('password_hash');
  });

  it('deve includere solo campi sicuri nella risposta: id, nome_utente, ruolo', async () => {
    mockQuery.mockResolvedValue([[{
      id_responsabile: 1,
      nome_utente: 'admin',
      password_hash: 'secret_hash',
      ruolo: 'responsabile'
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'admin', password: 'test123' });

    expect(res.status).toBe(200);
    expect(res.body.user).toHaveProperty('id_responsabile');
    expect(res.body.user).toHaveProperty('nome_utente');
    expect(res.body.user).toHaveProperty('ruolo');
    expect(Object.keys(res.body.user)).toEqual(
      expect.not.arrayContaining(['password_hash', 'password'])
    );
  });
});
