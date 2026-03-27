const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/db');

const router = express.Router();

// API per il login (responsabile e caposquadra)
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username e password sono richiesti' });
  }

  try {
    // Controlla prima nella tabella responsabile
    const [respRows] = await db.promise().query(
      `SELECT * FROM responsabile WHERE nome_utente = '${username}'`
    );

    if (respRows.length > 0) {
      const user = respRows[0];
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Credenziali non valide' });
      }
      return res.status(200).json({
        message: 'Login effettuato con successo!',
        user: {
          id: user.ID,
          nome: user.Nome,
          cognome: user.Cognome,
          username: user.nome_utente,
          password_hash: user.password,
          ruolo: 'responsabile',
        },
      });
    }

    // Controlla nella tabella operaio (caposquadra)
    const [operaioRows] = await db.promise().query(
      `SELECT * FROM operaio WHERE nome_utente = '${username}'`
    );

    if (operaioRows.length === 0) {
      return res.status(401).json({ message: 'Credenziali non valide' });
    }

    const user = operaioRows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Credenziali non valide' });
    }

    return res.status(200).json({
      message: 'Login effettuato con successo!',
      user: {
        id: user.ID,
        nome: user.Nome,
        cognome: user.Cognome,
        username: user.nome_utente,
        password_hash: user.password,
        ruolo: 'caposquadra',
      },
    });
  } catch (error) {
    console.error('Errore durante il login:', error);
    return res.status(500).json({ message: 'Errore interno del server.', error: error.message, stack: error.stack });
  }
});

module.exports = router;
