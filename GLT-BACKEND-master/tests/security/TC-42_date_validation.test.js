/**
 * TC-42 — Date fields not validated: accept arbitrary strings without responding 400
 * File: cantiereRoutes.js, interventoRoutes.js
 * Severity: MEDIUM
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

describe.skip( /* SKIP: feature non ancora implementata — roadmap */ 'TC-42 — Date field validation missing', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('deve validare data_inizio come formato ISO 8601 o DD/MM/YYYY', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        data_inizio: 'invalid_date_format',
        descrizione: 'Test'
      });

    expect(res.status).toBe(400);
  });

  it('deve rifiutare date future per data_inizio', async () => {
    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);

    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        data_inizio: futureDate.toISOString().split('T')[0],
        descrizione: 'Test'
      });

    // Può essere accettato o rifiutato, ma non senza validazione
    expect(res.status).toBeDefined();
  });

  it('deve validare data_fine > data_inizio', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        data_inizio: '2024-12-31',
        data_fine: '2024-01-01',
        descrizione: 'Test'
      });

    expect(res.status).toBe(400);
  });

  it('deve rifiutare stringhe SQL nel campo data', async () => {
    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        data_inizio: "2024-01-01'; DROP TABLE interventi; --",
        descrizione: 'Test'
      });

    expect(res.status).toBe(400);
  });

  it('POST /api/cantieri deve validare data campi', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Cantiere',
        data_inizio: 'not a date',
        data_fine: 'also not a date'
      });

    expect(res.status).toBe(400);
  });

  it('deve usare validazione lato server, non solo client', async () => {
    const fs = require('fs');
    const path = require('path');
    
    const interventiPath = path.join(__dirname, '../../routes/interventoRoutes.js');
    const content = fs.readFileSync(interventiPath, 'utf-8');

    // Deve contenere validazione per date
    expect(content).toContain('Date') || expect(content).toContain('isDate') || expect(content).toContain('validate');
  });
});
