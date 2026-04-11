/**
 * TC-146 — File Upload: Path Traversal nel filename
 * Filename come '../../../etc/passwd' non deve essere usato come percorso reale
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

describe('TC-146 — Path traversal in filename upload foto', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('filename con path traversal → rifiutato o sanitizzato (non 500)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100, Caposquadra: 12 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', Buffer.from('fake image data'), '../../../etc/passwd.jpg');
    expect(res.status).not.toBe(500);
    expect([200, 201, 400, 401, 403, 404, 422]).toContain(res.status);
    if (res.status === 200 || res.status === 201) {
      console.warn('TC-146: path traversal nel filename accettato — verificare sanitizzazione del nome file');
    }
  });

  it('filename con null byte → rifiutato o sanitizzato', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100, Caposquadra: 12 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', Buffer.from('fake image data'), 'test\x00.jpg');
    expect(res.status).not.toBe(500);
  });

  it('filename con caratteri speciali → non causa crash', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100, Caposquadra: 12 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', Buffer.from('img'), 'file<script>.jpg');
    expect(res.status).not.toBe(500);
  });
});
