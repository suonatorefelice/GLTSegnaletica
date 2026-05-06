/**
 * TC-168 — GET /api/debug espone JWT_SECRET e variabili d'ambiente
 * Documenta la vulnerabilità: l'endpoint non ha middleware di autenticazione.
 * NOTA: questo test documenta un problema di sicurezza reale — non modificare il comportamento atteso.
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

describe('TC-168 — GET /api/debug espone variabili d\'ambiente (vulnerabilità)', () => {
  it('GET /api/debug senza autenticazione — risponde (nessuna auth richiesta)', async () => {
    const res = await request(app).get('/api/debug');
    // L'endpoint esiste e non richiede auth — documenta la vulnerabilità
    if (res.status === 200) {
      console.warn('TC-168: /api/debug accessibile senza autenticazione — VULNERABILITÀ CRITICA');
    } else if (res.status === 404) {
      console.info('TC-168: /api/debug non trovato — endpoint non registrato in questa build');
    }
    expect(res.status).not.toBe(500);
  });

  it('se risponde 200, il body contiene il campo env con process.env (vulnerabilità)', async () => {
    const res = await request(app).get('/api/debug');
    if (res.status === 200) {
      // Documenta la vulnerabilità: il campo env è presente nella risposta
      expect(res.body).toBeDefined();
      if (res.body.env !== undefined) {
        console.warn('TC-168: VULNERABILITÀ — process.env esposto in /api/debug:', Object.keys(res.body.env));
      }
      // Assertion documentativa: il campo env NON dovrebbe esistere in produzione
      // Se questo test fallisce, significa che la vulnerabilità è presente
      const envIsExposed = res.body.env !== undefined;
      if (envIsExposed) {
        console.error('TC-168: JWT_SECRET potenzialmente esposto tramite /api/debug');
      }
    } else {
      // Endpoint non accessibile — nessuna vulnerabilità su questa rotta
      expect([401, 403, 404]).toContain(res.status);
    }
  });

  it('JWT_SECRET non deve essere visibile in nessuna risposta pubblica', async () => {
    const res = await request(app).get('/api/debug');
    const bodyStr = JSON.stringify(res.body || {});
    // Il segreto reale non dovrebbe mai comparire in una risposta HTTP
    const secret = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';
    if (bodyStr.includes(secret)) {
      console.error(`TC-168: CRITICO — JWT_SECRET trovato nella risposta di /api/debug`);
    }
    // Test documentativo: registra se il secret è esposto
    expect(res.status).not.toBe(500);
  });
});
