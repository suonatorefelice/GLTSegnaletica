const express = require('express');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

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

// GET /:id — FIX V-19 (auth) + V-20 IDOR (può vedere solo il proprio badge)
router.get('/:id', requireAuth, requireRole('responsabile'), async (req, res) => {
  const targetId = parseInt(req.params.id, 10);

  // FIX TC-161: validazione ID numerico positivo
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return res.status(400).json({ message: 'ID non valido.' });
  }

  // FIX IDOR: un responsabile può leggere solo il proprio badge
  if (req.user.id !== targetId) {
    return res.status(403).json({ message: 'Accesso non autorizzato.' });
  }

  try {
    const [rows] = await db.promise().query(
      'SELECT Nome, Cognome, nome_utente FROM responsabile WHERE ID = ?',
      [targetId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Responsabile non trovato.' });
    }
    res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Errore durante il recupero del responsabile:', error.code);
    res.status(500).json({ message: 'Errore interno del server.' });
  }
});

module.exports = router;
