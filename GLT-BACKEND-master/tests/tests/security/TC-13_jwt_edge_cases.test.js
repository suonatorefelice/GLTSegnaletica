/**
 * TC-13 — JWT Edge Cases: Token Scaduto, Manomesso, Firma Errata
 * File: middleware/verifyToken.js
 * Severity: HIGH
 * Vulnerabilità: CWE-347 (Improper Verification of Cryptographic Signature)
 *
 * Verifica che il middleware verifyToken rigetti correttamente:
 *   - token scaduto (exp nel passato)
 *   - token firmato con secret sbagliato
 *   - token con payload manomesso (ruolo alterato)
 *   - token senza le tre sezioni JWT (malformato)
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

const PROTECTED_ENDPOINT = '/api/cantieri/';

beforeEach(() => {
  jest.clearAllMocks();
  mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere Test' }]]);
});

describe('TC-13 — JWT Edge Cases: token non validi devono essere rifiutati', () => {
  it('un token scaduto deve restituire 401', async () => {
    const expiredToken = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET,
      { expiresIn: '0s' }  // scade immediatamente
    );

    // Piccola attesa per garantire che il token sia effettivamente scaduto
    await new Promise((r) => setTimeout(r, 10));

    const res = await request(app)
      .get(PROTECTED_ENDPOINT)
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('message');
    expect(res.body.message).not.toContain('stack');
  });

  it('un token firmato con secret errato deve restituire 401', async () => {
    const fakeToken = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      'secret_sbagliato_non_autorizzato',
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .get(PROTECTED_ENDPOINT)
      .set('Authorization', `Bearer ${fakeToken}`);

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('message');
  });

  it('un token con payload manomesso (ruolo alterato) deve restituire 401', async () => {
    // Crea un token valido, poi altera manualmente il payload
    const validToken = jwt.sign(
      { id: 1, ruolo: 'caposquadra' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Decodifica le tre parti, modifica il payload, riassembla senza rifirmare
    const parts = validToken.split('.');
    const tamperedPayload = Buffer.from(
      JSON.stringify({ id: 1, ruolo: 'responsabile', iat: Math.floor(Date.now() / 1000) })
    ).toString('base64url');
    const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;

    const res = await request(app)
      .get(PROTECTED_ENDPOINT)
      .set('Authorization', `Bearer ${tamperedToken}`);

    expect(res.status).toBe(401);
  });

  it('un token malformato (non a tre sezioni) deve restituire 401', async () => {
    const res = await request(app)
      .get(PROTECTED_ENDPOINT)
      .set('Authorization', 'Bearer questo.non.e.un.jwt.valido.extra');

    expect(res.status).toBe(401);
  });
});
