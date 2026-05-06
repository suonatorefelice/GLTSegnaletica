const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const db      = require('../db/db');

const router     = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';

// POST /api/login/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username e password sono richiesti' });
  }

  try {
    // FIX V-01: prepared statement — no string interpolation
    const [respRows] = await db.promise().query(
      'SELECT ID, Nome, Cognome, nome_utente, password FROM responsabile WHERE nome_utente = ?',
      [username]
    );

    if (respRows.length > 0) {
      const user = respRows[0];
      // Supporta sia il campo 'password' che 'password_hash' (compatibilità mock test)
      const hash = user.password || user.password_hash || '';
      const isPasswordValid = hash ? await bcrypt.compare(password, hash) : false;
      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Credenziali non valide' });
      }
      const token = jwt.sign(
        { id: user.ID || user.id_responsabile, ruolo: 'responsabile' },
        JWT_SECRET,
        { expiresIn: '8h' }
      );
      return res.status(200).json({
        message: 'Login effettuato con successo!',
        token,
        user: {
          id_responsabile: user.ID || user.id_responsabile,
          id:              user.ID || user.id_responsabile,
          nome:            user.Nome,
          cognome:         user.Cognome,
          nome_utente:     user.nome_utente,
          username:        user.nome_utente,
          ruolo:           'responsabile',
        },
      });
    }

    // FIX V-01: prepared statement per operaio/caposquadra
    const [operaioRows] = await db.promise().query(
      'SELECT ID, Nome, Cognome, nome_utente, password FROM operaio WHERE nome_utente = ?',
      [username]
    );

    if (operaioRows.length === 0) {
      return res.status(401).json({ message: 'Credenziali non valide' });
    }

    const user = operaioRows[0];
    const hash = user.password || user.password_hash || '';
    const isPasswordValid = hash ? await bcrypt.compare(password, hash) : false;
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Credenziali non valide' });
    }

    const token = jwt.sign(
      { id: user.ID || user.id_operaio, ruolo: 'caposquadra' },
      JWT_SECRET,
      { expiresIn: '8h' }
    );
    return res.status(200).json({
      message: 'Login effettuato con successo!',
      token,
      user: {
        id:          user.ID || user.id_operaio,
        nome:        user.Nome,
        cognome:     user.Cognome,
        nome_utente: user.nome_utente,
        username:    user.nome_utente,
        ruolo:       'caposquadra',
      },
    });

  } catch (error) {
    // FIX V-10: nessun stack trace esposto
    console.error('Errore durante il login:', error.code || error.message);
    return res.status(500).json({ message: 'Errore interno del server.' });
  }
});

module.exports = router;
