const express = require('express');
const multer = require('multer');
const db = require('../db/db');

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

// Middleware per gestire gli errori di multer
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

// Recupera tutte le foto di un intervento (senza blob immagine)
router.get('/intervento/:interventoId', async (req, res) => {
  const { interventoId } = req.params;
  try {
    const query = 'SELECT ID, data, ora, luogo, mime_type, Intervento FROM foto WHERE Intervento = ? ORDER BY data DESC, ora DESC';
    const [rows] = await db.promise().query(query, [interventoId]);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Errore nel recupero delle foto:', error);
    res.status(500).json({ message: 'Errore durante il recupero delle foto.' });
  }
});

// Serve l'immagine binaria di una foto
router.get('/:id/immagine', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.promise().query('SELECT immagine, mime_type FROM foto WHERE ID = ?', [id]);
    if (rows.length === 0 || !rows[0].immagine) {
      return res.status(404).json({ message: 'Foto non trovata.' });
    }
    res.set('Content-Type', rows[0].mime_type || 'image/jpeg');
    res.send(rows[0].immagine);
  } catch (error) {
    console.error("Errore nel recupero dell'immagine:", error);
    res.status(500).json({ message: "Errore durante il recupero dell'immagine." });
  }
});

// Carica una nuova foto per un intervento
router.post('/upload/:interventoId', uploadSingle, async (req, res) => {
  const { interventoId } = req.params;
  const luogo = req.body.luogo || null;

  if (!req.file) {
    return res.status(400).json({ message: 'Nessun file caricato.' });
  }

  try {
    const now = new Date();
    const data = now.toISOString().split('T')[0];
    const ora = now.toTimeString().split(' ')[0];
    const mimeType = req.file.mimetype;

    const query = 'INSERT INTO foto (data, ora, luogo, immagine, mime_type, Intervento) VALUES (?, ?, ?, ?, ?, ?)';
    const [result] = await db.promise().query(query, [data, ora, luogo, req.file.buffer, mimeType, interventoId]);
    res.status(201).json({ message: 'Foto caricata con successo', fotoId: result.insertId });
  } catch (error) {
    console.error('Errore durante il caricamento della foto:', error);
    res.status(500).json({ message: 'Errore durante il caricamento della foto.' });
  }
});

// Elimina una foto
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db.promise().query('DELETE FROM foto WHERE ID = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Foto non trovata.' });
    }
    res.status(200).json({ message: 'Foto eliminata con successo!' });
  } catch (error) {
    console.error('Errore nella cancellazione della foto:', error);
    res.status(500).json({ message: "Errore durante l'eliminazione della foto." });
  }
});

module.exports = router;
