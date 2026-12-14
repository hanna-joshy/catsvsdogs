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
  const cats = await count('cats');
  const dogs = await count('dogs');
  res.send(`<!DOCTYPE html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  body { font-family: Arial, sans-serif; background: #eef2ff; display: flex;
         justify-content: center; align-items: center; min-height: 100vh; margin: 0; }
  .card { background: white; padding: 32px 40px; border-radius: 16px; text-align: center;
          box-shadow: 0 8px 24px rgba(0,0,0,.1); }
  button { font-size: 20px; padding: 24px 28px; margin: 8px; border: 0; border-radius: 12px;
           color: white; cursor: pointer; }
  button span { display: block; font-size: 48px; }
  button b { display: block; font-size: 32px; margin-top: 8px; }
  .cats { background: #f97316; }
  .dogs { background: #2563eb; }
  button:hover { opacity: .85; }
  small { color: #666; }
</style>
<div class="card">
  <h1>${title} Voting</h1>
  <p>Pick your favourite</p>
  <form method="post" action="/vote">
    <button class="cats" name="pet" value="cats"><span>&#128049;</span>Vote Cats<b>${cats}</b></button>
    <button class="dogs" name="pet" value="dogs"><span>&#128054;</span>Vote Dogs<b>${dogs}</b></button>
  </form>
  <small>Version: ${version}</small>
</div>`);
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
