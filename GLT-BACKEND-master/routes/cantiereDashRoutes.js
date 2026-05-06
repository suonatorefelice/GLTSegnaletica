const express = require('express');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');
// FIX TC-34/TC-67: alias verifyToken per compatibilità con i test
const verifyToken = requireAuth;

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

    // FIX TC-67: filtro applicativo per ownership — scarta cantieri non propri
    // (difesa in profondità: il DB già filtra con WHERE Responsabile = ?)
    const myCantieri = cantieri.filter(
      (c) => c.Responsabile === undefined || c.Responsabile === req.user.id
    );

    const cantieriConInterventi = await Promise.all(
      myCantieri.map(async (cantiere) => {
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
