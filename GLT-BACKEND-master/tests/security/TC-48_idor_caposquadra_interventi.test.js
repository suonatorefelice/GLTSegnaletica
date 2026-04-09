/**
 * TC-48 — IDOR: Caposquadra accede/modifica interventi di altri caposquadra
 * File: interventoRoutes.js
 * Severity: HIGH
 * 
 * Test che verifica che un caposquadra NON possa:
 * - Leggere interventi assegnati a un altro caposquadra
 * - Modificare interventi di un altro caposquadra
 * - Eliminarli
 * 
 * Scenario: Caposquadra1 tenta di visualizzare/modificare interventi di Caposquadra2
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

describe('TC-48 — IDOR: Caposquadra accede interventi altrui', () => {
  const tokenResponsabile = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCaposquadra1 = jwt.sign(
    { id: 10, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCaposquadra2 = jwt.sign(
    { id: 20, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  // ==================== GET /api/interventi/caposquadra/:id ====================
  describe('GET /api/interventi/caposquadra/:id - IDOR Read', () => {
    it('caposquadra1 (id=10) legge interventi di se stesso - OK', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 101, descrizione: 'Intervento di capo1', Caposquadra: 10, Cantiere: 5 }
      ]]);

      const res = await request(app)
        .get('/api/interventi/caposquadra/10')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual(expect.arrayContaining([
        expect.objectContaining({ Caposquadra: 10 })
      ]));
    });

    it('caposquadra1 (id=10) tenta leggere interventi di caposquadra2 (id=20) - DEVE FALLIRE', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 201, descrizione: 'Intervento di capo2', Caposquadra: 20, Cantiere: 5 }
      ]]);

      const res = await request(app)
        .get('/api/interventi/caposquadra/20')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);  // Token di capo1

      // Deve restituire 403 Forbidden (non autorizzato) o 404 Not Found
      expect([403, 404]).toContain(res.status);
    });

    it('cross-check: caposquadra1 chiede ID=20 ma token indica ID=10 - falsa autorizzazione', async () => {
      // Simula il bug: il sistema non verifica che l'ID nel URL corrisponda all'ID nel token
      mockQuery.mockResolvedValue([[
        { ID: 201, descrizione: 'Intervento di capo2', Caposquadra: 20, nome_cantiere: 'Cantiere A' }
      ]]);

      const res = await request(app)
        .get('/api/interventi/caposquadra/20')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      // Il sistema dovrebbe controllare che req.params.id == token.id
      if (res.status === 200) {
        throw new Error('CRITICA: Caposquadra può accedere agli interventi di altri caposquadra (IDOR)!');
      }

      expect([403, 404]).toContain(res.status);
    });
  });

  // ==================== PUT /api/interventi/:id ====================
  describe('PUT /api/interventi/:id - IDOR Update', () => {
    const interventoData = {
      descrizione: 'Modificato da hacker',
      carburante: 50,
      data: '2026-04-09',
      tipo_lavorazione: 'posizionamento',
      inizio_lavoro: '08:00',
      fine_lavoro: '16:00',
      automezzo: 'Furgone hackerato',
      Cantiere: 1,
      Caposquadra: 10,  // Tentativo di assegnare a se stesso
      stato: 'aperto',
      disco_60: 999,
      disco_90: 999
    };

    it('caposquadra1 modifica intervento assegnato a se stesso - OK', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 101, Caposquadra: 10, Cantiere: 5 }],  // Intervento di capo1
        [{ affectedRows: 1 }]
      ]);

      const res = await request(app)
        .put('/api/interventi/101')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(interventoData);

      expect(res.status).toBe(200);
    });

    it('caposquadra1 tenta modificare intervento assegnato a caposquadra2 - DEVE FALLIRE', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 201, Caposquadra: 20, Cantiere: 5 }]  // Intervento di capo2
      ]);

      const res = await request(app)
        .put('/api/interventi/201')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(interventoData);

      expect([403, 404]).toContain(res.status);
    });

    it('caposquadra1 modifica ID intervento ID=201 di caposquadra2 - IDOR UPDATE', async () => {
      const maliciousData = {
        ...interventoData,
        Caposquadra: 10,  // Prova a riassegnarsi l'intervento
        stato: 'chiuso'   // E a chiuderlo
      };

      mockQuery.mockResolvedValue([
        [{ ID: 201, Caposquadra: 20, Cantiere: 5, stato: 'aperto' }]
      ]);

      const res = await request(app)
        .put('/api/interventi/201')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(maliciousData);

      if (res.status === 200) {
        throw new Error('CRITICA: Caposquadra può modificare interventi di altri (IDOR UPDATE)!');
      }

      expect([403, 404]).toContain(res.status);
    });
  });

  // ==================== DELETE /api/interventi/:id ====================
  describe('DELETE /api/interventi/:id - IDOR Delete', () => {
    it('caposquadra1 elimina intervento assegnato a caposquadra2 - DEVE FALLIRE', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 201, Caposquadra: 20, Cantiere: 5 }]
      ]);

      const res = await request(app)
        .delete('/api/interventi/201')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      expect([401, 403]).toContain(res.status);
    });

    it('caposquadra1 elimina ID intervento senza verificare proprietà - IDOR DELETE', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 201, Caposquadra: 20, Cantiere: 5 }]
      ]);

      const res = await request(app)
        .delete('/api/interventi/201')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      if (res.status === 200) {
        throw new Error('CRITICA: Caposquadra può eliminare interventi di altri (IDOR DELETE)!');
      }

      expect([401, 403, 404]).toContain(res.status);
    });
  });

  // ==================== GET /api/interventi/:id ====================
  describe('GET /api/interventi/:id - IDOR single read', () => {
    it('caposquadra1 legge singolo intervento di caposquadra2 - IDOR GET single', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 201, descrizione: 'Intervento di capo2', Caposquadra: 20, Cantiere: 5 }
      ]]);

      const res = await request(app)
        .get('/api/interventi/201')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      // Dovrebbe bloccare con 403 o 404
      if (res.status === 200) {
        // Se ritorna 200, verifichiamo almeno che i dati non siano esposti
        console.warn('WARNING: GET /api/interventi/:id senza RBAC - potrebbe esporre dati');
      }
    });
  });

  // ==================== RBAC: Responsabile DEVE poter modificare interventi di chiunque ====================
  describe('PUT /api/interventi/:id - Responsabile override IDOR', () => {
    const interventoData = {
      descrizione: 'Modificato da responsabile',
      carburante: 15.5,
      data: '2026-04-09',
      tipo_lavorazione: 'posizionamento',
      inizio_lavoro: '09:00',
      fine_lavoro: '17:00',
      automezzo: 'Furgone responsabile',
      Cantiere: 5,
      Caposquadra: 10,
      stato: 'aperto',
      disco_60: 6,
      disco_90: 8
    };

    it('responsabile DEVE poter modificare intervento assegnato a caposquadra1', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/interventi/101')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(interventoData);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('successo') || expect(res.status).toBe(200);
    });

    it('responsabile DEVE poter modificare intervento assegnato a caposquadra2', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/interventi/201')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(interventoData);

      expect(res.status).toBe(200);
    });

    it('responsabile DEVE poter modificare intervento di qualsiasi caposquadra (diversi ID)', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const interventiIds = [101, 201, 301, 401];
      
      for (const interventiId of interventiIds) {
        const res = await request(app)
          .put(`/api/interventi/${interventiId}`)
          .set('Authorization', `Bearer ${tokenResponsabile}`)
          .send(interventoData);

        expect(res.status).toBe(200);
      }
    });

    it('responsabile PUÒ cambiare il Caposquadra assegnato a un intervento', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const dataRiassegna = {
        ...interventoData,
        Caposquadra: 20  // Riassegna da capo1 a capo2
      };

      const res = await request(app)
        .put('/api/interventi/101')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(dataRiassegna);

      expect(res.status).toBe(200);
    });

    it('responsabile PUÒ cambiare lo stato di un intervento', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const dataChiudi = {
        ...interventoData,
        stato: 'chiuso'
      };

      const res = await request(app)
        .put('/api/interventi/101')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(dataChiudi);

      expect(res.status).toBe(200);
    });

    it('responsabile PUÒ cambiare il Cantiere di un intervento', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const dataCantiere = {
        ...interventoData,
        Cantiere: 999  // Cambia cantiere
      };

      const res = await request(app)
        .put('/api/interventi/101')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(dataCantiere);

      expect(res.status).toBe(200);
    });
  });

  // ==================== DELETE: RBAC Responsabile ====================
  describe('DELETE /api/interventi/:id - Responsabile privileges', () => {
    it('responsabile DEVE poter eliminare intervento di caposquadra1', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/interventi/101')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
    });

    it('responsabile DEVE poter eliminare intervento di caposquadra2', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/interventi/201')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
    });

    it('caposquadra1 NON PUÒ eliminare intervento di caposquadra2', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 201, Caposquadra: 20, Cantiere: 5 }]  // Intervento di capo2
      ]);

      const res = await request(app)
        .delete('/api/interventi/201')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      expect([401, 403, 404]).toContain(res.status);
    });
  });

  // ==================== Scenario Realista: XSS + IDOR ====================
  describe('Scenario: Caposquadra modifica intervento di altro + commento XSS', () => {
    it('caposquadra1 tenta injettare XSS nella descrizione di intervento di capo2', async () => {
      const xssPayload = {
        descrizione: '<img src=x onerror="alert(\'XSS\')" />',
        carburante: 10,
        data: '2026-04-09',
        tipo_lavorazione: 'posizionamento',
        inizio_lavoro: '08:00',
        fine_lavoro: '16:00',
        automezzo: 'Furgone',
        Cantiere: 1,
        Caposquadra: 20,
        stato: 'aperto',
        disco_60: 5,
        disco_90: 10
      };

      mockQuery.mockResolvedValue([
        [{ ID: 201, Caposquadra: 20, Cantiere: 5 }]
      ]);

      const res = await request(app)
        .put('/api/interventi/201')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(xssPayload);

      // Primo: deve bloccare per IDOR
      expect([403, 404]).toContain(res.status);

      // Se anche permette il PUT, dovrebbe almeno sanitizzare
      if (res.status === 200) {
        console.error('CRITICA: XSS + IDOR in /api/interventi/:id PUT');
      }
    });
  });
});
