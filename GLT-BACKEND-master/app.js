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
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    // Permette richieste senza origin (server-to-server, curl, test supertest)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
}));

// FIX TC-74: limite esplicito body a 1MB
app.use(express.json({ limit: '1mb' }));

// FIX V-04: endpoint /api/debug RIMOSSO completamente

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

// FIX V-10: error handler globale senza stack trace
app.use((err, req, res, next) => {
  console.error('Errore non gestito:', err.code || err.message);
  res.status(500).json({ message: 'Errore interno del server.' });
});

module.exports = app;
