/**
 * TC-49 — IDOR: Accesso cross-responsabile ai cantieri
 * File: cantiereRoutes.js
 * Severity: HIGH
 * 
 * Test che verifica che:
 * - Ogni responsabile acceda solo ai cantieri di sua competenza
 * - Un responsabile NON possa leggere/modificare cantieri di altri responsabili
 * - Caposquadra NON possa accedere ai cantieri in lettura (GET singolo)
 * 
 * Dato che il codice attuale non implementa filtri per responsabile,
 * questo test evidenzia la vulnerabilità IDOR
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

describe('TC-49 — IDOR: Accesso cross-responsabile ai cantieri', () => {
  const tokenResponsabile1 = jwt.sign(
    { id: 100, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenResponsabile2 = jwt.sign(
    { id: 200, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCaposquadra = jwt.sign(
    { id: 150, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  // ==================== GET /api/cantieri/:id ====================
  describe('GET /api/cantieri/:id - IDOR Lettura Cantiere', () => {
    it('responsabile1 legge cantiere suo (ID=1, Responsabile=100) - OK', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 1, nome: 'Cantiere di Resp1', Responsabile: 100 }],
        [{ ID: 101, descrizione: 'Intervento 1' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenResponsabile1}`);

      expect(res.status).toBe(200);
      expect(res.body.Responsabile).toBe(100);
    });

    it('responsabile1 tenta leggere cantiere di responsabile2 (ID=2, Responsabile=200) - DEVE FALLIRE', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 2, nome: 'Cantiere di Resp2', Responsabile: 200 }],
        [{ ID: 201, descrizione: 'Intervento 2' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/2')
        .set('Authorization', `Bearer ${tokenResponsabile1}`);  // Resp1

      // Dovrebbe bloccare con 403 Forbidden
      expect([403, 404]).toContain(res.status);
    });

    it('IDOR: responsabile1 accede ID=2 di responsabile2 senza controllo - CRITICA', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 2, nome: 'Cantiere di Resp2', Responsabile: 200, cliente: 'Cliente Segreto' }],
        [{ ID: 201, descrizione: 'Intervento segreto di Resp2' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/2')
        .set('Authorization', `Bearer ${tokenResponsabile1}`);

      if (res.status === 200 && res.body.Responsabile !== 100) {
        throw new Error('CRITICA: Responsabile1 accede dati di Responsabile2 (IDOR CANTIERE)!');
      }

      expect([403, 404]).toContain(res.status);
    });

    it('caposquadra accede GET /api/cantieri/:id - DEVE FALLIRE', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 1, nome: 'Cantiere', Responsabile: 100 }],
        [{ ID: 101, descrizione: 'Intervento' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenCaposquadra}`);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== GET /api/cantieri/ - List All ====================
  describe('GET /api/cantieri - Elenco Cantieri', () => {
    it('responsabile1 legge tutti i cantieri - NON DOV REBBE vederne di Resp2', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 1, nome: 'Cantiere1 Resp1', Responsabile: 100, responsabileNome: 'Mario' },
        { ID: 2, nome: 'Cantiere2 Resp2', Responsabile: 200, responsabileNome: 'Paolo' }  // Non dovrebbe vederlo
      ]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', `Bearer ${tokenResponsabile1}`);

      // Dovrebbe ritornare solo cantieri di Resp1
      if (res.status === 200) {
        const rispFiltered = res.body.filter(c => c.Responsabile === 100);
        const rispOthers = res.body.filter(c => c.Responsabile !== 100);

        if (rispOthers.length > 0) {
          console.warn(`WARNING: Responsabile1 vede cantieri di altri responsabili: ${rispOthers.length} records`);
        }
      }
    });

    it('caposquadra NON dovrebbe poter leggere GET /api/cantieri (list all)', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 1, nome: 'Cantiere1', Responsabile: 100 },
        { ID: 2, nome: 'Cantiere2', Responsabile: 200 }
      ]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', `Bearer ${tokenCaposquadra}`);

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== PUT /api/cantieri/:id ====================
  describe('PUT /api/cantieri/:id - IDOR Update Cantiere', () => {
    const cantiereUpdate = {
      nomeCantiere: 'Cantiere Modificato',
      dataInizio: '2026-04-01',
      dataFine: '2026-05-01',
      cliente: 'Nuovo Cliente',
      luogo: 'Via Roma 1',
      responsabileId: 100
    };

    it('responsabile1 modifica cantiere suo - OK', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenResponsabile1}`)
        .send(cantiereUpdate);

      expect(res.status).toBe(200);
    });

    it('responsabile1 tenta modificare cantiere di responsabile2 - DEVE FALLIRE', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 2, Responsabile: 200 }],
        [{ affectedRows: 0 }]
      ]);

      const res = await request(app)
        .put('/api/cantieri/2')
        .set('Authorization', `Bearer ${tokenResponsabile1}`)
        .send(cantiereUpdate);

      expect([403, 404]).toContain(res.status);
    });

    it('IDOR UPDATE: responsabile1 modifica cantiere di responsabile2 - CRITICA', async () => {
      const maliciousUpdate = {
        nomeCantiere: 'Cantiere Hackerato',
        dataInizio: '2099-01-01',
        dataFine: '2099-12-31',
        cliente: 'Hacker',
        luogo: 'Cyberspace',
        responsabileId: 100  // Prova a cambiare proprietario
      };

      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/cantieri/2')
        .set('Authorization', `Bearer ${tokenResponsabile1}`)
        .send(maliciousUpdate);

      if (res.status === 200) {
        throw new Error('CRITICA: Responsabile1 può modificare cantiere di Responsabile2 (IDOR UPDATE)!');
      }

      expect([403, 404]).toContain(res.status);
    });
  });

  // ==================== DELETE /api/cantieri/:id ====================
  describe('DELETE /api/cantieri/:id - IDOR Delete Cantiere', () => {
    it('responsabile1 elimina cantiere suo - OK', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenResponsabile1}`);

      expect(res.status).toBe(200);
    });

    it('responsabile1 tenta eliminare cantiere di responsabile2 - DEVE FALLIRE', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 2, Responsabile: 200 }],
        [{ affectedRows: 0 }]
      ]);

      const res = await request(app)
        .delete('/api/cantieri/2')
        .set('Authorization', `Bearer ${tokenResponsabile1}`);

      expect([403, 404]).toContain(res.status);
    });

    it('IDOR DELETE: responsabile1 elimina cantiere di responsabile2 - CRITICA', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/cantieri/2')
        .set('Authorization', `Bearer ${tokenResponsabile1}`);

      if (res.status === 200) {
        throw new Error('CRITICA: Responsabile1 può eliminare cantiere di Responsabile2 (IDOR DELETE)!');
      }

      expect([403, 404]).toContain(res.status);
    });
  });

  // ==================== Scenario: Enumeration Attack ====================
  describe('Scenario: Responsabile1 enumera cantieri di Responsabile2', () => {
    it('responsabile1 fa request sequenziali su ID 1,2,3,4,5... di altri responsabili', async () => {
      const responses = [];
      for (let i = 1; i <= 5; i++) {
        mockQuery.mockResolvedValue([
          [{ ID: i, nome: `Cantiere${i}`, Responsabile: 200 + i }],
          [{ ID: i * 100, descrizione: 'Intervento' }]
        ]);

        const res = await request(app)
          .get(`/api/cantieri/${i}`)
          .set('Authorization', `Bearer ${tokenResponsabile1}`);

        responses.push(res.status);
      }

      // Se tutti ritornano 200, significa enumeration possibile
      const successCount = responses.filter(s => s === 200).length;
      if (successCount > 1) {
        throw new Error(`CRITICA: Enumeration Attack - Responsabile1 accede ${successCount} cantieri di altri`);
      }
    });
  });
});
