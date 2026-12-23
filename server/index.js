import { initialize, resetPassword } from './setup.js';
import { connect, host, port, storePort, check, writer } from './core.js';
import { recentOrders } from './files.js';
import { createApp } from './app.js';
import { recoverOrders } from './store.js';
import { existsSync } from 'node:fs';
import 'dotenv/config';

// Check if using MongoDB Atlas
const useMongoDB = process.env.MONGODB_URI && process.env.MONGODB_URI.startsWith('mongodb');

const [action, arg] = process.argv.slice(2);
let c;
async function run() {
  if (action === '--orders') {
    const rows = recentOrders();
    if (rows.length) console.table(rows);
    else console.log('No local orders yet.');
    return;
  }
  if (action === '--check') {
    check(existsSync('data/smartcrm.json'), 'No saved file yet. Use node start.mjs to create one.');
    recentOrders();
    console.log('Local data file OK.');
    return;
  }
  if (action && !['--reset', '--empty', '--memory', '--setup'].includes(action))
    throw new Error('Run node start.mjs or see START-HERE.txt for commands.');
  const singlePort =
    process.env.SMARTCRM_SINGLE_PORT === 'true' ||
    Boolean(process.env.RENDER || process.env.RAILWAY_ENVIRONMENT);
  check(Number.isInteger(port) && port > 0 && port <= 65535, 'Check SMARTCRM_PORT. Try 5000.');
  if (!singlePort) {
    check(
      Number.isInteger(storePort) && storePort > 0 && storePort <= 65535 && storePort !== port,
      'Check SMARTCRM_STORE_PORT. Try 5001.',
    );
  }
  const memory = action === '--memory';

  if (useMongoDB && !memory) {
    console.log('SmartCRM | Connecting to MongoDB Atlas...');
  } else {
    console.log(
      'SmartCRM Offline | ' +
        (memory
          ? 'Temporary session. All changes disappear when you stop this window.'
          : 'Local file: data/smartcrm.json'),
    );
  }

  c = await connect(memory ? null : undefined);
  if (action === '--reset') {
    try {
      await resetPassword(c, arg);
    } finally {
      c.close();
    }
    return;
  }
  await initialize(c);
  check(
    await c.users.findOne({ role: 'admin' }),
    'Local file has no administrator. Check your backup.',
  );
  if (action === '--setup') {
    c.close();
    return;
  }
  await recoverOrders(c);
  const serialize = writer();
  const apps = [
    [createApp(c, { mode: 'crm', serialize }), port, 'SmartCRM Portal (Admin & Employee)'],
    ...(singlePort
      ? []
      : [[createApp(c, { mode: 'store', serialize }), storePort, 'Customer Store Website']]),
  ];
  const servers = apps.map(([app, p, label]) => [app.listen(p, host), p, label]);
  let closing = false;
  const shutdown = (code = 0) => {
    if (closing) return;
    closing = true;
    if (code) process.exitCode = code;
    let left = servers.length;
    const done = () => {
      if (--left === 0) c.close();
    };
    for (const [s] of servers) {
      if (s.listening) s.close(done);
      else done();
    }
  };
  for (const [s, p, label] of servers) {
    s.on('listening', () => console.log(label + ': http://localhost:' + p));
    s.on('error', (err) => {
      console.error(
        err.code === 'EADDRINUSE'
          ? 'Port ' + p + ' is busy. Stop the previous server with Ctrl+C first.'
          : 'Could not start the local server on port ' + p + '. ' + err.code,
      );
      shutdown(1);
    });
  }
  console.log('Keep this terminal open. Press Ctrl+C to stop.');
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => shutdown());
}
try {
  await run();
} catch (e) {
  c?.close();
  console.error(
    'SmartCRM Offline:',
    e.name === 'ZodError'
      ? 'Enter the local account email. Example: node start.mjs --reset admin@smartcrm.test'
      : e.message,
  );
  process.exitCode = 1;
}
