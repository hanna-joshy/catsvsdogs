const test = require('node:test');
const assert = require('node:assert');
const app = require('./server');

test('health and home page work', async () => {
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  const health = await fetch(`${base}/health`);
  assert.strictEqual(health.status, 200);
  const home = await (await fetch(base)).text();
  assert.match(home, /Vote Cats/);
  server.close();
});
