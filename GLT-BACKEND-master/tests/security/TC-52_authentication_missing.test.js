/**
 * TC-52 — Autenticazione Mancante: Endpoint accessibili senza token
 * File: tutti i route
 * Severity: CRITICAL
 * 
 * Test che verifica che TUTTI gli endpoint protetti richiedano:
 * - Token valido nel header Authorization
 * - Token con formato corretto (Bearer <token>)
 * - Token non scaduto
 * - Token con payload valido
 * 
 * PROBLEMA NOTO: Molti endpoint in cantiereRoutes.js e interventoRoutes.js
 * non hanno middleware di autenticazione JWT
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

describe('TC-52 — Autenticazione Mancante: Endpoint senza token', () => {
  const validToken = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const expiredToken = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '-1h' }  // Scaduto 1 ora fa
  );

  // ==================== Cantieri - Senza Token ====================
  describe('GET /api/cantieri - Senza Token', () => {
    it('GET /api/cantieri DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri');

      if (res.status === 200) {
        throw new Error('CRITICA: GET /api/cantieri accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });

    it('GET /api/cantieri/:id DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 1, nome: 'Cantiere' }],
        [{ ID: 1, descrizione: 'Intervento' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/1');

      if (res.status === 200) {
        throw new Error('CRITICA: GET /api/cantieri/:id accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });

    it('GET /api/cantieri/search DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere Test' }]]);

      const res = await request(app)
        .get('/api/cantieri/search?q=test');

      if (res.status === 200) {
        throw new Error('CRITICA: GET /api/cantieri/search accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== Cantieri - POST/PUT/DELETE Senza Token ====================
  describe('POST/PUT/DELETE /api/cantieri - Senza Token', () => {
    const cantiereData = {
      nomeCantiere: 'Test',
      dataInizio: '2026-04-01',
      dataFine: '2026-05-01',
      cliente: 'Test',
      luogo: 'Via Roma',
      responsabileId: 1
    };

    it('POST /api/cantieri DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/cantieri')
        .send(cantiereData);

      if (res.status === 201) {
        throw new Error('CRITICA: POST /api/cantieri accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });

    it('PUT /api/cantieri/:id DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/cantieri/1')
        .send(cantiereData);

      if (res.status === 200) {
        throw new Error('CRITICA: PUT /api/cantieri/:id accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });

    it('DELETE /api/cantieri/:id DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/cantieri/1');

      if (res.status === 200) {
        throw new Error('CRITICA: DELETE /api/cantieri/:id accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== Interventi - Senza Token ====================
  describe('GET /api/interventi - Senza Token', () => {
    it('GET /api/interventi DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, descrizione: 'Intervento' }]]);

      const res = await request(app)
        .get('/api/interventi');

      if (res.status === 200) {
        throw new Error('CRITICA: GET /api/interventi accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });

    it('GET /api/interventi/:id DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, descrizione: 'Intervento', Caposquadra: 1 }]]);

      const res = await request(app)
        .get('/api/interventi/1');

      if (res.status === 200) {
        throw new Error('CRITICA: GET /api/interventi/:id accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });

    it('GET /api/interventi/caposquadra/:id DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, descrizione: 'Intervento', Caposquadra: 1 }]]);

      const res = await request(app)
        .get('/api/interventi/caposquadra/1');

      if (res.status === 200) {
        throw new Error('CRITICA: GET /api/interventi/caposquadra/:id accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== Interventi - POST/PUT/DELETE Senza Token ====================
  describe('POST/PUT/DELETE /api/interventi - Senza Token', () => {
    const interventoData = {
      descrizione: 'Test',
      carburante: 10,
      data: '2026-04-09',
      tipo_lavorazione: 'test',
      Cantiere: 1,
      Caposquadra: 1,
      stato: 'aperto'
    };

    it('POST /api/interventi DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .send(interventoData);

      if (res.status === 201) {
        throw new Error('CRITICA: POST /api/interventi accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });

    it('PUT /api/interventi/:id DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/interventi/1')
        .send(interventoData);

      if (res.status === 200) {
        throw new Error('CRITICA: PUT /api/interventi/:id accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });

    it('DELETE /api/interventi/:id DEVE richiedere token', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/interventi/1');

      if (res.status === 200) {
        throw new Error('CRITICA: DELETE /api/interventi/:id accessibile senza token!');
      }

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== Token Malformato ====================
  describe('Token Malformato - Bearer presente', () => {
    it('Authorization sia vuoto - rejecting', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', '');

      expect([401, 403]).toContain(res.status);
    });

    it('Authorization senza "Bearer " - rejecting', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', validToken);  // Token senza "Bearer "

      expect([401, 403]).toContain(res.status);
    });

    it('Authorization con "Bearer " ma token vuoto', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', 'Bearer ');

      expect([401, 403]).toContain(res.status);
    });

    it('Authorization con token non JWT (string casuale)', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', 'Bearer not.a.valid.jwt');

      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== Token Scaduto ====================
  describe('Token Scaduto', () => {
    it('GET /api/cantieri con token scaduto - rejecting', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect([401]).toContain(res.status);
    });

    it('POST /api/interventi con token scaduto - rejecting', async () => {
      const interventoData = { descrizione: 'Test', Cantiere: 1, Caposquadra: 1 };
      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${expiredToken}`)
        .send(interventoData);

      expect([401]).toContain(res.status);
    });
  });

  // ==================== Token con Secret Sbagliato ====================
  describe('Token con Secret Sbagliato', () => {
    it('Token firmato con secret diverso - rejecting', async () => {
      const wrongSecretToken = jwt.sign(
        { id: 1, ruolo: 'responsabile' },
        'wrong_secret'
      );

      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', `Bearer ${wrongSecretToken}`);

      expect([401]).toContain(res.status);
    });
  });

  // ==================== Con Token Valido - Baseline ====================
  describe('Con Token Valido - Baseline (deve funzionare)', () => {
    it('GET /api/cantieri con token valido (responsabile)', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere', Responsabile: 1 }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', `Bearer ${validToken}`);

      expect(res.status).toBe(200);
    });

    it('POST /api/interventi con token valido (responsabile)', async () => {
      const interventoData = {
        descrizione: 'Test',
        carburante: 10,
        data: '2026-04-09',
        tipo_lavorazione: 'test',
        Cantiere: 1,
        Caposquadra: 1,
        stato: 'aperto'
      };

      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${validToken}`)
        .send(interventoData);

      expect(res.status).toBe(201);
    });
  });
});
