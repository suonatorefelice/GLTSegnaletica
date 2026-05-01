// middleware/auth.js
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';

/**
 * requireAuth — verifica token JWT da header Authorization: Bearer <token>
 * Popola req.user = { id, ruolo }
 */
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Autenticazione richiesta.', error: 'Unauthorized' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { id: decoded.id, ruolo: decoded.ruolo };
    next();
  } catch {
    return res.status(401).json({ message: 'Token non valido o scaduto.', error: 'Unauthorized' });
  }
}

/**
 * requireRole(...ruoli) — factory middleware RBAC, usare dopo requireAuth
 * Esempio: requireRole('responsabile') oppure requireRole('responsabile', 'caposquadra')
 */
function requireRole(...ruoli) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Autenticazione richiesta.' });
    }
    if (!ruoli.includes(req.user.ruolo)) {
      return res.status(403).json({ message: 'Accesso non autorizzato.', error: 'Forbidden' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
