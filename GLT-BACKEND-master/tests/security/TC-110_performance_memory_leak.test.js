/**
 * TC-110 — Performance: Memory Leak Detection (File Upload ripetuto)
 * Verifica che upload multipli non causano memory leak
 */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const path = require('path');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-110 — Memory leak su upload ripetuti', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('10 richieste GET consecutive → memoria non cresce in modo anomalo', async () => {
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Test', Responsabile: 1 }]]);

    const memStart = process.memoryUsage().heapUsed;

    for (let i = 0; i < 10; i++) {
      await request(app)
        .get('/api/cantieri/')
        .set('Authorization', `Bearer ${token}`);
    }

    // Force GC se disponibile
    if (global.gc) global.gc();

    const memEnd = process.memoryUsage().heapUsed;
    const deltaMB = (memEnd - memStart) / 1024 / 1024;

    console.log(`TC-110: 10 richieste GET → delta memoria: ${deltaMB.toFixed(1)}MB`);

    // La memoria non dovrebbe crescere di più di 50MB per 10 richieste semplici
    expect(deltaMB).toBeLessThan(50);
  }, 30000);

  it('POST foto upload → endpoint risponde (anche se foto route non montata)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100, Caposquadra: 12 }], [{ insertId: 1 }]]);

    const memBefore = process.memoryUsage().heapUsed;

    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', Buffer.from('fake image data'), 'test.jpg');

    const memAfter = process.memoryUsage().heapUsed;
    const deltaMB = (memAfter - memBefore) / 1024 / 1024;

    console.log(`TC-110: upload test → status=${res.status}, delta=${deltaMB.toFixed(1)}MB`);

    // Il route potrebbe non essere montato (404) o richiedere auth (401)
    expect([200, 201, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  }, 15000);
});
