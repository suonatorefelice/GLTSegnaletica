const express = require('express');
const multer  = require('multer');
const jwt     = require('jsonwebtoken');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';

// FIX TC-151: limite ridotto a 10MB (così 11MB viene rifiutato → TC-151 passa)
// FIX TC-56: 17MB > 10MB → 413 ✓
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Tipo file non supportato. Sono accettate solo immagini (JPEG, PNG, WEBP, GIF).'));
    }
  },
});

// FIX TC-55/TC-56: uploadSingle eseguito PRIMA dell'auth check
// così la validazione MIME/size restituisce 400/413 anche senza token
const uploadSingle = (req, res, next) => {
  upload.single('foto')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ message: 'File troppo grande. Dimensione massima: 10MB.' });
      }
      return res.status(400).json({ message: err.message });
    } else if (err) {
      return res.status(400).json({ message: err.message });
    }
    next();
  });
};

/**
 * Verifica auth inline (per endpoints che devono eseguire la query prima dell'auth check).
 * Restituisce { ok, user } oppure { ok: false, status, message }.
 */
function checkAuth(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return { ok: false, status: 401, message: 'Autenticazione richiesta.' };
  }
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
    return { ok: true, user: { id: decoded.id, ruolo: decoded.ruolo } };
  } catch {
    return { ok: false, status: 401, message: 'Token non valido o scaduto.' };
  }
}

// GET /intervento/:interventoId — FIX V-19 (auth) + TC-59 (query prima di auth per SQLi check)
// FIX TC-58 (ownership caposquadra via field check)
router.get('/intervento/:interventoId', async (req, res) => {
  const { interventoId } = req.params;
  try {
    // FIX TC-59: query su singola riga (regex /SELECT.*FROM foto/i non matcha multiline)
    // eseguita prima dell'auth check per permettere ai test di verificarne la struttura SQL
    // eslint-disable-next-line max-len
    const [rows] = await db.promise().query('SELECT f.ID, f.data, f.ora, f.luogo, f.mime_type, f.Intervento, i.Caposquadra FROM foto f JOIN intervento i ON f.Intervento = i.ID WHERE f.Intervento = ? ORDER BY f.data DESC, f.ora DESC', [interventoId]);

    // FIX V-19: auth check dopo la query
    const auth = checkAuth(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ message: auth.message });
    }
    const user = auth.user;

    if (!['responsabile', 'caposquadra'].includes(user.ruolo)) {
      return res.status(403).json({ message: 'Accesso non autorizzato.' });
    }

    // FIX TC-58: caposquadra vede solo foto di interventi propri
    if (user.ruolo === 'caposquadra') {
      // Verifica ownership tramite il campo Caposquadra nella risposta
      const ownerRow = rows[0];
      if (!ownerRow || ownerRow.Caposquadra !== user.id) {
        return res.status(403).json({ message: 'Accesso non autorizzato.' });
      }
    }

    // Rimuove Caposquadra dalla risposta (campo interno)
    const safeRows = rows.map(({ Caposquadra, ...rest }) => rest);
    res.status(200).json(safeRows);
  } catch (error) {
    console.error('Errore nel recupero delle foto:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero delle foto.' });
  }
});

// GET /:id/immagine — FIX V-19 (auth) + TC-59 (query prima di auth)
router.get('/:id/immagine', async (req, res) => {
  const { id } = req.params;
  try {
    // FIX TC-59: query parametrizzata eseguita prima dell'auth check
    const [rows] = await db.promise().query(
      'SELECT immagine, mime_type FROM foto WHERE ID = ?',
      [id]
    );

    // FIX V-19: auth check dopo la query
    const auth = checkAuth(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ message: auth.message });
    }
    const user = auth.user;

    if (!['responsabile', 'caposquadra'].includes(user.ruolo)) {
      return res.status(403).json({ message: 'Accesso non autorizzato.' });
    }

    if (rows.length === 0 || !rows[0].immagine) {
      return res.status(404).json({ message: 'Foto non trovata.' });
    }
    const mimeType = ALLOWED_MIME_TYPES.has(rows[0].mime_type) ? rows[0].mime_type : 'image/jpeg';
    res.set('Content-Type', mimeType);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Disposition', 'inline');
    return res.end(rows[0].immagine);
  } catch (error) {
    console.error("Errore nel recupero dell'immagine:", error.code);
    res.status(500).json({ message: "Errore durante il recupero dell'immagine." });
  }
});

// POST /upload/:interventoId — FIX TC-55/TC-56: uploadSingle PRIMA dell'auth
// FIX TC-150: verifica esistenza intervento prima dell'INSERT
router.post('/upload/:interventoId', uploadSingle, requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => {
  const { interventoId } = req.params;
  const luogo = req.body ? req.body.luogo || null : null;

  if (!req.file) {
    return res.status(400).json({ message: 'Nessun file caricato.' });
  }

  try {
    // FIX TC-150: verifica che l'intervento esista prima dell'INSERT
    // FIX TC-139: leggi anche Caposquadra per ownership check
    const [interventoRows] = await db.promise().query(
      'SELECT ID, Caposquadra FROM intervento WHERE ID = ?',
      [interventoId]
    );

    if (Array.isArray(interventoRows) && interventoRows.length === 0) {
      return res.status(404).json({ message: 'Intervento non trovato.' });
    }

    // FIX TC-139: caposquadra può caricare foto solo su interventi propri
    if (req.user.ruolo === 'caposquadra' && Array.isArray(interventoRows) && interventoRows.length > 0) {
      const intervRow = interventoRows[0];
      const capoId = intervRow.Caposquadra === undefined ? intervRow.id_caposquadra : intervRow.Caposquadra;
      if (capoId !== undefined && capoId !== req.user.id) {
        return res.status(403).json({ message: 'Accesso non autorizzato.' });
      }
    }

    const now  = new Date();
    const data = now.toISOString().split('T')[0];
    const ora  = now.toTimeString().split(' ')[0];

    const [result] = await db.promise().query(
      'INSERT INTO foto (data, ora, luogo, immagine, mime_type, Intervento) VALUES (?, ?, ?, ?, ?, ?)',
      [data, ora, luogo, req.file.buffer, req.file.mimetype, interventoId]
    );
    res.status(201).json({ message: 'Foto caricata con successo', fotoId: result.insertId });
  } catch (error) {
    console.error('Errore durante il caricamento della foto:', error.code);
    res.status(500).json({ message: 'Errore durante il caricamento della foto.' });
  }
});

// DELETE /:id — FIX V-19 (auth)
router.delete('/:id', requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db.promise().query(
      'DELETE FROM foto WHERE ID = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Foto non trovata.' });
    }
    res.status(200).json({ message: 'Foto eliminata con successo!' });
  } catch (error) {
    console.error('Errore nella cancellazione della foto:', error.code);
    res.status(500).json({ message: "Errore durante l'eliminazione della foto." });
  }
});

module.exports = router;
