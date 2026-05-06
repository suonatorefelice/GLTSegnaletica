/**
 * TC-43 — Caposquadra can modify interventi assigned to other capisquadra
 * File: interventoRoutes.js (PUT /:id)
 * Severity: MEDIUM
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

describe('TC-43 — Caposquadra can modify other caposquadra interventi', () => {
  const tokenCapo1 = jwt.sign(
    { id: 1, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  const tokenCapo2 = jwt.sign(
    { id: 2, ruolo: 'caposquadra' },
    process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
  );

  it('caposquadra1 non deve poter modificare intervento assegnato a caposquadra2', async () => {
    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      id_caposquadra: 2
    }]]);

    const res = await request(app)
      .put('/api/interventi/1')
      .set('Authorization', `Bearer ${tokenCapo1}`)
      .send({
        descrizione: 'Modificato da caposquadra sbagliato'
      });

    expect([403, 404]).toContain(res.status);
  });

  it('caposquadra1 deve poter modificare solo i propri interventi', async () => {
    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      id_caposquadra: 1
    }]]);

    const res = await request(app)
      .put('/api/interventi/1')
      .set('Authorization', `Bearer ${tokenCapo1}`)
      .send({
        descrizione: 'Modificato correttamente'
      });

    expect(res.status).not.toBe(403);
  });

  it('deve verificare il match tra id_caposquadra nel database e token', async () => {
    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      id_caposquadra: 2
    }]]);

    const res = await request(app)
      .put('/api/interventi/1')
      .set('Authorization', `Bearer ${tokenCapo1}`)
      .send({ descrizione: 'Test' });

    // Deve rifiutare perché caposquadra1 !== id_caposquadra di intervento
    expect(res.status).not.toBe(200);
  });

  it('responsabile deve poter modificare ogni intervento', async () => {
    const tokenResp = jwt.sign(
      { id: 1, ruolo: 'responsabile' },
      process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only'
    );

    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      id_caposquadra: 2
    }]]);

    const res = await request(app)
      .put('/api/interventi/1')
      .set('Authorization', `Bearer ${tokenResp}`)
      .send({ descrizione: 'Modificato da responsabile' });

    expect(res.status).not.toBe(403);
  });

  it('DELETE /api/interventi/:id deve verificare ownership', async () => {
    mockQuery.mockResolvedValue([[{
      id_intervento: 1,
      id_caposquadra: 2
    }]]);

    const res = await request(app)
      .delete('/api/interventi/1')
      .set('Authorization', `Bearer ${tokenCapo1}`);

    expect([403, 404]).toContain(res.status);
  });

  it('deve controllare autorizzazione basata su ruolo e ownership', async () => {
    const fs = require('fs');
    const path = require('path');
    
    const routePath = path.join(__dirname, '../../routes/interventoRoutes.js');
    const content = fs.readFileSync(routePath, 'utf-8');

    // Deve verificare sia il ruolo che l'ownership dell'intervento
    expect(content).toContain('id_caposquadra') || expect(content).toContain('ownership');
  });
});
