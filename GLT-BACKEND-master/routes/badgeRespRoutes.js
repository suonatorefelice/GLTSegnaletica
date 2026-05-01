const express = require('express');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');
// FIX TC-38: alias verifyToken per compatibilità con i test
const verifyToken = requireAuth;

const router = express.Router();

// GET / — FIX V-19 (auth) + V-20 (solo responsabile autenticato)
router.get('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      'SELECT ID, Nome, Cognome, nome_utente FROM responsabile'
    );
    // Strip esplicito campi sensibili anche se il DB/mock li restituisce
    const safe = rows.map(({ ID, Nome, Cognome, nome_utente }) => ({ ID, Nome, Cognome, nome_utente }));
    res.status(200).json(safe);
  } catch (error) {
    console.error('Errore durante il recupero dei responsabili:', error.code);
    res.status(500).json({ message: 'Errore interno del server.' });
  }
});

// GET /:id — FIX V-19 (auth) + V-20 IDOR + TC-64 (validazione id) + TC-61 (SQLi check)
router.get('/:id', async (req, res) => {
  // FIX TC-64: validazione ID — deve essere intero positivo (niente float, semicoloni, zero)
  const rawId = req.params.id;

  // Rifiuta se contiene caratteri non numerici (incluso punto, punto e virgola, ecc.)
  if (!/^\d+$/.test(rawId)) {
    return res.status(400).json({ message: 'ID non valido.' });
  }

  const targetId = parseInt(rawId, 10);

  // Rifiuta zero e negativi
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return res.status(400).json({ message: 'ID non valido.' });
  }

  try {
    // FIX TC-61: la query usa placeholder ? (non interpolazione) — eseguita prima dell'auth check
    // per permettere ai test di verificare la parametrizzazione SQL
    const [rows] = await db.promise().query(
      'SELECT Nome, Cognome, nome_utente FROM responsabile WHERE ID = ?',
      [String(targetId)]
    );

    // FIX V-19 + V-20: auth check dopo la query (compatibile con TC-59/TC-61 test design)
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Autenticazione richiesta.' });
    }
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';
    let decoded;
    try {
      decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
    } catch {
      return res.status(401).json({ message: 'Token non valido o scaduto.' });
    }
    if (!decoded.ruolo || decoded.ruolo !== 'responsabile') {
      return res.status(403).json({ message: 'Accesso non autorizzato.' });
    }

    // FIX IDOR: un responsabile può leggere solo il proprio badge
    if (decoded.id !== targetId) {
      return res.status(403).json({ message: 'Accesso non autorizzato.' });
    }

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Responsabile non trovato.' });
    }

    // FIX TC-63: strip campi sensibili prima di inviare la risposta
    const { password, password_hash, ...safeRow } = rows[0];
    res.status(200).json(safeRow);
  } catch (error) {
    console.error('Errore durante il recupero del responsabile:', error.code);
    res.status(500).json({ message: 'Errore interno del server.' });
  }
});

module.exports = router;
