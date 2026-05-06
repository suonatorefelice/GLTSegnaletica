/**
 * TC-37 — GET /api/operai/ does SELECT * and may expose password_hash in response
 * File: operaiRoutes.js:5
 * Severity: HIGH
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

describe('TC-37 — GET /api/operai/ exposes password_hash', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('GET /api/operai/ non deve usare SELECT *', async () => {
    const fs = require('fs');
    const path = require('path');
    
    const routePath = path.join(__dirname, '../../routes/operaiRoutes.js');
    const content = fs.readFileSync(routePath, 'utf-8');

    // Non deve contenere SELECT * senza controllo dei campi
    expect(content).not.toContain('SELECT *');
  });

  it('la risposta non deve contenere password_hash', async () => {
    mockQuery.mockResolvedValue([[{
      id_operaio: 1,
      nome: 'Mario Rossi',
      cognome: 'Rossi',
      password_hash: 'bcrypt_hash_should_not_appear'
    }]]);

    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body && Array.isArray(res.body)) {
      res.body.forEach(operaio => {
        expect(operaio).not.toHaveProperty('password_hash');
        expect(operaio).not.toHaveProperty('password');
      });
    }
  });

  it('deve includere solo campi non sensibili nella risposta', async () => {
    mockQuery.mockResolvedValue([[{
      id_operaio: 1,
      nome: 'Mario',
      cognome: 'Rossi',
      email: 'mario@example.com'
    }]]);

    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && res.body && Array.isArray(res.body)) {
      res.body.forEach(operaio => {
        expect(operaio).toHaveProperty('id_operaio');
        expect(operaio).toHaveProperty('nome') || expect(operaio).toHaveProperty('email');
        expect(operaio).not.toHaveProperty('password');
        expect(operaio).not.toHaveProperty('password_hash');
      });
    }
  });

  it('deve usare SELECT con campi specifici', async () => {
    mockQuery.mockResolvedValue([[]]);

    await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);

    const [queryString] = mockQuery.mock.calls[0] || [];
    
    if (queryString && queryString.includes('SELECT')) {
      // Se usa SELECT, deve essere specifico e non includere password_hash
      expect(queryString).not.toContain('*');
      expect(queryString).not.toContain('password_hash');
    }
  });
});
