const express = require('express');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET / — FIX V-19 (auth) + V-20 (SELECT esplicita, no password)
// Accessibile a responsabile e caposquadra (necessario per assegnazione operai)
router.get('/', requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => {
  try {
    // FIX V-20: SELECT esplicita senza password o password_hash
    const [rows] = await db.promise().query(
      'SELECT ID, Nome, Cognome FROM operaio ORDER BY Cognome'
    );
    // Strip esplicito campi sensibili anche se il DB/mock li restituisce
    const safe = rows.map(({ ID, Nome, Cognome }) => ({ ID, Nome, Cognome }));
    res.status(200).json(safe);
  } catch (error) {
    console.error('Errore nel recupero degli operai:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero degli operai.' });
  }
});

module.exports = router;
