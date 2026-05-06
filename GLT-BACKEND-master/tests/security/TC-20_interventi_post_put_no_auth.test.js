/**
 * TC-20 — POST /api/interventi/ and PUT /api/interventi/:id without auth middleware
 * File: interventoRoutes.js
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

describe('TC-20 — POST/PUT interventi without authentication', () => {
  it('POST /api/interventi/ deve richiedere autenticazione', async () => {
    const res = await request(app)
      .post('/api/interventi/')
      .send({
        data_inizio: '2024-01-01',
        descrizione: 'Nuovo intervento'
      });

    expect(res.status).toBe(401);
  });

  it('PUT /api/interventi/:id deve richiedere autenticazione', async () => {
    const res = await request(app)
      .put('/api/interventi/1')
      .send({
        descrizione: 'Intervento modificato'
      });

    expect(res.status).toBe(401);
  });

  it('POST con token valido deve essere permesso', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'caposquadra' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        data_inizio: '2024-01-01',
        descrizione: 'Nuovo intervento'
      });

    expect(res.status).not.toBe(401);
  });

  it('PUT con token valido deve essere permesso', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'caposquadra' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .put('/api/interventi/1')
      .set('Authorization', `Bearer ${token}`)
      .send({
        descrizione: 'Intervento modificato'
      });

    expect(res.status).not.toBe(401);
  });
});
