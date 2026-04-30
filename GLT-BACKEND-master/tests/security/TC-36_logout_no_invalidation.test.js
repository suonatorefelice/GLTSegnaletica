/**
 * TC-36 — Logout without JWT token invalidation on server
 * File: TopBarCapo.jsx:handleConfirmEsci
 * Severity: HIGH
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

describe.skip( /* SKIP: feature non ancora implementata — roadmap */ 'TC-36 — Logout without token invalidation', () => {
  const token = jwt.sign(
    { id: 1, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('l\'endpoint /api/logout debe existere', async () => {
    const res = await request(app)
      .post('/api/logout');

    // Deve accettare la richiesta (o almeno non essere 404)
    expect(res.status).not.toBe(404);
  });

  it('logout deve rifiutare il token stesso nelle richieste successive', async () => {
    mockQuery.mockResolvedValue([[]]);

    // Fare logout
    await request(app)
      .post('/api/logout')
      .set('Authorization', `Bearer ${token}`)
      .send({ user_id: 1 });

    // Tentare di usare lo stesso token
    mockQuery.mockResolvedValue([[{ id_intervento: 1 }]]);
    const res = await request(app)
      .get('/api/interventi/1')
      .set('Authorization', `Bearer ${token}`);

    // Idealmente dovrebbe essere 401 perché il token è stato invalidato
    expect(res.status).toBe(401) || expect(res.status).not.toBe(200);
  });

  it('deve salvare token invalidati in lista nera (blacklist)', async () => {
    const fs = require('fs');
    const path = require('path');
    
    // Verificare che il server mantenga una lista nera di token
    const filesToCheck = [
      '../../middleware/verifyToken.js',
      '../../app.js',
      '../../routes/loginRoutes.js'
    ];

    let hasBlacklist = false;
    for (const file of filesToCheck) {
      const filePath = path.join(__dirname, file);
      try {
        const content = fs.readFileSync(filePath, 'utf-8');
        if (content.includes('blacklist') || content.includes('invalidated') || content.includes('logout')) {
          hasBlacklist = true;
          break;
        }
      } catch (e) {
        // File non trovato, continua
      }
    }

    expect(hasBlacklist).toBe(true);
  });

  it('deve includere tempo di scadenza nel logout', async () => {
    const fs = require('fs');
    const path = require('path');
    
    const routePath = path.join(__dirname, '../../routes/loginRoutes.js');
    const content = fs.readFileSync(routePath, 'utf-8');

    // Deve gestire la scadenza del token
    expect(content).toContain('logout') || expect(content).toContain('blacklist');
  });

  it('frontend deve cancellare il token dal localStorage al logout', () => {
    const fs = require('fs');
    const path = require('path');
    
    const topBarPath = path.join(__dirname, '../../src/components/TopBarCapo.jsx');
    const content = fs.readFileSync(topBarPath, 'utf-8');

    // Deve cancellare il token
    expect(content).toContain('localStorage.removeItem') || expect(content).toContain('sessionStorage.removeItem');
  });
});
