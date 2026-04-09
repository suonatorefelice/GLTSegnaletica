/**
 * TC-50 — Accesso Non Autorizzato: Operaio accede a risorse protette
 * File: tutti i route
 * Severity: HIGH
 * 
 * Test che verifica che l'utente con ruolo 'operaio' NON possa accedere a:
 * - Cantieri (GET, POST, PUT, DELETE)
 * - Interventi (POST, PUT, DELETE)
 * - Dashboard
 * 
 * L'operaio dovrebbe avere accesso ristretto o nullo al backend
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

describe('TC-50 — Operaio accede a risorse protette', () => {
  const tokenOperaio = jwt.sign(
    { id: 50, ruolo: 'operaio' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenResponsabile = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const cantiereData = {
    nomeCantiere: 'Test',
    dataInizio: '2026-04-01',
    dataFine: '2026-05-01',
    cliente: 'Test',
    luogo: 'Via Roma',
    responsabileId: 1
  };

  const interventoData = {
    descrizione: 'Test',
    carburante: 10,
    data: '2026-04-09',
    tipo_lavorazione: 'test',
    Cantiere: 1,
    Caposquadra: 2,
    stato: 'aperto'
  };

  // ==================== GET - Cantieri ====================
  describe('GET /api/cantieri - Operaio', () => {
    it('operaio NON deve leggere lista cantieri', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });

    it('operaio NON deve leggere cantiere singolo', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 1, nome: 'Cantiere' }],
        [{ ID: 1, descrizione: 'Intervento' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== POST - Cantieri ====================
  describe('POST /api/cantieri - Operaio', () => {
    it('operaio NON deve creare cantieri', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/cantieri')
        .set('Authorization', `Bearer ${tokenOperaio}`)
        .send(cantiereData);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== PUT - Cantieri ====================
  describe('PUT /api/cantieri/:id - Operaio', () => {
    it('operaio NON deve modificare cantieri', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenOperaio}`)
        .send(cantiereData);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== DELETE - Cantieri ====================
  describe('DELETE /api/cantieri/:id - Operaio', () => {
    it('operaio NON deve eliminare cantieri', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== GET - Interventi ====================
  describe('GET /api/interventi - Operaio', () => {
    it('operaio NON deve leggere lista interventi globale', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, descrizione: 'Intervento' }]]);

      const res = await request(app)
        .get('/api/interventi')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });

    it('operaio NON deve leggere intervento singolo', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, descrizione: 'Intervento', Caposquadra: 2 }]]);

      const res = await request(app)
        .get('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== POST - Interventi ====================
  describe('POST /api/interventi - Operaio', () => {
    it('operaio NON deve creare interventi', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${tokenOperaio}`)
        .send(interventoData);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== PUT - Interventi ====================
  describe('PUT /api/interventi/:id - Operaio', () => {
    it('operaio NON deve modificare interventi', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenOperaio}`)
        .send(interventoData);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== DELETE - Interventi ====================
  describe('DELETE /api/interventi/:id - Operaio', () => {
    it('operaio NON deve eliminare interventi', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenOperaio}`);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== Responsabile - Baseline ====================
  describe('Responsabile - Baseline (dovrebbe avere accesso)', () => {
    it('responsabile DEVE poter leggere lista cantieri', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
    });

    it('responsabile DEVE poter creare interventi', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(interventoData);

      expect(res.status).toBe(201);
    });
  });

  // ==================== Operaio - No Access Scenario ====================
  describe('Operaio - Comprehensive Lockdown', () => {
    const criticality = [];

    it('operaio tenta accedere a 10 endpoint diversi - tutti devono fallire', async () => {
      const endpoints = [
        { method: 'get', path: '/api/cantieri', data: null },
        { method: 'get', path: '/api/cantieri/1', data: null },
        { method: 'post', path: '/api/cantieri', data: cantiereData },
        { method: 'put', path: '/api/cantieri/1', data: cantiereData },
        { method: 'delete', path: '/api/cantieri/1', data: null },
        { method: 'get', path: '/api/interventi', data: null },
        { method: 'get', path: '/api/interventi/1', data: null },
        { method: 'post', path: '/api/interventi', data: interventoData },
        { method: 'put', path: '/api/interventi/1', data: interventoData },
        { method: 'delete', path: '/api/interventi/1', data: null }
      ];

      for (const ep of endpoints) {
        mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

        let req = request(app)[ep.method](ep.path)
          .set('Authorization', `Bearer ${tokenOperaio}`);

        if (ep.data) {
          req = req.send(ep.data);
        }

        const res = await req;

        if (![401, 403].includes(res.status)) {
          criticality.push({
            endpoint: `${ep.method.toUpperCase()} ${ep.path}`,
            status: res.status,
            error: 'Operaio accessed protected endpoint'
          });
        }
      }

      if (criticality.length > 0) {
        console.error('CRITICA: Operaio accede endpoint protetti');
        criticality.forEach(c => console.error(`  - ${c.endpoint}: ${c.status}`));
      }

      expect(criticality).toHaveLength(0);
    });
  });
});
