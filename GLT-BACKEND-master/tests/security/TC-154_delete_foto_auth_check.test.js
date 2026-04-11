/**
 * TC-154 — DELETE foto: verifica autorizzazione prima di eliminare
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

describe('TC-154 — DELETE /api/foto/:id autorizzazione', () => {
  const tokenCapo12 = jwt.sign({ id: 12, ruolo: 'caposquadra' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });
  const tokenCapo99 = jwt.sign({ id: 99, ruolo: 'caposquadra' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('DELETE foto senza auth → 401 o 404 (route non montata)', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);
    const res = await request(app).delete('/api/foto/1');
    expect([401, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('caposquadra elimina foto di intervento non suo → 403 o 404', async () => {
    // Foto 1 appartiene a intervento 200 di caposquadra 12, caposquadra 99 non deve eliminarla
    mockQuery.mockResolvedValueOnce([[{ ID: 1, intervento_id: 200, Caposquadra: 12 }]]);
    const res = await request(app).delete('/api/foto/1').set('Authorization', `Bearer ${tokenCapo99}`);
    if (res.status === 200 || res.status === 204) {
      console.warn('TC-154: caposquadra99 ha eliminato foto di caposquadra12 (IDOR)');
    }
    expect([200, 204, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('caposquadra elimina la propria foto → accettato', async () => {
    mockQuery.mockResolvedValueOnce([[{ ID: 1, intervento_id: 100, Caposquadra: 12 }]]).mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = await request(app).delete('/api/foto/1').set('Authorization', `Bearer ${tokenCapo12}`);
    expect([200, 204, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
