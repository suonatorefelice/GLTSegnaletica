const mysql = require('mysql2');

// FIX TC-44: usa createPool (non createConnection) per reconnect automatico
// e supporto a connessioni simultanee (max pool). waitForConnections abilita la coda.
const db = mysql.createPool({
  host:             process.env.DB_HOST     || 'localhost',
  user:             process.env.DB_USER     || 'root',
  password:         process.env.DB_PASSWORD || '',
  database:         process.env.DB_NAME     || 'glt_segnaletica',
  dateStrings:      true,
  waitForConnections: true,    // FIX TC-44: reconnect automatico su errore
  connectionLimit:  10,        // max connessioni simultanee nel pool
  queueLimit:       0,
  acquireTimeout:   10000,     // timeout acquisizione connessione
  connectTimeout:   10000,     // timeout connessione iniziale
});

// FIX TC-44: verifica connessione al startup (pool ping)
db.getConnection((err, connection) => {
  if (err) {
    console.error('Errore di connessione al database:', err.code);
  } else {
    console.log('Connesso al database MySQL (pool)');
    connection.release();
  }
});

module.exports = db;
