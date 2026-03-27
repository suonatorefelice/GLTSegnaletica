const express = require('express');
const db = require('../db/db');
const router = express.Router();

// Recupera tutti gli interventi con info cantiere e caposquadra
router.get('/', async (req, res) => {
  try {
    const query = `
      SELECT i.*, c.nome AS nomeCantiere, o.Nome AS nomeCaposquadra, o.Cognome AS cognomeCaposquadra
      FROM intervento i
      LEFT JOIN cantiere c ON i.Cantiere = c.ID
      LEFT JOIN operaio o ON i.Caposquadra = o.ID
      ORDER BY i.data DESC
    `;
    const [rows] = await db.promise().query(query);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero degli interventi:', error);
    res.status(500).json({ message: 'Errore durante il recupero degli interventi.' });
  }
});

// Recupera interventi assegnati a un caposquadra specifico, raggruppati per cantiere
router.get('/caposquadra/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const query = `
      SELECT i.*, c.nome AS nomeCantiere
      FROM intervento i
      LEFT JOIN cantiere c ON i.Cantiere = c.ID
      WHERE i.Caposquadra = ?
      ORDER BY c.nome, i.data DESC
    `;
    const [rows] = await db.promise().query(query, [id]);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero degli interventi del caposquadra:', error);
    res.status(500).json({ message: 'Errore durante il recupero degli interventi.' });
  }
});

// Recupera tutti gli interventi per un cantiere specifico
router.get('/:id/interventi', async (req, res) => {
  const { id } = req.params;
  try {
    const query = 'SELECT * FROM intervento WHERE Cantiere = ?';
    const [rows] = await db.promise().query(query, [id]);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero degli interventi:', error);
    res.status(500).json({ message: 'Errore durante il recupero degli interventi.' });
  }
});

// Recupera un intervento specifico
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const query = `
      SELECT i.*, c.nome AS nomeCantiere, o.Nome AS nomeCaposquadra, o.Cognome AS cognomeCaposquadra
      FROM intervento i
      LEFT JOIN cantiere c ON i.Cantiere = c.ID
      LEFT JOIN operaio o ON i.Caposquadra = o.ID
      WHERE i.ID = ?
    `;
    const [rows] = await db.promise().query(query, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }
    res.status(200).json(rows[0]);
  } catch (error) {
    console.error("Errore nel recupero dell'intervento:", error);
    res.status(500).json({ message: "Errore durante il recupero dell'intervento." });
  }
});

// Crea un nuovo intervento
router.post('/', async (req, res) => {
  const {
    descrizione, carburante, data, tipo_lavorazione, inizio_lavoro, fine_lavoro,
    automezzo, Cantiere, Caposquadra, stato,
    disco_60, disco_90, triangolo_60, triangolo_90, triangolo_120, pannello, barriera, sostegno,
    bidone, sacco_perline, diluente, traccialinea
  } = req.body;

  try {
    const query = `
      INSERT INTO intervento
        (descrizione, carburante, data, tipo_lavorazione, inizio_lavoro, fine_lavoro,
         automezzo, Cantiere, Caposquadra, stato,
         disco_60, disco_90, triangolo_60, triangolo_90, triangolo_120, pannello, barriera, sostegno,
         bidone, sacco_perline, diluente, traccialinea)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await db.promise().query(query, [
      descrizione, carburante || null, data, tipo_lavorazione, inizio_lavoro || null, fine_lavoro || null,
      automezzo || null, Cantiere, Caposquadra, stato || 'aperto',
      disco_60 || null, disco_90 || null, triangolo_60 || null, triangolo_90 || null, triangolo_120 || null,
      pannello || null, barriera || null, sostegno || null,
      bidone || null, sacco_perline || null, diluente || null, traccialinea || null
    ]);
    res.status(201).json({ message: 'Intervento creato con successo', interventoId: result.insertId });
  } catch (error) {
    console.error("Errore durante la creazione dell'intervento:", error);
    res.status(500).json({ message: 'Errore interno del server' });
  }
});

// Aggiorna un intervento
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const {
    descrizione, carburante, data, tipo_lavorazione, inizio_lavoro, fine_lavoro,
    automezzo, Cantiere, Caposquadra, stato,
    disco_60, disco_90, triangolo_60, triangolo_90, triangolo_120, pannello, barriera, sostegno,
    bidone, sacco_perline, diluente, traccialinea
  } = req.body;

  try {
    const query = `
      UPDATE intervento SET
        descrizione = ?, carburante = ?, data = ?, tipo_lavorazione = ?,
        inizio_lavoro = ?, fine_lavoro = ?, automezzo = ?,
        Cantiere = ?, Caposquadra = ?, stato = ?,
        disco_60 = ?, disco_90 = ?, triangolo_60 = ?, triangolo_90 = ?, triangolo_120 = ?,
        pannello = ?, barriera = ?, sostegno = ?,
        bidone = ?, sacco_perline = ?, diluente = ?, traccialinea = ?
      WHERE ID = ?
    `;
    const [result] = await db.promise().query(query, [
      descrizione, carburante || null, data, tipo_lavorazione,
      inizio_lavoro || null, fine_lavoro || null, automezzo || null,
      Cantiere, Caposquadra, stato,
      disco_60 || null, disco_90 || null, triangolo_60 || null, triangolo_90 || null, triangolo_120 || null,
      pannello || null, barriera || null, sostegno || null,
      bidone || null, sacco_perline || null, diluente || null, traccialinea || null,
      id
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }
    res.status(200).json({ message: 'Intervento aggiornato con successo!' });
  } catch (error) {
    console.error("Errore durante l'aggiornamento dell'intervento:", error);
    res.status(500).json({ message: "Errore durante l'aggiornamento dell'intervento." });
  }
});

// Elimina un intervento
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const query = 'DELETE FROM intervento WHERE ID = ?';
    const [result] = await db.promise().query(query, [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }
    res.status(200).json({ message: 'Intervento eliminato con successo!' });
  } catch (error) {
    console.error("Errore nella cancellazione dell'intervento:", error);
    res.status(500).json({ message: "Errore durante l'eliminazione dell'intervento." });
  }
});

module.exports = router;
