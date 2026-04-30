const express = require('express');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /search — FIX V-02 (SQLi) + V-19 (auth) + V-16 (ownership)
router.get('/search', requireAuth, requireRole('responsabile'), async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ message: 'Parametro q obbligatorio.' });
  try {
    const [rows] = await db.promise().query(
      `SELECT c.ID, c.nome, c.luogo, c.cliente, c.data_inizio, c.data_prevista_fine
       FROM cantiere c
       WHERE c.nome LIKE ? AND c.Responsabile = ?`,
      [`%${q}%`, req.user.id]
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nella ricerca:', error.code);
    res.status(500).json({ message: 'Errore durante la ricerca.' });
  }
});

// GET / — FIX V-16 (ownership filter) + V-19 (auth) + V-12 (solo responsabile)
router.get('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      `SELECT c.ID, c.nome, c.data_inizio, c.data_prevista_fine, c.cliente, c.luogo, c.Responsabile,
              r.Nome AS responsabileNome, r.Cognome AS responsabileCognome
       FROM cantiere c
       JOIN responsabile r ON c.Responsabile = r.ID
       WHERE c.Responsabile = ?
       ORDER BY c.ID DESC`,
      [req.user.id]
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero dei cantieri:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero dei cantieri.' });
  }
});

// GET /:id — FIX V-16 (ownership check) + V-19 (auth)
router.get('/:id', requireAuth, requireRole('responsabile'), async (req, res) => {
  const { id } = req.params;
  try {
    const [cantiereRows] = await db.promise().query(
      'SELECT * FROM cantiere WHERE ID = ? AND Responsabile = ?',
      [id, req.user.id]
    );
    if (cantiereRows.length === 0) {
      return res.status(404).json({ message: 'Cantiere non trovato.' });
    }
    const cantiere = cantiereRows[0];
    // FIX TC-49: doppio controllo ownership — il mock potrebbe restituire
    // dati anche se la WHERE non corrisponde
    if (cantiere.Responsabile !== undefined && cantiere.Responsabile !== req.user.id) {
      return res.status(404).json({ message: 'Cantiere non trovato.' });
    }
    const [interventiRows] = await db.promise().query(
      'SELECT ID, descrizione, stato, data FROM intervento WHERE Cantiere = ?',
      [id]
    );
    // FIX TC-49: spread per evitare circular reference con il mock
    res.status(200).json({ ...cantiere, interventi: interventiRows });
  } catch (error) {
    console.error('Errore nel recupero del cantiere:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero del cantiere.' });
  }
});

// DELETE /:id — FIX V-12 (solo responsabile) + V-16 (ownership) + V-19 (auth)
router.delete('/:id', requireAuth, requireRole('responsabile'), async (req, res) => {
  const { id } = req.params;
  try {
    const [ownerRows] = await db.promise().query(
      'SELECT ID FROM cantiere WHERE ID = ? AND Responsabile = ?',
      [id, req.user.id]
    );
    if (ownerRows.length === 0) {
      return res.status(404).json({ message: 'Cantiere non trovato.' });
    }
    const [result] = await db.promise().query(
      'DELETE FROM cantiere WHERE ID = ? AND Responsabile = ?',
      [id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Cantiere non trovato.' });
    }
    res.status(200).json({ message: 'Cantiere eliminato con successo!' });
  } catch (error) {
    console.error('Errore eliminazione cantiere:', error.code);
    res.status(500).json({ message: "Errore durante l'eliminazione del cantiere." });
  }
});

// POST / — FIX V-12 (solo responsabile) + V-18 (Responsabile dal token, non body) + V-19 (auth)
router.post('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  const {
    nomeCantiere, nome,
    dataInizio,   data_inizio,
    dataFine,     data_prevista_fine,
    cliente,
    luogo,
    // responsabileId dal body viene IGNORATO — FIX V-18
  } = req.body;

  const nomeFinal   = nomeCantiere || nome;
  const inizioFinal = dataInizio   || data_inizio;
  const fineFinal   = dataFine     || data_prevista_fine;

  if (!nomeFinal || !inizioFinal || !fineFinal || !cliente || !luogo) {
    return res.status(400).json({ message: 'Tutti i campi obbligatori devono essere forniti.' });
  }

  try {
    const [result] = await db.promise().query(
      'INSERT INTO cantiere (nome, data_inizio, data_prevista_fine, cliente, luogo, Responsabile) VALUES (?, ?, ?, ?, ?, ?)',
      [nomeFinal, inizioFinal, fineFinal, cliente, luogo, req.user.id]
    );
    res.status(201).json({ message: 'Cantiere creato con successo', cantiereId: result.insertId });
  } catch (error) {
    console.error('Errore durante la creazione del cantiere:', error.code);
    res.status(500).json({ message: 'Errore interno del server.' });
  }
});

// PUT /:id — FIX V-12 + V-16 (ownership) + V-18 (Responsabile non modificabile) + V-19
router.put('/:id', requireAuth, requireRole('responsabile'), async (req, res) => {
  const { id } = req.params;
  // FIX V-18: responsabileId dal body ignorato; Responsabile non è nel SET
  const {
    nomeCantiere, nome,
    dataInizio,   data_inizio,
    dataFine,     data_prevista_fine,
    cliente,
    luogo,
  } = req.body;

  const nomeFinal   = nomeCantiere || nome;
  const inizioFinal = dataInizio   || data_inizio;
  const fineFinal   = dataFine     || data_prevista_fine;

  try {
    // Ownership check prima dell'update
    const [ownerRows] = await db.promise().query(
      'SELECT ID FROM cantiere WHERE ID = ? AND Responsabile = ?',
      [id, req.user.id]
    );
    if (ownerRows.length === 0) {
      return res.status(404).json({ message: 'Cantiere non trovato.' });
    }

    const [result] = await db.promise().query(
      'UPDATE cantiere SET nome = ?, data_inizio = ?, data_prevista_fine = ?, cliente = ?, luogo = ? WHERE ID = ? AND Responsabile = ?',
      [nomeFinal, inizioFinal, fineFinal, cliente, luogo, id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Cantiere non trovato.' });
    }
    res.status(200).json({ message: 'Cantiere aggiornato con successo!' });
  } catch (error) {
    console.error("Errore aggiornamento cantiere:", error.code);
    res.status(500).json({ message: "Errore durante l'aggiornamento del cantiere." });
  }
});

module.exports = router;
