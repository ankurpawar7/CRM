import test from 'node:test';
import assert from 'node:assert/strict';
import { connect } from '../server/core.js';
import { setup } from '../server/setup.js';
import { createNetlifyHandler, normalizeNetlifyEvent } from '../netlify/functions/api.mjs';

test('normalizeNetlifyEvent maps function and redirected paths to /api/*', () => {
  assert.equal(normalizeNetlifyEvent({ path: '/.netlify/functions/api' }).path, '/api');
  assert.equal(normalizeNetlifyEvent({ path: '/.netlify/functions/api/state' }).path, '/api/state');
  assert.equal(normalizeNetlifyEvent({ path: '/api/state' }).path, '/api/state');
  assert.equal(normalizeNetlifyEvent({ path: '/state' }).path, '/api/state');
});

test('Netlify handler serves /api/state, enforces Origin, and issues Secure cookies over HTTPS', async () => {
  let db;
  let adminAcc;
  const handler = createNetlifyHandler({
    connect: async () => {
      db = await connect(null);
      const seeded = await setup(db);
      adminAcc = seeded.find((a) => a.role === 'admin');
      return db;
    },
  });

  try {
    const stateRes = await handler({
      httpMethod: 'GET',
      path: '/.netlify/functions/api/state',
      headers: {
        host: 'mysmartcrm.netlify.app',
        'x-forwarded-proto': 'https',
      },
    });
    assert.equal(stateRes.statusCode, 200);
    assert.equal(JSON.parse(stateRes.body).user, null);

    const healthRes = await handler({
      httpMethod: 'GET',
      path: '/.netlify/functions/api/health',
      headers: {
        host: 'mysmartcrm.netlify.app',
        'x-forwarded-proto': 'https',
      },
    });
    assert.equal(healthRes.statusCode, 200);
    assert.equal(JSON.parse(healthRes.body).ok, true);

    const blockedRes = await handler({
      httpMethod: 'POST',
      path: '/.netlify/functions/api/contact',
      headers: {
        host: 'mysmartcrm.netlify.app',
        'x-forwarded-proto': 'https',
        origin: 'https://evil.example',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        company: 'Test',
        name: 'Alice',
        email: 'alice@example.test',
        notes: 'Blocked',
      }),
    });
    assert.equal(blockedRes.statusCode, 403);

    const loginRes = await handler({
      httpMethod: 'POST',
      path: '/.netlify/functions/api/auth/login',
      headers: {
        host: 'mysmartcrm.netlify.app',
        'x-forwarded-proto': 'https',
        origin: 'https://mysmartcrm.netlify.app',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        role: 'admin',
        login: adminAcc.email,
        password: adminAcc.password,
      }),
    });
    assert.equal(loginRes.statusCode, 200);
    const setCookie = loginRes.multiValueHeaders?.['set-cookie']?.[0] || loginRes.headers?.['set-cookie'];
    assert.ok(setCookie && setCookie.includes('Secure'), 'Expected Secure cookie over HTTPS');
    const cookieHeader = setCookie.split(';')[0];

    const authedStateRes = await handler({
      httpMethod: 'GET',
      path: '/.netlify/functions/api/state',
      headers: {
        host: 'mysmartcrm.netlify.app',
        'x-forwarded-proto': 'https',
        cookie: cookieHeader,
      },
    });
    assert.equal(authedStateRes.statusCode, 200);
    assert.equal(JSON.parse(authedStateRes.body).user.email, adminAcc.email);
  } finally {
    db?.close();
  }
});

test('Netlify handler reports 503 when MONGODB_URI is missing in Netlify runtime', async () => {
  const prevNetlify = process.env.NETLIFY;
  const prevUri = process.env.MONGODB_URI;
  process.env.NETLIFY = 'true';
  delete process.env.MONGODB_URI;
  try {
    const handler = createNetlifyHandler();
    const res = await handler({ httpMethod: 'GET', path: '/.netlify/functions/api/state', headers: {} });
    assert.equal(res.statusCode, 503);
    assert.match(JSON.parse(res.body).error, /MONGODB_URI/);
  } finally {
    if (prevNetlify === undefined) delete process.env.NETLIFY;
    else process.env.NETLIFY = prevNetlify;
    if (prevUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = prevUri;
  }
});
