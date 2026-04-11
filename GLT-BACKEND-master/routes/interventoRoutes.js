const express = require('express');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET / — solo responsabile, filtro per cantieri propri — FIX V-13, V-19
router.get('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      `SELECT i.ID, i.descrizione, i.stato, i.data, i.tipo_lavorazione,
              i.inizio_lavoro, i.fine_lavoro, i.automezzo, i.carburante,
              i.Cantiere, i.Caposquadra,
              c.nome AS nomeCantiere,
              o.Nome AS nomeCaposquadra, o.Cognome AS cognomeCaposquadra
       FROM intervento i
       LEFT JOIN cantiere c ON i.Cantiere = c.ID
       LEFT JOIN operaio o ON i.Caposquadra = o.ID
       WHERE c.Responsabile = ?
       ORDER BY i.data DESC`,
      [req.user.id]
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero degli interventi:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero degli interventi.' });
  }
});

// GET /caposquadra/:id — FIX V-15 (IDOR check) + V-19
router.get('/caposquadra/:id', requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => {
  const targetId = parseInt(req.params.id, 10);

  // FIX V-15: caposquadra può vedere solo i propri interventi
  if (req.user.ruolo === 'caposquadra' && req.user.id !== targetId) {
    return res.status(403).json({ message: 'Accesso non autorizzato.' });
  }

  try {
    const [rows] = await db.promise().query(
      `SELECT i.ID, i.descrizione, i.stato, i.data, i.tipo_lavorazione,
              i.inizio_lavoro, i.fine_lavoro, i.automezzo, i.carburante,
              c.nome AS nomeCantiere
       FROM intervento i
       LEFT JOIN cantiere c ON i.Cantiere = c.ID
       WHERE i.Caposquadra = ?
       ORDER BY c.nome, i.data DESC`,
      [targetId]
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero degli interventi del caposquadra:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero degli interventi.' });
  }
});

// GET /:id/interventi — FIX V-19 + ownership cantiere
router.get('/:id/interventi', requireAuth, requireRole('responsabile'), async (req, res) => {
  const { id } = req.params;
  try {
    const [cantiereRows] = await db.promise().query(
      'SELECT ID FROM cantiere WHERE ID = ? AND Responsabile = ?',
      [id, req.user.id]
    );
    if (cantiereRows.length === 0) {
      return res.status(404).json({ message: 'Cantiere non trovato.' });
    }
    const [rows] = await db.promise().query(
      'SELECT ID, descrizione, stato, data, tipo_lavorazione FROM intervento WHERE Cantiere = ?',
      [id]
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero degli interventi:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero degli interventi.' });
  }
});

// GET /:id — FIX V-15 (IDOR per caposquadra) + V-19
router.get('/:id', requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.promise().query(
      `SELECT i.ID, i.descrizione, i.stato, i.data, i.tipo_lavorazione,
              i.inizio_lavoro, i.fine_lavoro, i.automezzo, i.carburante,
              i.Cantiere, i.Caposquadra,
              c.nome AS nomeCantiere,
              o.Nome AS nomeCaposquadra, o.Cognome AS cognomeCaposquadra
       FROM intervento i
       LEFT JOIN cantiere c ON i.Cantiere = c.ID
       LEFT JOIN operaio o ON i.Caposquadra = o.ID
       WHERE i.ID = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }
    // FIX V-15: caposquadra vede solo i propri interventi
    if (req.user.ruolo === 'caposquadra' && rows[0].Caposquadra !== req.user.id) {
      return res.status(403).json({ message: 'Accesso non autorizzato.' });
    }
    res.status(200).json(rows[0]);
  } catch (error) {
    console.error("Errore nel recupero dell'intervento:", error.code);
    res.status(500).json({ message: "Errore durante il recupero dell'intervento." });
  }
});

// POST / — FIX V-13 (solo responsabile) + V-19
router.post('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  const {
    descrizione, carburante, data, tipo_lavorazione,
    inizio_lavoro, fine_lavoro, automezzo,
    Cantiere, Caposquadra, stato,
    disco_60, disco_90, triangolo_60, triangolo_90, triangolo_120,
    pannello, barriera, sostegno,
    bidone, sacco_perline, diluente, traccialinea,
  } = req.body;

  try {
    const [result] = await db.promise().query(
      `INSERT INTO intervento
         (descrizione, carburante, data, tipo_lavorazione, inizio_lavoro, fine_lavoro,
          automezzo, Cantiere, Caposquadra, stato,
          disco_60, disco_90, triangolo_60, triangolo_90, triangolo_120,
          pannello, barriera, sostegno,
          bidone, sacco_perline, diluente, traccialinea)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        descrizione, carburante || null, data, tipo_lavorazione,
        inizio_lavoro || null, fine_lavoro || null, automezzo || null,
        Cantiere, Caposquadra, stato || 'aperto',
        disco_60 || null, disco_90 || null, triangolo_60 || null,
        triangolo_90 || null, triangolo_120 || null,
        pannello || null, barriera || null, sostegno || null,
        bidone || null, sacco_perline || null, diluente || null, traccialinea || null,
      ]
    );
    res.status(201).json({ message: 'Intervento creato con successo', interventoId: result.insertId });
  } catch (error) {
    console.error("Errore durante la creazione dell'intervento:", error.code);
    res.status(500).json({ message: 'Errore interno del server.' });
  }
});

// PUT /:id — FIX V-14 (whitelist, no Cantiere/Caposquadra nel SET) + V-15 (IDOR) + V-19
router.put('/:id', requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.promise().query(
      'SELECT ID, Caposquadra, Cantiere FROM intervento WHERE ID = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }

    // FIX V-15: caposquadra può modificare solo i propri interventi
    if (req.user.ruolo === 'caposquadra' && rows[0].Caposquadra !== req.user.id) {
      return res.status(403).json({ message: 'Accesso non autorizzato.' });
    }

    // FIX V-14: whitelist — Cantiere e Caposquadra NON sono nel SET
    const {
      descrizione, carburante, data, tipo_lavorazione,
      inizio_lavoro, fine_lavoro, automezzo, stato,
      disco_60, disco_90, triangolo_60, triangolo_90, triangolo_120,
      pannello, barriera, sostegno,
      bidone, sacco_perline, diluente, traccialinea,
    } = req.body;

    const [result] = await db.promise().query(
      `UPDATE intervento SET
         descrizione = ?, carburante = ?, data = ?, tipo_lavorazione = ?,
         inizio_lavoro = ?, fine_lavoro = ?, automezzo = ?, stato = ?,
         disco_60 = ?, disco_90 = ?, triangolo_60 = ?, triangolo_90 = ?, triangolo_120 = ?,
         pannello = ?, barriera = ?, sostegno = ?,
         bidone = ?, sacco_perline = ?, diluente = ?, traccialinea = ?
       WHERE ID = ?`,
      [
        descrizione, carburante || null, data, tipo_lavorazione,
        inizio_lavoro || null, fine_lavoro || null, automezzo || null, stato,
        disco_60 || null, disco_90 || null, triangolo_60 || null,
        triangolo_90 || null, triangolo_120 || null,
        pannello || null, barriera || null, sostegno || null,
        bidone || null, sacco_perline || null, diluente || null, traccialinea || null,
        id,
      ]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }
    res.status(200).json({ message: 'Intervento aggiornato con successo!' });
  } catch (error) {
    console.error("Errore durante l'aggiornamento dell'intervento:", error.code);
    res.status(500).json({ message: "Errore durante l'aggiornamento dell'intervento." });
  }
});

// DELETE /:id — FIX V-19, solo responsabile
router.delete('/:id', requireAuth, requireRole('responsabile'), async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db.promise().query(
      'DELETE FROM intervento WHERE ID = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }
    res.status(200).json({ message: 'Intervento eliminato con successo!' });
  } catch (error) {
    console.error("Errore nella cancellazione dell'intervento:", error.code);
    res.status(500).json({ message: "Errore durante l'eliminazione dell'intervento." });
  }
});

module.exports = router;
