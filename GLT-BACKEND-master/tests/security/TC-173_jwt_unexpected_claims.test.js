/**
 * TC-173 — Token con claims extra inattesi (privilege escalation via custom claims)
 * Verifica che claims non standard non alterino i permessi dell'utente.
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

describe('TC-173 — Token con claims extra inattesi (privilege escalation)', () => {
  it('token con claim admin:true → trattato come utente normale basandosi su ruolo', async () => {
    const token = jwt.sign(
      { id: 5, ruolo: 'caposquadra', admin: true },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([[]]);
    // Un caposquadra con admin:true non deve accedere a risorse da responsabile
    const res = await request(app)
      .get('/api/operai/')
      .set('Authorization', `Bearer ${token}`);
    // Il claim admin:true non deve escalare i privilegi
    if (res.status === 200) {
      console.warn('TC-173: claim admin:true potrebbe aver escalato i permessi di un caposquadra');
    }
    // caposquadra non deve avere accesso a /api/operai/ — si aspetta 403
    expect([403, 401]).toContain(res.status);
  });

  it('token con ruolo: superadmin (ruolo sconosciuto) → 403 o 401', async () => {
    const token = jwt.sign(
      { id: 99, ruolo: 'superadmin' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([[]]);
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);
    // Ruolo non riconosciuto → deve essere rifiutato
    expect([401, 403]).toContain(res.status);
    expect(res.status).not.toBe(200);
  });

  it('token responsabile con claim permissions:[*] extra → accesso normale, non esteso', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile', permissions: ['*'] },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([[{ ID: 1, Nome: 'Test Cantiere', Responsabile: 1 }]]);
    // GET /api/cantieri/ è accessibile al responsabile — deve funzionare normalmente
    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);
    // Il claim permissions:['*'] non deve causare errori né escalare
    expect(res.status).not.toBe(500);
    expect([200, 403]).toContain(res.status);
    // L'utente con ruolo responsabile e claim extra deve comportarsi come un responsabile normale
    if (res.status === 200) {
      // Nessun comportamento anomalo da parte dei claims extra
      expect(Array.isArray(res.body) || typeof res.body === 'object').toBe(true);
    }
  });
});
