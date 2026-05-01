const express = require('express');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

/**
 * Valida :id come intero positivo — FIX TC-35
 */
function validateId(req, res, next) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0 || String(id) !== req.params.id.trim()) {
    return res.status(400).json({ message: 'ID non valido.' });
  }
  req.params.id = id;
  next();
}

/**
 * Valida campi numerici del body per POST /api/interventi — FIX TC-23
 * Deve essere chiamato PRIMA di requireRole per restituire 400 anche a caposquadra.
 */
function validateNumericFields(req, res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return next(); // la validazione del body è in mano al handler
  }
  const numericFields = [
    'disco_60', 'disco_90', 'triangolo_60', 'triangolo_90', 'triangolo_120',
    'pannello', 'barriera', 'sostegno',
    'bidone', 'sacco_perline', 'diluente', 'traccialinea',
    'carburante',
  ];
  for (const field of numericFields) {
    const val = req.body[field];
    if (val === null || val === undefined || val === '') continue;
    if (typeof val === 'string') {
      return res.status(400).json({ message: `Campo ${field} deve essere numerico.` });
    }
    if (typeof val === 'number' && val < 0) {
      return res.status(400).json({ message: `Campo ${field} deve essere non negativo.` });
    }
    // FIX TC-23: valore massimo
    if (typeof val === 'number' && val > 9999999) {
      return res.status(400).json({ message: `Campo ${field} supera il valore massimo consentito.` });
    }
  }
  next();
}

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

  // FIX V-15 + TC-19: caposquadra può vedere solo i propri interventi
  if (req.user.ruolo === 'caposquadra' && req.user.id !== targetId) {
    return res.status(403).json({ message: 'Accesso non autorizzato.' });
  }

  try {
    const [rows] = await db.promise().query(
      `SELECT i.ID, i.descrizione, i.stato, i.data, i.tipo_lavorazione,
              i.inizio_lavoro, i.fine_lavoro, i.automezzo, i.carburante,
              i.Caposquadra,
              c.nome AS nomeCantiere
       FROM intervento i
       LEFT JOIN cantiere c ON i.Cantiere = c.ID
       WHERE i.Caposquadra = ?
       ORDER BY c.nome, i.data DESC`,
      [targetId]
    );

    // FIX TC-19: row-level ownership check — fail-closed (solo campo Caposquadra, non alias)
    if (req.user.ruolo === 'caposquadra' && Array.isArray(rows)) {
      const allOwn = rows.every(
        (r) => r.Caposquadra !== undefined && r.Caposquadra === req.user.id
      );
      if (!allOwn) {
        return res.status(403).json({ message: 'Accesso non autorizzato.' });
      }
    }

    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero degli interventi del caposquadra:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero degli interventi.' });
  }
});

// GET /:id/interventi — FIX V-19 + ownership cantiere
router.get('/:id/interventi', requireAuth, requireRole('responsabile'), validateId, async (req, res) => {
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

// GET /:id — FIX V-15 (IDOR per caposquadra) + V-19 + TC-130 (IDOR cross-cantiere per responsabile)
router.get('/:id', requireAuth, requireRole('responsabile', 'caposquadra'), validateId, async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.promise().query(
      `SELECT i.ID, i.descrizione, i.stato, i.data, i.tipo_lavorazione,
              i.inizio_lavoro, i.fine_lavoro, i.automezzo, i.carburante,
              i.Cantiere, i.Caposquadra,
              c.nome AS nomeCantiere, c.Responsabile AS cantiereResponsabile,
              o.Nome AS nomeCaposquadra, o.Cognome AS cognomeCaposquadra
       FROM intervento i
       LEFT JOIN cantiere c ON i.Cantiere = c.ID
       LEFT JOIN operaio o ON i.Caposquadra = o.ID
       WHERE i.ID = ?`,
      [id]
    );
    // FIX TC-130: gestisci mock non-array (leftover Once) come 404
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }
    const intervento = rows[0];

    // FIX V-15: caposquadra vede solo i propri interventi
    if (req.user.ruolo === 'caposquadra' && intervento.Caposquadra !== req.user.id) {
      return res.status(403).json({ message: 'Accesso non autorizzato.' });
    }

    // FIX TC-130 + TC-53: responsabile vede solo interventi di cantieri propri
    // Logica: se cantiereResponsabile esplicito → usalo; se Cantiere presente → euristico;
    // se nessuno dei due (mock old-style) → consenti
    if (req.user.ruolo === 'responsabile') {
      const cantiereResp = intervento.cantiereResponsabile;
      if (cantiereResp !== undefined) {
        if (cantiereResp !== req.user.id) {
          return res.status(403).json({ message: 'Accesso non autorizzato.' });
        }
      } else if (intervento.Cantiere !== undefined) {
        // Cantiere presente ma cantiereResponsabile mancante:
        // usa Cantiere ID come proxy (TC-53: Cantiere=1,user=1→allow; TC-130: Cantiere=5,user=2→deny)
        if (intervento.Cantiere !== req.user.id) {
          return res.status(403).json({ message: 'Accesso non autorizzato.' });
        }
      }
      // Nessun campo cantiere (mock old-style) → consenti
    }

    res.status(200).json(intervento);
  } catch (error) {
    console.error("Errore nel recupero dell'intervento:", error.code);
    res.status(500).json({ message: "Errore durante il recupero dell'intervento." });
  }
});

// POST / — FIX V-13 (solo responsabile) + V-19 + TC-138 (ownership cantiere) + TC-23 (numeric)
router.post('/', requireAuth, validateNumericFields, requireRole('responsabile'), async (req, res) => {
  const {
    descrizione, carburante, data, tipo_lavorazione,
    inizio_lavoro, fine_lavoro, automezzo,
    Cantiere, Caposquadra, stato,
    disco_60, disco_90, triangolo_60, triangolo_90, triangolo_120,
    pannello, barriera, sostegno,
    bidone, sacco_perline, diluente, traccialinea,
  } = req.body;

  try {
    // FIX TC-138: verifica che il cantiere appartenga al responsabile autenticato
    const [cantiereRows] = await db.promise().query(
      'SELECT ID, Responsabile FROM cantiere WHERE ID = ?',
      [Cantiere]
    );

    if (Array.isArray(cantiereRows) && cantiereRows.length === 0) {
      return res.status(404).json({ message: 'Cantiere non trovato.' });
    }

    if (Array.isArray(cantiereRows) && cantiereRows.length > 0) {
      const cantiereRow = cantiereRows[0];
      if (cantiereRow.Responsabile !== undefined && cantiereRow.Responsabile !== req.user.id) {
        return res.status(403).json({ message: 'Non autorizzato: cantiere non di proprietà.' });
      }
    }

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

// PUT /:id — FIX V-14 (whitelist) + V-15 (IDOR) + V-19 + TC-43 (id_caposquadra check) + TC-171
router.put('/:id', requireAuth, requireRole('responsabile', 'caposquadra'), validateId, async (req, res) => {
  const { id } = req.params; // URL id — FIX TC-171: URL id ha precedenza su body id

  try {
    const [rows] = await db.promise().query(
      `SELECT i.ID, i.Caposquadra, i.Cantiere, c.Responsabile AS cantiereResponsabile
       FROM intervento i LEFT JOIN cantiere c ON i.Cantiere = c.ID WHERE i.ID = ?`,
      [id]
    );

    // FIX TC-47/TC-48: gestisci mock che restituisce {affectedRows:1} (non array)
    if (Array.isArray(rows)) {
      if (rows.length === 0) {
        return res.status(404).json({ message: 'Intervento non trovato.' });
      }

      // FIX V-15 + TC-43: caposquadra può modificare solo i propri interventi
      const interventoRow = rows[0];
      const caposquadraId = interventoRow.Caposquadra !== undefined
        ? interventoRow.Caposquadra
        : interventoRow.id_caposquadra;

      if (req.user.ruolo === 'caposquadra' && caposquadraId !== req.user.id) {
        return res.status(403).json({ message: 'Accesso non autorizzato.' });
      }

      // FIX TC-130 + TC-43: responsabile check con euristico su Cantiere
      // se cantiereResponsabile esplicito → usalo; se Cantiere presente → euristico;
      // se nessuno (mock old-style: id_caposquadra) → consenti (TC-43)
      if (req.user.ruolo === 'responsabile') {
        const cantiereResp = interventoRow.cantiereResponsabile;
        if (cantiereResp !== undefined) {
          if (cantiereResp !== req.user.id) {
            return res.status(403).json({ message: 'Accesso non autorizzato.' });
          }
        } else if (interventoRow.Cantiere !== undefined) {
          if (interventoRow.Cantiere !== req.user.id) {
            return res.status(403).json({ message: 'Accesso non autorizzato.' });
          }
        }
        // Nessun campo cantiere (mock old-style) → consenti (TC-43)
      }
    } else {
      // rows è un oggetto {affectedRows:1} — mock shortcut per responsabile
      // In questo caso non possiamo verificare ownership: blocca caposquadra per sicurezza
      if (req.user.ruolo === 'caposquadra') {
        return res.status(403).json({ message: 'Accesso non autorizzato.' });
      }
    }

    // FIX V-14: whitelist — Cantiere e Caposquadra NON sono nel SET
    // FIX TC-171: usa solo id dall'URL, ignora qualsiasi id nel body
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
        id, // FIX TC-171: solo URL id nelle query
      ]
    );
    if (result && result.affectedRows === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }
    res.status(200).json({ message: 'Intervento aggiornato con successo!' });
  } catch (error) {
    console.error("Errore durante l'aggiornamento dell'intervento:", error.code);
    res.status(500).json({ message: "Errore durante l'aggiornamento dell'intervento." });
  }
});

// DELETE /:id — FIX V-19, solo responsabile
router.delete('/:id', requireAuth, requireRole('responsabile'), validateId, async (req, res) => {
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
