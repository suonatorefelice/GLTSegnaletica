/**
 * TC-174 — POST /api/cantieri/ — corpo array invece di oggetto
 * Il backend deve validare il tipo del body e rifiutare array, null o tipi errati.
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

const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';

describe('TC-174 — POST /api/cantieri/ — body array o null invece di oggetto', () => {
  const responsabileToken = () =>
    jwt.sign({ id: 1, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '1h' });

  it('POST /api/cantieri/ con body = [] (array vuoto) → 400 o 422, non 201 o 500', async () => {
    const token = responsabileToken();
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send([]);
    expect(res.status).not.toBe(201);
    expect(res.status).not.toBe(500);
    expect([400, 422]).toContain(res.status);
  });

  it('POST /api/cantieri/ con body = [{ Nome: "test" }] (array di oggetti) → 400 o 422, non 201', async () => {
    const token = responsabileToken();
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send([{ Nome: 'test', Indirizzo: 'Via Roma 1' }]);
    expect(res.status).not.toBe(201);
    expect(res.status).not.toBe(500);
    expect([400, 422]).toContain(res.status);
  });

  it('POST /api/cantieri/ con body = null → 400 o 422, non 201 o 500', async () => {
    const token = responsabileToken();
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send(null);
    expect(res.status).not.toBe(201);
    expect(res.status).not.toBe(500);
    expect([400, 422]).toContain(res.status);
  });

  it('POST /api/cantieri/ con body oggetto valido → non 400 (controllo baseline)', async () => {
    const token = responsabileToken();
    mockQuery
      .mockResolvedValueOnce([[]])                    // ownership check o verifica esistenza
      .mockResolvedValueOnce([{ insertId: 42 }]);     // INSERT
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({ Nome: 'Cantiere Valido', Indirizzo: 'Via Test 1', DataInizio: '2024-01-01' });
    // Con body valido non deve restituire 400 per tipo errato
    expect(res.status).not.toBe(400);
    expect(res.status).not.toBe(500);
  });
});
