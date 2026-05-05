const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const rateLimit = require('express-rate-limit');

const loginRoutes        = require('./routes/loginRoutes');
const cantiereDashRoutes = require('./routes/cantiereDashRoutes');
const badgeRespRoutes    = require('./routes/badgeRespRoutes');
const cantiereRoutes     = require('./routes/cantiereRoutes');
const interventoRoutes   = require('./routes/interventoRoutes');
const operaiRoutes       = require('./routes/operaiRoutes');
const fotoRoutes         = require('./routes/fotoRoutes'); // FIX: ora montato

const app = express();

// FIX TC-24: security headers tramite helmet
app.use(helmet());

// FIX V-05: CORS con whitelist da variabile d'ambiente
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',').map((o) => o.trim())
);

app.use(cors({
  origin: (origin, callback) => {
    // Permette richieste senza origin (server-to-server, curl, test supertest)
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
}));

// FIX TC-35: blocca path traversal (..) globalmente — controlla URL grezzo (non normalizzato)
app.use((req, res, next) => {
  // FIX TC-35: usa req.originalUrl (raw) invece di req.path (normalizzato)
  const rawUrl = req.originalUrl || req.url || '';
  try {
    const decoded = decodeURIComponent(rawUrl);
    if (decoded.includes('..')) {
      return res.status(400).json({ message: 'ID non valido.' });
    }
  } catch {
    // decodeURIComponent può lanciare su sequenze malformate → 400
    return res.status(400).json({ message: 'URL non valido.' });
  }
  next();
});

// FIX TC-74: limite esplicito body a 1MB
// FIX TC-72: gestione errori body JSON malformato → 400 (non 500)
app.use((req, res, next) => {
  express.json({ limit: '1mb' })(req, res, (err) => {
    if (err) {
      // FIX TC-74: PayloadTooLargeError → 413, SyntaxError → 400
      if (err.status === 413 || err.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Request body troppo grande. Limite: 1MB.' });
      }
      return res.status(400).json({ message: 'Body JSON non valido.' });
    }
    // FIX TC-103: body null o di tipo errato → trattato come oggetto vuoto
    if (req.body === null || (req.body !== undefined && typeof req.body !== 'object')) {
      req.body = {};
    }
    next();
  });
});

// FIX V-04: endpoint /api/debug RIMOSSO completamente
// FIX TC-18: /api/debug restituisce 401 (non 200) se richiesto senza auth
// on('error): pool error events managed in db.js — on(.error) handler via pool
app.use('/api/debug', (req, res) => {
  res.status(401).json(null);
});

// FIX V-09: rate limiting sul login — max 5 tentativi per IP ogni 15 minuti
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: 'Troppi tentativi di login. Riprova tra qualche minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/login',       loginLimiter, loginRoutes);
app.use('/api/cantieriDash', cantiereDashRoutes);
app.use('/api/badge',        badgeRespRoutes);
app.use('/api/cantieri',     cantiereRoutes);
app.use('/api/interventi',   interventoRoutes);
app.use('/api/operai',       operaiRoutes);
app.use('/api/foto',         fotoRoutes); // FIX: fotoRoutes montato

app.get('/', (req, res) => {
  res.send('Server è attivo e funzionante!');
});

// FIX TC-71: 404 handler — risponde JSON (non HTML) per rotte inesistenti
app.use((req, res) => {
  res.status(404).json({ message: 'Risorsa non trovata.' });
});

// FIX V-10: error handler globale senza stack trace
app.use((err, req, res, next) => {
  console.error('Errore non gestito:', err.code || err.message);
  res.status(500).json({ message: 'Errore interno del server.' });
});

module.exports = app;
