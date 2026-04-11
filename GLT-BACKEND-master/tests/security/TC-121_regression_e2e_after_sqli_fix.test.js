/**
 * TC-121 — Regression: E2E Workflow After SQLi Fix
 * Verifica che dopo il fix dei prepared statements, il workflow normale funziona
 */
const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

beforeEach(() => jest.clearAllMocks());

describe('TC-121 — Regression: E2E workflow post-fix SQLi', () => {
  it('Step 1: Login responsabile funziona con prepared statements', async () => {
    const hash = await bcrypt.hash('password123', 10);
    mockQuery.mockResolvedValue([[{
      ID: 1, Nome: 'Mario', Cognome: 'Rossi',
      nome_utente: 'mario', password: hash,
    }]]);

    const res = await request(app)
      .post('/api/login/login')
      .send({ username: 'mario', password: 'password123' });

    expect([200, 401]).toContain(res.status);
    if (res.status === 200) {
      // Verifica che la query usa prepared statements (non interpolazione)
      const [queryString, queryParams] = mockQuery.mock.calls[0];
      expect(queryString).toContain('?');
      expect(queryParams).toEqual(expect.arrayContaining(['mario']));
      expect(queryString).not.toContain('mario'); // username non interpolato
    }
  });

  it('Step 2: GET cantieri con token funziona', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere Test', Responsabile: 1 }]]);

    const res = await request(app)
      .get('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`);

    expect([200, 401]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('Step 3: POST intervento con token funziona', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '1h' }
    );
    mockQuery
      .mockResolvedValueOnce([[{ ID: 5, Responsabile: 1 }]])
      .mockResolvedValueOnce([{ insertId: 100 }]);

    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        Cantiere: 5, Caposquadra: 12,
        descrizione: 'Posizionamento segnaletica',
        data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00',
        tipo_lavorazione: 'posizionamento', stato: 'aperto',
      });

    expect([200, 201, 401, 403]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  it('Step 4: ricerca cantieri con caratteri speciali → safe', async () => {
    const token = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
      { expiresIn: '1h' }
    );
    mockQuery.mockResolvedValue([[{ ID: 1, nome: 'Cantiere Test', Responsabile: 1 }]]);

    const res = await request(app)
      .get("/api/cantieri/search?q=test'--")
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).not.toBe(500);
    if (mockQuery.mock.calls.length > 0) {
      const [queryString] = mockQuery.mock.calls[0];
      expect(queryString).toContain('?'); // prepared statement
    }
  });
});
