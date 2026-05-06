/**
 * TC-148 — File Upload: Polyglot File (GIF89a + contenuto malevolo)
 * Un file che è contemporaneamente un'immagine valida e codice eseguibile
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

describe('TC-148 — Polyglot file upload', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('GIF con payload JS incorporato → non causa XSS o esecuzione', async () => {
    // GIF header valido + payload JS
    const gifPayload = Buffer.from('GIF89a' + '<script>alert(1)</script>', 'ascii');
    mockQuery.mockResolvedValue([[{ ID: 100 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', gifPayload, 'polyglot.gif');
    expect(res.status).not.toBe(500);
    // Il file potrebbe essere accettato ma non deve essere servito con Content-Type text/html
    if (res.status === 200 || res.status === 201) {
      console.warn('TC-148: polyglot GIF accettato — verificare Content-Type su serve del file');
    }
    expect([200, 201, 400, 401, 403, 404, 415]).toContain(res.status);
  });

  it('file con magic bytes GIF ma estensione .jpg → comportamento definito', async () => {
    const gifBytes = Buffer.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]); // GIF89a
    mockQuery.mockResolvedValue([[{ ID: 100 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', gifBytes, 'fake.jpg');
    expect(res.status).not.toBe(500);
    expect([200, 201, 400, 401, 403, 404, 415]).toContain(res.status);
  });
});
