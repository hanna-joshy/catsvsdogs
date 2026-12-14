const express = require('express');
const client = require('prom-client');
const { MongoClient } = require('mongodb');

const app = express();
const title = process.env.APP_TITLE || 'Cats vs Dogs';
const version = process.env.APP_VERSION || 'v1';
const votes = { cats: 0, dogs: 0 };
let db = null;

client.collectDefaultMetrics();
const requests = new client.Counter({ name: 'http_requests_total', help: 'Total HTTP requests' });
app.use((req, res, next) => { requests.inc(); next(); });
app.use(express.urlencoded({ extended: false }));

async function count(pet) {
  return db ? db.collection('votes').countDocuments({ pet }) : votes[pet];
}

app.get('/', async (req, res) => {
  res.send(`<h1>${title} Voting</h1><p>Version: ${version}</p>
  <form method="post" action="/vote">
    <button name="pet" value="cats">Vote Cats</button>
    <button name="pet" value="dogs">Vote Dogs</button>
  </form>
  <p>Cats: ${await count('cats')} | Dogs: ${await count('dogs')}</p>`);
});

app.post('/vote', async (req, res) => {
  const { pet } = req.body;
  if (pet !== 'cats' && pet !== 'dogs') return res.status(400).send('Invalid vote');
  if (db) await db.collection('votes').insertOne({ pet });
  else votes[pet]++;
  res.redirect('/');
});

app.get('/health', (req, res) => res.json({ status: 'ok', version }));
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.send(await client.register.metrics());
});

async function start() {
  if (process.env.MONGO_URL) {
    const mongo = await MongoClient.connect(process.env.MONGO_URL);
    db = mongo.db('catsvsdogs');
    console.log('Connected to MongoDB');
  }
  app.listen(3000, () => console.log('Running on port 3000'));
}

if (require.main === module) start().catch((e) => { console.error(e); process.exit(1); });
module.exports = app;
