/**
 * TC-14 — SQL Injection nei Campi POST/PUT Body
 * File: routes/cantiereRoutes.js (POST /, PUT /:id)
 * Severity: CRITICAL
 * Vulnerabilità: CWE-89 (SQL Injection)
 *
 * I test TC-01/TC-02/TC-03 verificano SQLi su login e query string.
 * Questo TC verifica che anche i campi del body nelle operazioni di
 * scrittura (POST cantiere, PUT cantiere) usino prepared statements
 * e non interpolazione diretta.
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockQuery = jest.fn();
jest.mock('../../db/db', () => ({
  promise: () => ({ query: mockQuery }),
  connect: jest.fn((cb) => cb(null)),
}));

const app = require('../../app');

let authHeader;

beforeAll(() => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  authHeader = `Bearer ${token}`;
});

beforeEach(() => {
  jest.clearAllMocks();
  // Mock per INSERT: restituisce result con insertId
  mockQuery.mockResolvedValue([{ insertId: 99, affectedRows: 1 }]);
});

describe('TC-14 — SQL Injection in POST/PUT body: i campi devono usare prepared statements', () => {
  it('POST /api/cantieri/ con SQLi in nomeCantiere deve usare placeholder ? e non eseguire la query iniettata', async () => {
    const payload = {
      nomeCantiere: "test'); DROP TABLE cantiere; --",
      dataInizio: '2026-01-01',
      dataFine: '2026-12-31',
      cliente: 'Cliente Test',
      luogo: 'Roma',
      responsabileId: 1,
    };

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', authHeader)
      .set('Content-Type', 'application/json')
      .send(payload);

    // La risposta deve essere 201 (il payload è passato come stringa al DB mockato)
    expect(res.status).toBe(201);

    // Verifica che la query usi ? e non interpoli la stringa
    const [queryString, queryParams] = mockQuery.mock.calls[0];
    expect(queryString).toContain('?');
    expect(queryString).not.toContain(payload.nomeCantiere);

    // Il payload malevolo deve comparire SOLO nei parametri, non nella query string
    expect(queryParams).toContain(payload.nomeCantiere);
  });

  it('POST /api/cantieri/ con SQLi in cliente e luogo deve passare i valori come parametri', async () => {
    const payload = {
      nomeCantiere: 'Cantiere Normale',
      dataInizio: '2026-01-01',
      dataFine: '2026-12-31',
      cliente: "' UNION SELECT * FROM responsabile --",
      luogo: "' OR '1'='1",
      responsabileId: 1,
    };

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', authHeader)
      .set('Content-Type', 'application/json')
      .send(payload);

    expect(res.status).toBe(201);

    const [queryString, queryParams] = mockQuery.mock.calls[0];
    // La query deve contenere solo placeholder
    expect(queryString).toContain('?');
    expect(queryString).not.toContain("UNION SELECT");
    // I payload malevoli devono stare nei parametri
    expect(queryParams).toContain(payload.cliente);
    expect(queryParams).toContain(payload.luogo);
  });

  it('PUT /api/cantieri/:id con SQLi nel body deve usare prepared statement', async () => {
    // Prima call: ownership check SELECT → ritorna una riga (cantiere esiste)
    // Seconda call: UPDATE → ritorna affectedRows: 1
    mockQuery
      .mockResolvedValueOnce([[{ ID: 1 }]])       // ownership check
      .mockResolvedValueOnce([{ affectedRows: 1 }]); // UPDATE

    const payload = {
      nomeCantiere: "legit'; UPDATE cantiere SET nome='hacked' WHERE 1=1 --",
      dataInizio: '2026-01-01',
      dataFine: '2026-12-31',
      cliente: 'Cliente',
      luogo: 'Milano',
      responsabileId: 1,
    };

    const res = await request(app)
      .put('/api/cantieri/1')
      .set('Authorization', authHeader)
      .set('Content-Type', 'application/json')
      .send(payload);

    expect(res.status).toBe(200);

    // La seconda call è l'UPDATE (la prima è l'ownership check SELECT)
    const [queryString, queryParams] = mockQuery.mock.calls[1];
    expect(queryString).toContain('?');
    expect(queryString).not.toContain('UPDATE cantiere SET nome=');
    expect(queryParams).toContain(payload.nomeCantiere);
  });
});
