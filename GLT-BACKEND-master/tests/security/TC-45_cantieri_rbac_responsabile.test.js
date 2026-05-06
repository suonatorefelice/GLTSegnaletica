/**
 * TC-45 — RBAC: Cantieri - Solo Responsabile può CRUD
 * File: cantiereRoutes.js
 * Severity: HIGH
 * 
 * Test che verifica che solo il ruolo 'responsabile' possa:
 * - Creare cantieri (POST)
 * - Modificare cantieri (PUT)
 * - Eliminare cantieri (DELETE)
 * 
 * Caposquadra e Operaio NON devono poter accedere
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

describe('TC-45 — RBAC: Cantieri - Solo Responsabile', () => {
  const tokenResponsabile = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCaposquadra = jwt.sign(
    { id: 2, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenOperaio = jwt.sign(
    { id: 3, ruolo: 'operaio' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const cantiereData = {
    nomeCantiere: 'Cantiere Test',
    dataInizio: '2026-04-01',
    dataFine: '2026-05-01',
    cliente: 'Cliente Test',
    luogo: 'Via Roma 1',
    responsabileId: 1
  };

  // ==================== POST (CREATE) ====================
  describe('POST /api/cantieri - Creazione Cantiere', () => {
    it('responsabile DEVE poter creare un cantiere', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1, affectedRows: 1 }]);

      const res = await request(app)
        .post('/api/cantieri')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(cantiereData);

      expect(res.status).toBe(201);
      expect(res.body.message).toContain('successo');
    });

    it('caposquadra NON deve poter creare un cantiere', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1, affectedRows: 1 }]);

      const res = await request(app)
        .post('/api/cantieri')
        .set('Authorization', `Bearer ${tokenCaposquadra}`)
        .send(cantiereData);

      expect([401, 403]).toContain(res.status);
    });

    it('operaio NON deve poter creare un cantiere', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1, affectedRows: 1 }]);

      const res = await request(app)
        .post('/api/cantieri')
        .set('Authorization', `Bearer ${tokenOperaio}`)
        .send(cantiereData);

      expect([401, 403]).toContain(res.status);
    });

    it('richiedere POST senza autenticazione deve restituire 401', async () => {
      const res = await request(app)
        .post('/api/cantieri')
        .send(cantiereData);

      expect(res.status).toBe(401);
    });
  });

  // ==================== PUT (UPDATE) ====================
  describe('PUT /api/cantieri/:id - Modifica Cantiere', () => {
    it('responsabile DEVE poter modificare un cantiere', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(cantiereData);

      expect(res.status).toBe(200);
    });

    it('caposquadra NON deve poter modificare un cantiere', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenCaposquadra}`)
        .send(cantiereData);

      expect([401, 403]).toContain(res.status);
    });

    it('operaio NON deve poter modificare un cantiere', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenOperaio}`)
        .send(cantiereData);

      expect([401, 403]).toContain(res.status);
    });

    it('richiedere PUT senza autenticazione deve restituire 401', async () => {
      const res = await request(app)
        .put('/api/cantieri/1')
        .send(cantiereData);

      expect(res.status).toBe(401);
    });
  });

  // ==================== DELETE ====================
  describe('DELETE /api/cantieri/:id - Eliminazione Cantiere', () => {
    it('responsabile DEVE poter eliminare un cantiere', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
    });

    it('caposquadra NON deve poter eliminare un cantiere', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenCaposquadra}`);

      expect([401, 403]).toContain(res.status);
    });

    it('operaio NON deve poter eliminare un cantiere', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });

    it('richiedere DELETE senza autenticazione deve restituire 401', async () => {
      const res = await request(app)
        .delete('/api/cantieri/1');

      expect(res.status).toBe(401);
    });
  });

  // ==================== GET READ-ONLY ====================
  describe('GET /api/cantieri/:id - Lettura Cantiere', () => {
    it('responsabile DEVE poter leggere un cantiere', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 1, nome: 'Cantiere Test', Responsabile: 1 }],
        [{ ID: 1, descrizione: 'Intervento' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
    });

    it('caposquadra NON deve poter leggere un cantiere specifico', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 1, nome: 'Cantiere Test', Responsabile: 1 }],
        [{ ID: 1, descrizione: 'Intervento' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenCaposquadra}`);

      expect([401, 403]).toContain(res.status);
    });

    it('operaio NON deve poter leggere un cantiere specifico', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 1, nome: 'Cantiere Test', Responsabile: 1 }],
        [{ ID: 1, descrizione: 'Intervento' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });
  });
});
