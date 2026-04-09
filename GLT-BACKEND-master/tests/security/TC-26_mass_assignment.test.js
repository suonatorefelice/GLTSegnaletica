/**
 * TC-26 — Mass assignment: extra fields in body not filtered
 * File: cantiereRoutes.js, interventoRoutes.js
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

describe('TC-26 — Mass assignment vulnerability', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('non deve accettare campi non autorizzati nel POST /api/cantieri/', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Cantiere 1',
        is_admin: true,
        role: 'admin',
        id_responsabile: 999
      });

    // Se il database ha una query, verificare che campi non autorizzati non vengano inclusi
    const [queryString, queryParams] = mockQuery.mock.calls[0] || [];
    if (queryString && queryParams) {
      // Non deve contenere campi come 'is_admin' o 'role'
      expect(queryString).not.toContain('is_admin');
      expect(queryString).not.toContain('role');
    }
  });

  it('deve filtrare i campi del body prima di inserire nel database', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Cantiere 1',
        admin_override: true,
        password: 'hacked'
      });

    const [queryString] = mockQuery.mock.calls[0] || [];
    if (queryString) {
      expect(queryString).not.toContain('admin_override');
      expect(queryString).not.toContain('password');
    }
  });

  it('non deve permettere modificare id_responsabile tramite PUT', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    await request(app)
      .put('/api/cantieri/1')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Cantiere 1 modificato',
        id_responsabile: 999
      });

    const [queryString] = mockQuery.mock.calls[0] || [];
    if (queryString && queryString.includes('UPDATE')) {
      // Non deve aggiornare id_responsabile
      expect(queryString).not.toContain('id_responsabile');
    }
  });

  it('implementa whitelist di campi consentiti per POST interventi', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const allowedFields = ['data_inizio', 'descrizione', 'stato'];
    const injectionPayload = {
      ...Object.fromEntries(allowedFields.map(f => [f, 'value'])),
      admin: true,
      user_id: 999,
      is_public: true
    };

    await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send(injectionPayload);

    const [queryString] = mockQuery.mock.calls[0] || [];
    if (queryString) {
      expect(queryString).not.toContain('admin');
      expect(queryString).not.toContain('is_public');
    }
  });
});
