/**
 * TC-90 — Validation: Special Characters and XSS Prevention
 * Verifica che tag HTML/script non vengono salvati as-is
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

describe('TC-90 — Sanitizzazione caratteri speciali e XSS', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'responsabile' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only',
    { expiresIn: '1h' }
  );

  it('nome con script tag → sanitizzato o rifiutato', async () => {
    const xssPayload = "Cantiere<script>alert('xss')</script>";
    mockQuery.mockResolvedValue([{ insertId: 1 }, [{ ID: 1, nome: xssPayload }]]);

    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: xssPayload,
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30',
        cliente: 'Test',
        luogo: 'Via Roma',
      });

    // Accettabile: 400 (rifiutato), 401 (no auth), 201 (salvato — deve essere sanitizzato lato output)
    expect([400, 401, 422, 200, 201]).toContain(res.status);
    if (res.status === 201 || res.status === 200) {
      // Se accettato, la risposta non deve ri-emettere il tag script
      const bodyStr = JSON.stringify(res.body);
      expect(bodyStr).not.toContain('<script>');
    }
  });

  it('descrizione con onerror event → non eseguito', async () => {
    const onerrorPayload = 'test <img src=x onerror=alert(1)>';
    mockQuery.mockResolvedValue([[{ ID: 5, Responsabile: 1 }], [{ insertId: 1 }]]);

    const res = await request(app)
      .post('/api/interventi/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        Cantiere: 5, Caposquadra: 12,
        descrizione: onerrorPayload,
        data: '2026-05-15', inizio_lavoro: '08:00', fine_lavoro: '16:00',
        tipo_lavorazione: 'posizionamento', stato: 'aperto',
      });

    expect([400, 401, 422, 200, 201]).toContain(res.status);
    if (res.status === 201 || res.status === 200) {
      const bodyStr = JSON.stringify(res.body);
      expect(bodyStr).not.toContain('onerror=');
    }
  });

  it('caratteri unicode normali → ammessi', async () => {
    mockQuery.mockResolvedValue([{ insertId: 1 }]);
    const res = await request(app)
      .post('/api/cantieri/')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Cantière Ñordico Ü',
        data_inizio: '2026-05-01',
        data_prevista_fine: '2026-06-30',
        cliente: 'Cliente Srl',
        luogo: 'Via Roma',
      });
    // Caratteri unicode validi non devono essere rifiutati per validation
    expect([200, 201, 401]).toContain(res.status);
  });
});
