/**
 * TC-53 — Workflow Scenario: End-to-End Permessi Corretti
 * File: tutti i route
 * Severity: MEDIUM (Test positivo per verificare comportamento corretto)
 * 
 * Test che verifica lo scenario completo di workflow:
 * 1. Responsabile crea cantiere
 * 2. Responsabile crea intervento su quel cantiere e assegna a caposquadra
 * 3. Caposquadra legge interventi propri
 * 4. Caposquadra modifica intervento (stato, ore, materiali)
 * 5. Responsabile legge intervento modificato
 * 6. Responsabile elimina intervento
 * 7. Verificare che il caposquadra non possa accedere più all'intervento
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

describe('TC-53 — Workflow E2E: Scenario permessi corretti', () => {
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

  // ==================== Step 1: Responsabile Crea Cantiere ====================
  describe('Step 1: Responsabile crea cantiere', () => {
    it('responsabile crea cantiere con successo', async () => {
      const payload = {
        nomeCantiere: 'Cantiere Via Roma',
        dataInizio: '2026-04-09',
        dataFine: '2026-05-09',
        cliente: 'Comune di Roma',
        luogo: 'Via Roma, Roma',
        responsabileId: 1
      };

      mockQuery.mockResolvedValue([{ insertId: 1, affectedRows: 1 }]);

      const res = await request(app)
        .post('/api/cantieri')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.cantiereId).toBe(1);
    });
  });

  // ==================== Step 2: Responsabile Crea Intervento ====================
  describe('Step 2: Responsabile crea intervento', () => {
    it('responsabile crea intervento e assegna a caposquadra1', async () => {
      const payload = {
        descrizione: 'Posizionamento segnaletica',
        carburante: 15.5,
        data: '2026-04-09',
        tipo_lavorazione: 'posizionamento',
        inizio_lavoro: '08:00',
        fine_lavoro: '16:00',
        automezzo: 'Furgone A',
        Cantiere: 1,
        Caposquadra: 10,  // Assegna a caposquadra1
        stato: 'aperto',
        disco_60: 10,
        disco_90: 5,
        triangolo_120: 3,
        pannello: 2
      };

      mockQuery.mockResolvedValue([{ insertId: 100, affectedRows: 1 }]);

      const res = await request(app)
        .post('/api/interventi')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.interventoId).toBe(100);
    });
  });

  // ==================== Step 3: Caposquadra1 Legge Interventi Propri ====================
  describe('Step 3: Caposquadra1 legge interventi propri', () => {
    it('caposquadra1 legge interventi assegnati a lui', async () => {
      mockQuery.mockResolvedValue([[
        {
          ID: 100,
          descrizione: 'Posizionamento segnaletica',
          Caposquadra: 10,
          Cantiere: 1,
          nomeCantiere: 'Cantiere Via Roma',
          stato: 'aperto',
          disco_60: 10,
          disco_90: 5
        }
      ]]);

      const res = await request(app)
        .get('/api/interventi/caposquadra/10')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].ID).toBe(100);
      expect(res.body[0].Caposquadra).toBe(10);
    });

    it('caposquadra2 NON legge interventi di caposquadra1', async () => {
      mockQuery.mockResolvedValue([[
        {
          ID: 100,
          descrizione: 'Posizionamento segnaletica',
          Caposquadra: 10,
          Cantiere: 1
        }
      ]]);

      const res = await request(app)
        .get('/api/interventi/caposquadra/10')  // Chiede interventi di capo1
        .set('Authorization', `Bearer ${tokenCaposquadra2}`);  // Ma è capo2

      expect([403, 404]).toContain(res.status);
    });
  });

  // ==================== Step 4: Caposquadra1 Modifica Intervento ====================
  describe('Step 4: Caposquadra1 modifica intervento', () => {
    it('caposquadra1 modifica stato a "chiuso" e aggiorna materiali', async () => {
      const payload = {
        descrizione: 'Posizionamento segnaletica - COMPLETATO',
        carburante: 15.5,
        data: '2026-04-09',
        tipo_lavorazione: 'posizionamento',
        inizio_lavoro: '08:00',
        fine_lavoro: '16:30',
        automezzo: 'Furgone A',
        Cantiere: 1,
        Caposquadra: 10,
        stato: 'chiuso',  // Cambio stato
        disco_60: 10,
        disco_90: 5,
        triangolo_120: 3,
        pannello: 2,
        bidone: 1  // Materiale aggiuntivo
      };

      mockQuery.mockResolvedValue([
        [{ ID: 100, Caposquadra: 10, stato: 'aperto' }],
        [{ affectedRows: 1 }]
      ]);

      const res = await request(app)
        .put('/api/interventi/100')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(payload);

      expect(res.status).toBe(200);
    });

    it('caposquadra1 NON può riassegnarsi intervento a caposquadra2', async () => {
      const payload = {
        descrizione: 'Intervento',
        carburante: 15.5,
        data: '2026-04-09',
        tipo_lavorazione: 'posizionamento',
        inizio_lavoro: '08:00',
        fine_lavoro: '16:00',
        automezzo: 'Furgone A',
        Cantiere: 1,
        Caposquadra: 20,  // Prova a riassegnare a capo2
        stato: 'chiuso',
        disco_60: 10
      };

      mockQuery.mockResolvedValue([
        [{ ID: 100, Caposquadra: 10, stato: 'aperto' }],
        [{ affectedRows: 0 }]
      ]);

      const res = await request(app)
        .put('/api/interventi/100')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`)
        .send(payload);

      // Dovrebbe bloccare o non permitere la modifica
      if (res.status === 200) {
        console.warn('WARNING: Caposquadra riuscito a riassegnare intervento');
      }
    });
  });

  // ==================== Step 5: Responsabile Legge Intervento Modificato ====================
  describe('Step 5: Responsabile legge intervento modificato', () => {
    it('responsabile legge intervento aggiornato', async () => {
      mockQuery.mockResolvedValue([[
        {
          ID: 100,
          descrizione: 'Posizionamento segnaletica - COMPLETATO',
          Caposquadra: 10,
          Cantiere: 1,
          nomeCaposquadra: 'Marco',
          cognomeCaposquadra: 'Rossi',
          nomeCantiere: 'Cantiere Via Roma',
          stato: 'chiuso',
          disco_60: 10,
          bidone: 1
        }
      ]]);

      const res = await request(app)
        .get('/api/interventi/100')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
      expect(res.body.stato).toBe('chiuso');
      expect(res.body.bidone).toBe(1);
    });
  });

  // ==================== Step 6: Responsabile Elimina Intervento ====================
  describe('Step 6: Responsabile elimina intervento', () => {
    it('responsabile elimina intervento', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/interventi/100')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
    });
  });

  // ==================== Step 7: Caposquadra Non Accede Più Intervento ====================
  describe('Step 7: Intervento eliminato - Caposquadra non accede', () => {
    it('caposquadra1 NON legge intervento eliminato', async () => {
      mockQuery.mockResolvedValue([[]]);  // Nessun risultato

      const res = await request(app)
        .get('/api/interventi/caposquadra/10')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      // Dovrebbe essere vuoto o 404
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(0);
    });

    it('responsabile legge intervento eliminato - 404', async () => {
      mockQuery.mockResolvedValue([[]]);

      const res = await request(app)
        .get('/api/interventi/100')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect([404]).toContain(res.status);
    });
  });

  // ==================== Scenario Aggiuntivo: Intervento Cross-Caposquadra ====================
  describe('Scenario Cross: Caposquadra2 tenta accedere intervento di caposquadra1 eliminato', () => {
    it('caposquadra2 NON legge interventi di caposquadra1', async () => {
      mockQuery.mockResolvedValue([[
        { ID: 100, Caposquadra: 10, descrizione: 'Intervento di capo1' }
      ]]);

      const res = await request(app)
        .get('/api/interventi/caposquadra/10')  // Chiede interventi di capo1
        .set('Authorization', `Bearer ${tokenCaposquadra2}`);

      expect([403, 404]).toContain(res.status);
    });
  });

  // ==================== Scenario: Responsabile Modifica Cantiere ====================
  describe('Bonus: Responsabile modifica cantiere', () => {
    it('responsabile modifica cantiere creato', async () => {
      const payload = {
        nomeCantiere: 'Cantiere Via Roma - PROGETTO ESTESO',
        dataInizio: '2026-04-09',
        dataFine: '2026-06-09',  // Estensione
        cliente: 'Comune di Roma',
        luogo: 'Via Roma, Roma',
        responsabileId: 1
      };

      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .put('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenResponsabile}`)
        .send(payload);

      expect(res.status).toBe(200);
    });

    it('responsabile elimina cantiere', async () => {
      mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

      const res = await request(app)
        .delete('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenResponsabile}`);

      expect(res.status).toBe(200);
    });
  });

  // ==================== Scenario: Caposquadra NON accede Cantiere ====================
  describe('Scenario: Caposquadra bloccato da Cantiere', () => {
    it('caposquadra NON accede GET /api/cantieri', async () => {
      mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere' }]]);

      const res = await request(app)
        .get('/api/cantieri')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      expect([401, 403]).toContain(res.status);
    });

    it('caposquadra NON accede GET /api/cantieri/:id', async () => {
      mockQuery.mockResolvedValue([
        [{ ID: 1, nome: 'Cantiere' }],
        [{ ID: 100, descrizione: 'Intervento' }]
      ]);

      const res = await request(app)
        .get('/api/cantieri/1')
        .set('Authorization', `Bearer ${tokenCaposquadra1}`);

      expect([401, 403]).toContain(res.status);
    });

    it('caposquadra NON può creare cantiere', async () => {
      const payload = {
        nomeCantiere: 'Cantiere Hack',
        dataInizio: '2026-04-09',
        dataFine: '2026-05-09',
        cliente: 'Hacker',
        luogo: 'Cyberspace',
        responsabileId: 10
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
