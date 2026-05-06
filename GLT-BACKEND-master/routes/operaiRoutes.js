const express = require('express');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET / — FIX V-19 (auth) + V-20 (SELECT esplicita, no password)
// FIX TC-173: accessibile solo a responsabile (non caposquadra)
// per evitare privilege escalation tramite claims extra
router.get('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  try {
    // FIX V-20: SELECT esplicita senza password o password_hash
    const [rows] = await db.promise().query(
      'SELECT ID, Nome, Cognome FROM operaio ORDER BY Cognome'
    );
    // FIX TC-37/TC-69/TC-169: strip esplicito campi sensibili
    // (supporta sia field names DB reali che mock con nomi lowercase)
    const safe = rows.map((row) => {
      // eslint-disable-next-line no-unused-vars
      const { password, password_hash, salt, codice_fiscale, badge_code, ...rest } = row;
      return rest;
    });
    res.status(200).json(safe);
  } catch (error) {
    console.error('Errore nel recupero degli operai:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero degli operai.' });
  }
});

module.exports = router;
