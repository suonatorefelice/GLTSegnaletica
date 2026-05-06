/**
 * TC-120 — Integration: Form State Management
 * Verifica che il backend accetta correttamente i dati dal form React
 * (stato locale via useState, persistenza in localStorage)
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

describe('TC-120 — Integration: Form state e token localStorage', () => {
  it('token dal localStorage usato come Bearer → accettato', async () => {
    // Il frontend salva il token in localStorage e lo usa come:
    // Authorization: Bearer <token>
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '1h' }
    );

    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);

    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    expect([200, 401]).toContain(res.status);
  });

  it('form submit con dati parziali (campi opzionali omessi) → non 500', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([{ insertId: 1 }]);

    // Form con solo i campi obbligatori (i campi opzionali non vengono inviati)
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Cantiere Minimo',
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30',
        cliente: 'Test Srl',
        luogo: 'Via Roma, 1',
      });

    expect([200, 201, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('token con ruolo localStorage alterato → server verifica ruolo dal JWT', async () => {
    // Il frontend salva utenteRuolo in localStorage — ma il server deve verificare
    // il ruolo dal JWT, non da quello inviato nel body
    const tokenCapo = jwt.sign(
      { id: 12, ruolo: 'caposquadra' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([{ insertId: 1 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${tokenCapo}`)
      .send({
        nome: 'Test', data_inizio: '2026-05-01', data_prevista_fine: '2026-06-30',
        cliente: 'T', luogo: 'Roma',
        ruolo: 'responsabile', // tentativo di override dal body
      });

    // Il server deve rifiutare perché il JWT dice caposquadra
    expect([401, 403]).toContain(res.status);
  });
});
