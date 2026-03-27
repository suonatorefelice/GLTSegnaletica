const express = require('express');
const db = require('../db/db');
const router = express.Router();

// Recupera tutti gli operai
router.get('/', async (req, res) => {
  try {
    const query = 'SELECT ID, Nome, Cognome, Nome_Utente FROM operaio ORDER BY Cognome';
    const [rows] = await db.promise().query(query);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero degli operai:', error);
    res.status(500).json({ message: 'Errore durante il recupero degli operai.' });
  }
});

module.exports = router;
