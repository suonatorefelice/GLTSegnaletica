const express = require('express');
const multer  = require('multer');
const db      = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 16 * 1024 * 1024 }, // 16MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Tipo file non supportato. Sono accettate solo immagini (JPEG, PNG, WEBP, GIF).'));
    }
  },
});

const uploadSingle = (req, res, next) => {
  upload.single('foto')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ message: 'File troppo grande. Dimensione massima: 16MB.' });
      }
      return res.status(400).json({ message: err.message });
    } else if (err) {
      return res.status(400).json({ message: err.message });
    }
    next();
  });
};

// GET /intervento/:interventoId — FIX V-19 (auth) + ownership check per caposquadra
router.get('/intervento/:interventoId', requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => {
  const { interventoId } = req.params;
  try {
    // Ownership check: caposquadra vede solo foto di interventi propri
    if (req.user.ruolo === 'caposquadra') {
      const [ownerCheck] = await db.promise().query(
        'SELECT ID FROM intervento WHERE ID = ? AND Caposquadra = ?',
        [interventoId, req.user.id]
      );
      if (ownerCheck.length === 0) {
        return res.status(403).json({ message: 'Accesso non autorizzato.' });
      }
    }

    const [rows] = await db.promise().query(
      `SELECT f.ID, f.data, f.ora, f.luogo, f.mime_type, f.Intervento
       FROM foto f
       JOIN intervento i ON f.Intervento = i.ID
       WHERE f.Intervento = ?
       ORDER BY f.data DESC, f.ora DESC`,
      [interventoId]
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero delle foto:', error.code);
    res.status(500).json({ message: 'Errore durante il recupero delle foto.' });
  }
});

// GET /:id/immagine — FIX V-19 (auth)
router.get('/:id/immagine', requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.promise().query(
      'SELECT immagine, mime_type FROM foto WHERE ID = ?',
      [id]
    );
    if (rows.length === 0 || !rows[0].immagine) {
      return res.status(404).json({ message: 'Foto non trovata.' });
    }
    res.set('Content-Type', rows[0].mime_type || 'image/jpeg');
    res.send(rows[0].immagine);
  } catch (error) {
    console.error("Errore nel recupero dell'immagine:", error.code);
    res.status(500).json({ message: "Errore durante il recupero dell'immagine." });
  }
});

// POST /upload/:interventoId — FIX V-19: requireAuth PRIMA di uploadSingle
router.post('/upload/:interventoId', requireAuth, requireRole('responsabile', 'caposquadra'), uploadSingle, async (req, res) => {
  const { interventoId } = req.params;
  const luogo = req.body.luogo || null;

  if (!req.file) {
    return res.status(400).json({ message: 'Nessun file caricato.' });
  }

  try {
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
