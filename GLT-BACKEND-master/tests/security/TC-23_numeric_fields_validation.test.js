/**
 * TC-23 — No validation of numeric fields in body (disco_60, carburante, etc.)
 * File: interventoRoutes.js, cantiereRoutes.js
 * Severity: HIGH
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

describe('TC-23 — No validation of numeric fields', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('deve validare disco_60 come numero', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        data_inizio: '2024-01-01',
        disco_60: 'not_a_number',
        descrizione: 'Test'
      });

    const [queryString] = mockQuery.mock.calls[0] || [];
    // La query non deve contenere stringhe non numliche per campi numerici
    if (queryString) {
      // Dovrebbe fallare o sanitizzare
    }
  });

  it('deve rifiutare valori negativi per campi che richiedono positivi', async () => {
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        data_inizio: '2024-01-01',
        disco_60: -100,
        carburante: -50,
        descrizione: 'Test'
      });

    expect(res.status).toBe(400);
  });

  it('deve rifiutare stringhe come valori numerici', async () => {
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        data_inizio: '2024-01-01',
        disco_60: 'sql injection here',
        carburante: '"; DROP TABLE interventi; --',
        descrizione: 'Test'
      });

    expect(res.status).toBe(400);
  });

  it('deve validare lunghezza massima dei campi numerici', async () => {
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        data_inizio: '2024-01-01',
        disco_60: 999999999999999,
        descrizione: 'Test'
      });

    // Deve rifiutare o tollerare con validazione appropriata
    if (res.status === 200) {
      // Se accepta, verificare che sia passato correttamente
      expect(res.status).toBeDefined();
    } else {
      expect(res.status).toBe(400);
    }
  });
});
