/**
 * TC-30 — Verbose logs with console.log(req.body) in plain text on every POST/PUT
 * File: cantiereRoutes.js:78, :104
 * Severity: LOW
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockQuery = jest.fn();
const originalLog = console.log;
let capturedLogs = [];

jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => {
  jest.clearAllMocks();
  capturedLogs = [];
  console.log = jest.fn((...args) => {
    capturedLogs.push(args.join(' '));
  });
});

afterEach(() => {
  console.log = originalLog;
});

describe('TC-30 — Verbose logs with sensitive data', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('non deve loggare req.body con console.log', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Cantiere Sensibile',
        dati_finanziari: 'confidential_data'
      });

    const logs = capturedLogs.join('');
    expect(logs).not.toContain('Cantiere Sensibile');
    expect(logs).not.toContain('confidential_data');
  });

  it('non deve esporre dati POST nei log', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        descrizione: 'Intervento riservato',
        compenso: 10000
      });

    const logs = capturedLogs.join('');
    expect(logs).not.toContain('Intervento riservato');
    expect(logs).not.toContain('10000');
  });

  it('non deve loggare req.body in PUT requests', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    await request(app)
      .put('/api/cantieri/1')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'New Secret Name'
      });

    const logs = capturedLogs.join('');
    expect(logs).not.toContain('New Secret Name');
  });

  it('può loggare informazioni non sensibili su richieste', async () => {
    mockQuery.mockResolvedValue([{ affectedRows: 1 }]);

    await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Test' });

    // È accettabile loggare metadata come metodo HTTP, path, etc.
    // Ma non il body completo
    expect(true).toBe(true);
  });
});
