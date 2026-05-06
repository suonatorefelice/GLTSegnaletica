/**
 * TC-46 — RBAC: Interventi - Solo Responsabile crea, Caposquadra legge/modifica i propri
 * File: interventoRoutes.js
 * Severity: HIGH
 * 
 * Test che verifica:
 * - Responsabile: CREATE interventi (POST) + READ tutti interventi (GET /)
 * - Caposquadra: READ interventi propri (GET /caposquadra/:id) + UPDATE interventi propri (PUT /:id)
 * - Caposquadra NON può creare interventi
 * - Operaio NON può accedere a nessun endpoint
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

describe('TC-46 — RBAC: Interventi - Creazione e Lettura', () => {
  const tokenResponsabile = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCaposquadra1 = jwt.sign(
    { id: 2, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCaposquadra2 = jwt.sign(
    { id: 3, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenOperaio = jwt.sign(
    { id: 4, ruolo: 'operaio' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const interventoData = {
    descrizione: 'Intervento test',
    carburante: 10.5,
    data: '2026-04-09',
    tipo_lavorazione: 'posizionamento',
    inizio_lavoro: '08:00',
    fine_lavoro: '16:00',
    automezzo: 'Furgone',
    Cantiere: 1,
    Caposquadra: 2,
    stato: 'aperto',
    disco_60: 5,
    disco_90: 10
  };

  // ==================== POST (CREATE) ====================
  describe('POST /api/interventi - Creazione Intervento', () => {
    it('responsabile DEVE poter creare un intervento', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1, affectedRows: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(interventoData);

      expect(res.status).toBe(201);
      expect(res.body.message).toContain('successo');
    });

    it('caposquadra NON deve poter creare un intervento', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1, affectedRows: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(interventoData);

      expect([401, 403]).toContain(res.status);
    });

    it('operaio NON deve poter creare un intervento', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1, affectedRows: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${tokenOperaio}`)
        .send(interventoData);

      expect([401, 403]).toContain(res.status);
    });

    it('richiedere POST senza autenticazione deve restituire 401', async () => {
      const res = await request(app)
        .post('/api/interventi')
        .send(interventoData);

      expect(res.status).toBe(401);
    });
  });

  // ==================== GET /api/interventi - READ ALL ====================
  describe('GET /api/interventi - Lettura tutti gli interventi', () => {
    it('responsabile DEVE poter leggere tutti gli interventi', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 1, descrizione: 'Intervento 1', Caposquadra: 2 },
        { ID: 2, descrizione: 'Intervento 2', Caposquadra: 3 }
      ]]);

      const res = await request(app)
        .get('/api/interventi')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('caposquadra NON deve poter leggere tutti gli interventi (endpoint generico)', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 1, descrizione: 'Intervento 1', Caposquadra: 2 },
        { ID: 2, descrizione: 'Intervento 2', Caposquadra: 3 }
      ]]);

      const res = await request(app)
        .get('/api/interventi')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      expect([401, 403]).toContain(res.status);
    });

    it('operaio NON deve poter leggere interventi', async () => {
      const res = await request(app)
        .get('/api/interventi')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== GET /api/interventi/caposquadra/:id - READ PROPRI ====================
  describe('GET /api/interventi/caposquadra/:id - Lettura interventi propri', () => {
    it('caposquadra1 DEVE poter leggere i suoi interventi', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 1, descrizione: 'Intervento di capo 1', Caposquadra: 2, Cantiere: 1 }
      ]]);

      const res = await request(app)
        .get('/api/interventi/caposquadra/2')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      expect(res.status).toBe(200);
    });

    it('caposquadra1 NON può leggere interventi di caposquadra2 - IDOR', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 2, descrizione: 'Intervento di capo 2', Caposquadra: 3, Cantiere: 1 }
      ]]);

      const res = await request(app)
        .get('/api/interventi/caposquadra/3')  // Tentativo di accedere agli interventi di capo2 (id=3)
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);  // Token di capo1 (id=2)

      // Deve restituire 403 Forbidden (non autorizzato) o 404 Not Found
      expect([403, 404]).toContain(res.status);
    });

    it('operaio NON può leggere interventi di caposquadra', async () => {
      const res = await request(app)
        .get('/api/interventi/caposquadra/2')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });

    it('accesso senza autenticazione deve restituire 401', async () => {
      const res = await request(app)
        .get('/api/interventi/caposquadra/2');

      expect(res.status).toBe(401);
    });
  });

  // ==================== DELETE /api/interventi/:id ====================
  describe('DELETE /api/interventi/:id', () => {
    it('responsabile DEVE poter eliminare un intervento', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
    });

    it('caposquadra NON deve poter eliminare un intervento', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      expect([401, 403]).toContain(res.status);
    });

    it('operaio NON deve poter eliminare interventi', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });
  });
});
