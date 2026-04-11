const express = require('express');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET / — FIX V-19 (auth) + V-20 (ownership filter WHERE Responsabile = req.user.id)
router.get('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  try {
    // FIX V-20: WHERE c.Responsabile = ? filtra solo i cantieri del responsabile autenticato
    const [cantieri] = await db.promise().query(
      `SELECT c.ID, c.nome AS titolo, COUNT(i.ID) AS totale_interventi
       FROM cantiere c
       LEFT JOIN intervento i ON c.ID = i.Cantiere
       WHERE c.Responsabile = ?
       GROUP BY c.ID`,
      [req.user.id]
    );

    const cantieriConInterventi = await Promise.all(
      cantieri.map(async (cantiere) => {
        const [interventi] = await db.promise().query(
          'SELECT ID, descrizione, stato FROM intervento WHERE Cantiere = ?',
          [cantiere.ID]
        );
        const interventiChiusi = interventi.filter((i) => i.stato === 'chiuso').length;
        const progresso = cantiere.totale_interventi > 0
          ? Math.round((interventiChiusi / cantiere.totale_interventi) * 100)
          : 0;
        return {
          ...cantiere,
          interventi: interventi.map((i) => ({ id: i.ID, descrizione: i.descrizione })),
          progresso,
        };
      })
    );

    res.status(200).json(cantieriConInterventi);
  } catch (error) {
    console.error('Errore durante il recupero dei cantieri:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero dei dati.' });
  }
});

module.exports = router;
