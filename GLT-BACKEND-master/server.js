const app = require('./app');

const port = 5001;

app.listen(port, () => {
  console.log(`Server in ascolto sulla porta ${port}`);
});
