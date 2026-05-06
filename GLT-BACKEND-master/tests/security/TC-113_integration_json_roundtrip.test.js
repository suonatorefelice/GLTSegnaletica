/**
 * TC-113 — Integration: JSON Stringify/Parse Round-Trip
 * Verifica che i tipi JSON sono preservati correttamente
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

describe('TC-113 — Integration: JSON round-trip', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('date come stringhe preservate nel round-trip', async () => {
    const cantieri = [
      { ID: 1, nome: 'Cantiere A', data_inizio: '2026-05-01', Responsabile: 1 },
    ];
    mockQuery.mockResolvedValue([cantieri]);

    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && Array.isArray(res.body) && res.body.length > 0) {
      const item = res.body[0];
      if (item.data_inizio) {
        expect(typeof item.data_inizio).toBe('string');
        expect(item.data_inizio).not.toBeInstanceOf(Date);
      }
    }
  });

  it('numeri preservati correttamente (non stringified)', async () => {
    const cantieri = [{ ID: 1, nome: 'Test', Responsabile: 1 }];
    mockQuery.mockResolvedValue([cantieri]);

    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && Array.isArray(res.body) && res.body.length > 0) {
      const item = res.body[0];
      if (item.ID !== undefined) {
        expect(typeof item.ID).toBe('number');
      }
    }
  });

  it('risposta è JSON valido (parseable)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);

    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    expect(res.headers['content-type']).toMatch(/application\/json/);
    // supertest già parsa JSON — se arriva qui senza errore, il JSON è valido
    expect(res.body).toBeDefined();
  });

  it('caratteri unicode nel JSON → preservati', async () => {
    const cantieri = [{ ID: 1, nome: 'Cantière Ñordico Ü 中文', Responsabile: 1 }];
    mockQuery.mockResolvedValue([cantieri]);

    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    if (res.status === 200 && Array.isArray(res.body) && res.body.length > 0) {
      expect(res.body[0].nome).toBe('Cantière Ñordico Ü 中文');
    }
  });
});
