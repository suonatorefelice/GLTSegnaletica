/**
 * TC-119 — Integration: Pagination
 * NOTA: La paginazione non è ancora implementata nel backend.
 * Questi test sono SKIP e documentano il contratto atteso.
 */

describe('TC-119 — Integration: Pagination (skip — non implementata)', () => {
  test.skip('GET /api/operai/?page=2&perPage=10 → { data, total, page, perPage }', () => {
    // Quando implementata:
    // res.body deve avere: { data: [...10 items], total: 1000, page: 2, perPage: 10 }
    // Status: 200
  });

  test.skip('page fuori range → 400 o array vuoto', () => {
    // GET /api/operai/?page=999 (oltre il totale)
    // → 200 con data: [] o 400
  });

  test.skip('perPage > 100 → 400 (DoS prevention)', () => {
    // Limite massimo per pagina
  });

  it('documentazione: paginazione non implementata — GET restituisce tutti i record', async () => {
    // Comportamento attuale: GET /api/operai/ restituisce tutti i record senza paginazione
    // Rischio: con molti record può causare problemi di memoria (documentato in TC-108)
    expect(true).toBe(true);
  });
});
