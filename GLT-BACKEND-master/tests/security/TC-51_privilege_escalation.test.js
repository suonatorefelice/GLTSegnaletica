/**
 * TC-51 — Privilege Escalation: Caposquadra modifica dati sensibili
 * File: interventoRoutes.js, cantiereRoutes.js
 * Severity: HIGH
 * 
 * Test che verifica che Caposquadra NON possa:
 * - Modificare il proprio ruolo nel token (non possibile, ma test defensivo)
 * - Assegnare interventi a caposquadra diversi
 * - Cambiare cantiere di un intervento
 * - Modificare il responsabile di un cantiere
 * - Creare intervento e auto-assegnarsi come creatore
 * 
 * Scenario: Privilege Escalation attraverso Mass Assignment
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

describe('TC-51 — Privilege Escalation: Caposquadra modifica dati sensibili', () => {
  const tokenCaposquadra1 = jwt.sign(
    { id: 10, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCaposquadra2 = jwt.sign(
    { id: 20, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenResponsabile = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  // ==================== Mass Assignment: Intervento ====================
  describe('PUT /api/interventi/:id - Mass Assignment Vulnerability', () => {
    it('caposquadra1 tenta assegnare intervento a se stesso modificando Caposquadra', async () => {
      const maliciousPayload = {
        descrizione: 'Intervento',
        carburante: 10,
        data: '2026-04-09',
        tipo_lavorazione: 'test',
        inizio_lavoro: '08:00',
        fine_lavoro: '16:00',
        automezzo: 'Auto',
        Cantiere: 1,
        Caposquadra: 10,  // Modifica Caposquadra a se stesso
        stato: 'aperto',
        disco_60: 5,
        disco_90: 10
      };

      mockQuery.mockResolvedValue([
        [{ ID: 1, Caposquadra: 20, Cantiere: 1 }],  // Era di caposquadra 2
        [{ affectedRows: 1 }]
      ]);

      const res = await request(app)
        .put('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(maliciousPayload);

      if (res.status === 200) {
        // Si è permesso il PUT - verifichiamo se ha cambiato Caposquadra
        const [queryString] = mockQuery.mock.calls[1] || [];
        if (queryString && queryString.includes('Caposquadra = 10')) {
          throw new Error('CRITICA: Caposquadra riassegnato a se stesso (Mass Assignment)!');
        }
      }

      expect(res.status).not.toBe(200); // Dovrebbe bloccare per IDOR prima
    });

    it('caposquadra1 modifica Cantiere per spostare intervento - Mass Assignment', async () => {
      const maliciousPayload = {
        descrizione: 'Intervento',
        carburante: 10,
        data: '2026-04-09',
        tipo_lavorazione: 'test',
        inizio_lavoro: '08:00',
        fine_lavoro: '16:00',
        automezzo: 'Auto',
        Cantiere: 999,  // Modifica cantiere a uno inesistente/non autorizzato
        Caposquadra: 10,
        stato: 'aperto'
      };

      mockQuery.mockResolvedValue([
        [{ ID: 1, Caposquadra: 10, Cantiere: 1 }],
        [{ affectedRows: 1 }]
      ]);

      await request(app)
        .put('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(maliciousPayload);

      const [queryString] = mockQuery.mock.calls[1] || [];
      if (queryString && queryString.includes('Cantiere = 999')) {
        console.warn('WARNING: Cantiere modificato senza autorizzazione (Mass Assignment)');
      }
    });

    it('caposquadra tenta modificare stato = "chiuso" + modificare Caposquadra', async () => {
      const maliciousPayload = {
        descrizione: 'Intervento chiuso e riassegnato',
        carburante: 10,
        data: '2026-04-09',
        tipo_lavorazione: 'test',
        inizio_lavoro: '08:00',
        fine_lavoro: '16:00',
        automezzo: 'Auto',
        Cantiere: 1,
        Caposquadra: 20,  // Prova a passare a un altro capo
        stato: 'chiuso',
        disco_60: 5,
        disco_90: 10
      };

      mockQuery.mockResolvedValue([
        [{ ID: 1, Caposquadra: 10, Cantiere: 1, stato: 'aperto' }],
        [{ affectedRows: 1 }]
      ]);

      const res = await request(app)
        .put('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(maliciousPayload);

      if (res.status === 200) {
        const [queryString] = mockQuery.mock.calls[1] || [];
        if (queryString && queryString.includes('Caposquadra = 20')) {
          throw new Error('CRITICA: Caposquadra riassegnato senza check (Privilege Escalation)!');
        }
      }
    });
  });

  // ==================== Mass Assignment: Cantiere ====================
  describe('PUT /api/cantieri/:id - Mass Assignment Vulnerability', () => {
    it('caposquadra tenta leggere cantiere (se avesse accesso) e modificare Responsabile', async () => {
      const maliciousPayload = {
        nomeCantiere: 'Cantiere Hackerato',
        dataInizio: '2026-04-01',
        dataFine: '2026-05-01',
        cliente: 'Hacker',
        luogo: 'Via Falsa',
        responsabileId: 10  // Caposquadra tenta diventare Responsabile
      };

      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(maliciousPayload);

      // Caposquadra non dovrebbe poter PUT cantieri
      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== Scenario: Caposquadra crea Intervento ====================
  describe('POST /api/interventi - Privilege Escalation via POST', () => {
    it('caposquadra tenta creare intervento (dovrebbe fallire)', async () => {
      const payload = {
        descrizione: 'Intervento creato da caposquadra',
        carburante: 10,
        data: '2026-04-09',
        tipo_lavorazione: 'posizionamento',
        Cantiere: 1,
        Caposquadra: 10,  // Si assegna
        stato: 'aperto'
      };

      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(payload);

      expect([401, 403]).toContain(res.status);
    });

    it('responsabile crea intervento correttamente', async () => {
      const payload = {
        descrizione: 'Intervento legittimo',
        carburante: 10,
        data: '2026-04-09',
        tipo_lavorazione: 'posizionamento',
        Cantiere: 1,
        Caposquadra: 10,
        stato: 'aperto'
      };

      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(payload);

      expect(res.status).toBe(201);
    });
  });

  // ==================== Scenario: Token Tampering ====================
  describe('Token Tampering - Defensive', () => {
    it('caposquadra con token modificato (ruolo = responsabile) - dovrebbe fallire', async () => {
      const tamperedToken = jwt.sign(
        { id: 10, ruolo: 'responsabile' },  // Ruolo modificato
        'wrong_secret'  // Secret diverso
      );

      const payload = {
        nomeCantiere: 'Hack',
        dataInizio: '2026-04-01',
        dataFine: '2026-05-01',
        cliente: 'Test',
        luogo: 'Test',
        responsabileId: 1
      };

      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/cantieri')
        .set('Authorization', `Bearer ${tamperedToken}`)
        .send(payload);

      // Dovrebbe fallire per invalid/expired signature
      expect([401, 403]).toContain(res.status);
    });

    it('caposquadra con token valido ma ruolo falsificato nel payload - dovrebbe usare token', async () => {
      const payload = {
        descrizione: 'Test',
        carburante: 10,
        data: '2026-04-09',
        tipo_lavorazione: 'test',
        Cantiere: 1,
        Caposquadra: 10,
        ruolo: 'responsabile',  // Prova a modificare il ruolo nel payload POST
        stato: 'aperto'
      };

      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(payload);

      // Dovrebbe bloccare perché il token dice ruolo = caposquadra
      expect([401, 403]).toContain(res.status);
    });
  });

  // ==================== Scenario: Nested Object Injection ====================
  describe('PUT /api/interventi/:id - Nested Object/Array Injection', () => {
    it('caposquadra tenta iniettare oggetto annidato per modificare Caposquadra', async () => {
      const maliciousPayload = {
        descrizione: 'Test',
        carburante: 10,
        data: '2026-04-09',
        tipo_lavorazione: 'test',
        inizio_lavoro: '08:00',
        fine_lavoro: '16:00',
        automezzo: 'Auto',
        Cantiere: 1,
        Caposquadra: { $ne: 10 },  // NoSQL injection (se supportato)
        stato: 'aperto'
      };

      mockQuery.mockResolvedValue([
        [{ ID: 1, Caposquadra: 10, Cantiere: 1 }],
        [{ affectedRows: 1 }]
      ]);

      const res = await request(app)
        .put('/api/interventi/1')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(maliciousPayload);

      // Dovrebbe gestire correttamente il tipo (non dovrebbe essere un oggetto)
      if (res.status === 200) {
        console.warn('WARNING: Payload con oggetto annidato accettato');
      }
    });
  });

  // ==================== Scenario: Caposquadra modifica Responsabile ====================
  describe('POST /api/cantieri - Caposquadra tenta creare Cantiere', () => {
    it('caposquadra tenta creare cantiere', async () => {
      const payload = {
        nomeCantiere: 'Cantiere nuovo',
        dataInizio: '2026-04-01',
        dataFine: '2026-05-01',
        cliente: 'Cliente',
        luogo: 'Luogo',
        responsabileId: 10  // Prova a diventare responsabile
      };

      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/cantieri')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(payload);

      expect([401, 403]).toContain(res.status);
    });
  });
});
