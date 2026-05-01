// Variabili d'ambiente per i test — non usare in produzione
process.env.JWT_SECRET = 'test_jwt_secret_for_testing_only';
process.env.DB_HOST = 'localhost';
process.env.DB_USER = 'root';
process.env.DB_PASSWORD = 'test_db_password_not_real';
process.env.DB_NAME = 'glt_segnaletica';
process.env.ALLOWED_ORIGINS = 'http://localhost:5173';
