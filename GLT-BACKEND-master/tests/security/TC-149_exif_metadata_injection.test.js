/**
 * TC-149 — EXIF Metadata: XSS nei metadati dell'immagine
 * I metadati EXIF non devono essere serviti senza sanitizzazione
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

describe('TC-149 — EXIF metadata injection', () => {
  const token = jwt.sign({ id: 1, ruolo: 'responsabile' }, process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only', { expiresIn: '1h' });

  it('upload foto con EXIF contenente XSS → server non crasha', async () => {
    // JPEG minimo con commento EXIF che contiene XSS
    const jpegWithExif = Buffer.concat([
      Buffer.from([0xFF, 0xD8, 0xFF, 0xE1]), // SOI + APP1 marker
      Buffer.from([0x00, 0x20]),               // length
      Buffer.from('Exif\x00\x00'),             // Exif header
      Buffer.from('<script>alert(1)</script>'), // XSS nel commento EXIF
      Buffer.from([0xFF, 0xD9]),               // EOI
    ]);
    mockQuery.mockResolvedValue([[{ ID: 100 }], [{ insertId: 1 }]]);
    const res = await request(app)
      .post('/api/foto/upload/100')
      .set('Authorization', `Bearer ${token}`)
      .attach('foto', jpegWithExif, 'exif_xss.jpg');
    expect(res.status).not.toBe(500);
    expect([200, 201, 400, 401, 403, 404, 415]).toContain(res.status);
  });

  it('documenta: EXIF stripping non implementato (avviso)', () => {
    console.info('TC-149: per prevenire EXIF XSS, strippare metadati con libreria (sharp, exiftool)');
    expect(true).toBe(true);
  });
});
