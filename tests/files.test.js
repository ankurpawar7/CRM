import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { connect, recentOrders } from '../server/files.js';
function fresh(t) {
  const dir = mkdtempSync(join(tmpdir(), 'smartcrm-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test('file mode persists across restart, restores dates and locks out a second writer', async (t) => {
  const dir = fresh(t);
  const first = await connect(dir);
  await assert.rejects(connect(dir), /already open/);
  const created = new Date();
  await first.orders.insertOne({ _id: 'o', created, total: 121, method: 'Cash on delivery' });
  assert.equal(recentOrders(dir)[0].INR, 121);
  first.close();
  const second = await connect(dir);
  assert.deepEqual((await second.orders.findOne({ _id: 'o' })).created, created);
  second.close();
  assert.equal(existsSync(join(dir, 'running.lock')), false);
});
test('corrupt files are never overwritten and startup releases the lock', async (t) => {
  const dir = fresh(t);
  const file = join(dir, 'smartcrm.json');
  writeFileSync(file, 'bad input');
  await assert.rejects(connect(dir), /untouched/);
  assert.equal(readFileSync(file, 'utf8'), 'bad input');
  assert.equal(existsSync(join(dir, 'running.lock')), false);
});
test('duplicate account rejected without changing stored data', async (t) => {
  const dir = fresh(t),
    c = await connect(dir);
  await c.users.insertOne({ _id: 'a', email: 'test@example.test' });
  await assert.rejects(c.users.insertOne({ _id: 'b', email: 'test@example.test' }), {
    code: 11000,
  });
  assert.equal(await c.users.countDocuments(), 1);
  c.close();
});
test('temporary sessions are isolated from saved accounts', async (t) => {
  const dir = fresh(t),
    c = await connect(dir);
  await c.users.insertOne({ _id: 'local', email: 'test@example.test' });
  const temp = await connect(null);
  assert.equal(await temp.users.countDocuments(), 0);
  await temp.users.insertOne({ _id: 'temp' });
  temp.close();
  assert.equal(await c.users.findOne({ _id: 'temp' }), null);
  c.close();
});
