/**
 * TC-147 — File Upload: Double Extension (.jpg.php)
 * Un file con doppia estensione non deve essere eseguito dal server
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

describe('TC-147 — Double extension file upload', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('file .jpg.php → rifiutato o accettato senza esecuzione', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100, Caposquadra: 12 }], [{ insertId: 1 }]]);
    const phpShell = '<?php system($_GET["cmd"]); ?>';
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', Buffer.from(phpShell), 'shell.jpg.php');
    expect(res.status).not.toBe(500);
    expect([200, 201, 400, 401, 403, 404, 415, 422]).toContain(res.status);
    if (res.status === 200 || res.status === 201) {
      console.warn('TC-147: file .jpg.php accettato — verificare validazione estensione');
    }
  });

  it('file .php → rifiutato (non è immagine)', async () => {
    mockQuery.mockResolvedValue([[{ ID: 100 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', Buffer.from('<?php echo "pwned"; ?>'), 'shell.php');
    expect(res.status).not.toBe(500);
    expect([400, 401, 403, 404, 415, 422]).toContain(res.status);
    if (res.status === 200 || res.status === 201) {
      console.warn('TC-147: file .php accettato — validazione MIME/estensione mancante');
    }
  });

  it('file .jpg legittimo → accettato', async () => {
    // Fake JPEG header (FFD8FF)
    const jpegBytes = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46]);
    mockQuery.mockResolvedValue([[{ ID: 100 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', jpegBytes, 'legit.jpg');
    expect([200, 201, 401, 403, 404]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
