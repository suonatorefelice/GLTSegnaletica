const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const loginRoutes = require('./routes/loginRoutes');
const cantiereDashRoutes = require('./routes/cantiereDashRoutes');
const badgeRespRoutes = require('./routes/badgeRespRoutes');
const cantiereRoutes = require('./routes/cantiereRoutes');
const interventoRoutes = require('./routes/interventoRoutes');
const operaiRoutes = require('./routes/operaiRoutes');

const app = express();

app.use(cors());
app.use(bodyParser.json());

app.use('/api/login', loginRoutes);
app.use('/api/cantieriDash', cantiereDashRoutes);
app.use('/api/badge', badgeRespRoutes);
app.use('/api/cantieri', cantiereRoutes);
app.use('/api/interventi', interventoRoutes);
app.use('/api/operai', operaiRoutes);

app.get('/', (req, res) => {
  res.send('Server è attivo e funzionante!');
});

app.get('/api/debug', (req, res) => {
  res.json({
    env: process.env,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    nodeVersion: process.version,
  });
});

app.use((err, req, res, next) => {
  res.status(500).json({ error: err.message, stack: err.stack });
});

module.exports = app;
