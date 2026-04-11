const mysql = require('mysql2');

const db = mysql.createConnection({
  host:        process.env.DB_HOST     || 'localhost',
  user:        process.env.DB_USER     || 'root',
  password:    process.env.DB_PASSWORD || '',
  database:    process.env.DB_NAME     || 'glt_segnaletica',
  dateStrings: true,
});

db.connect((err) => {
  if (err) {
    console.error('Errore di connessione al database:', err.code);
  } else {
    console.log('Connesso al database MySQL');
  }
});

module.exports = db;
