import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { connect, digest, writer } from '../server/core.js';
import { setup } from '../server/setup.js';
import { createApp } from '../server/app.js';
import { confirmed, recoverOrders } from '../server/store.js';
import { month, day } from '../shared.js';

let crmServer, storeServer, c, crmBase, storeBase, accounts;

function agent(target) {
  let cookie = '';
  async function send(path, body, status = 200) {
    const baseUrl = typeof target === 'function' ? target() : target;
    const res = await fetch(baseUrl + path, {
      method: body ? 'POST' : 'GET',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    assert.equal(res.status, status, path + ' · ' + (data.error || res.status));
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return data;
  }
  return {
    post: send,
    state: () => send('/state'),
    login: async (role) => {
      const a = accounts.find((a) => a.role === role);
      return send('/auth/login', { role, login: a.email, password: a.password });
    },
  };
}
const admin = agent(() => crmBase),
  staff = agent(() => crmBase),
  customer = agent(() => storeBase),
  other = agent(() => storeBase);
before(async () => {
  c = await connect(null);
  accounts = await setup(c);
  const serialize = writer();
  crmServer = createApp(c, { mode: 'crm', serialize }).listen(0, '127.0.0.1');
  storeServer = createApp(c, { mode: 'store', serialize }).listen(0, '127.0.0.1');
  await Promise.all([once(crmServer, 'listening'), once(storeServer, 'listening')]);
  crmBase = 'http://127.0.0.1:' + crmServer.address().port + '/api';
  storeBase = 'http://127.0.0.1:' + storeServer.address().port + '/api';
  await admin.login('admin');
  await staff.login('employee');
  await customer.login('customer');
  await other.post('/auth/register', {
    email: 'fresh@example.test',
    name: 'New customer',
    password: 'example-only-123',
    role: 'admin',
  });
});
after(async () => {
  await Promise.all(
    [crmServer, storeServer]
      .filter(Boolean)
      .map((s) => new Promise((resolve) => s.close(resolve))),
  );
  c?.close();
});
test('setup keeps records, portals isolate roles, registration creates customers, and sessions revoke on logout', async () => {
  assert.deepEqual(await setup(c), []);
  const u = (await other.state()).user;
  assert.equal(u.role, 'customer');
  assert.ok(!('password' in u));
  assert.ok(!(await admin.state()).users.some((u) => 'password' in u));
  assert.equal((await staff.state()).products, undefined);
  assert.equal((await customer.state()).payslips, undefined);
  assert.ok((await admin.state()).users.some((x) => x.email === 'fresh@example.test'));
  await other.post('/employees', {}, 403);
  const custAcc = accounts.find((a) => a.role === 'customer');
  const admAcc = accounts.find((a) => a.role === 'admin');
  const crmGuest = agent(crmBase);
  await crmGuest.post('/auth/register', {
    email: 'blocked@example.test',
    name: 'Blocked User',
    password: 'example-only-123',
  }, 403);
  await crmGuest.post(
    '/auth/login',
    { login: custAcc.email, role: 'customer', password: custAcc.password },
    403,
  );
  const storeGuest = agent(storeBase);
  await storeGuest.post(
    '/auth/login',
    { login: admAcc.email, role: 'admin', password: admAcc.password },
    403,
  );
  const a = agent(storeBase);
  await a.post('/auth/login', { login: u.email, role: 'admin', password: 'example-only-123' }, 403);
  await a.post('/auth/login', { login: u.email, role: 'customer', password: 'example-only-123' });
  await a.post('/auth/logout', {});
  assert.equal((await a.state()).user, null);
  await a.post('/orders', {}, 401);
  await other.post('/account/password', {
    current: 'example-only-123',
    password: 'changed-only-123',
  });
  await a.post(
    '/auth/login',
    { login: u.email, role: 'customer', password: 'example-only-123' },
    401,
  );
  await a.post('/auth/login', { login: u.email, role: 'customer', password: 'changed-only-123' });
});
test('admin creates employees, limits payroll visibility and revokes disabled accounts', async () => {
  const { id } = await admin.post('/employees', {
    name: 'Test Staff',
    department: 'IT',
    salary: 40000,
    shift: 'General',
    password: 'temporary-test-2026',
    email: 'staff@example.test',
  });
  const a = agent(crmBase);
  await a.post('/auth/login', { role: 'employee', login: id, password: 'temporary-test-2026' });
  const slip = {
    userId: id,
    month: month(),
    basic: 20000,
    hra: 10000,
    allowances: 10000,
    bonus: 500,
    pf: 500,
    tax: 200,
  };
  await admin.post('/payroll', slip);
  await admin.post('/payroll', slip, 409);
  assert.equal((await a.state()).payslips[0].net, 39800);
  assert.equal((await staff.state()).payslips.length, 0);
  await admin.post('/users/' + id + '/access', { active: false });
  assert.equal((await a.state()).user, null);
});
test('attendance clock, breaks, leave validation, approvals and notifications', async () => {
  await staff.post('/shifts', { action: 'in' });
  await staff.post('/shifts', { action: 'in' }, 400);
  for (const action of ['pause', 'resume', 'out']) await staff.post('/shifts', { action });
  assert.equal((await staff.state()).shifts[0].open, false);
  const year = Number(day().slice(0, 4)) + 1;
  const l = { from: year + '-02-05', to: year + '-02-07', reason: 'Travel', type: 'Casual' };
  const { id } = await staff.post('/leaves', l);
  await staff.post('/leaves', l, 400);
  await staff.post('/leaves/' + id, { status: 'Approved' }, 403);
  await admin.post('/leaves/' + id, { status: 'Approved' });
  const s = await staff.state();
  assert.equal(s.leaves[0].status, 'Approved');
  assert.equal(s.leaves[0].days, 3);
  assert.ok(s.notifications.some((n) => n.message.includes('Approved')));
  await staff.post('/leaves', { ...l, from: year + '-01-01', to: year + '-01-10' }, 400);
});
test('enquiries, CRM assignment and task updates', async () => {
  const userId = (await staff.state()).user._id;
  await agent(crmBase).post(
    '/contact',
    { company: 'Inquiry Co', name: 'Alex', email: 'demo@example.test', notes: 'Call back' },
    201,
  );
  const lead = (await admin.state()).leads.find((l) => l.company === 'Inquiry Co');
  await admin.post('/leads/' + lead._id, { ...lead, userId, stage: 'Qualified' });
  await staff.post('/leads/' + lead._id + '/progress', { stage: 'Won', notes: 'Sold', due: '' });
  assert.equal((await admin.state()).leads.find((l) => l._id === lead._id).stage, 'Won');
  await admin.post('/tasks', { userId, title: 'Test follow-up', due: day() });
  const task = (await staff.state()).tasks.find((t) => t.title === 'Test follow-up');
  await staff.post('/tasks/' + task._id, { status: 'Done' });
  assert.equal((await admin.state()).tasks.find((t) => t._id === task._id).status, 'Done');
});
test('support and moderated reviews do not expose private records', async () => {
  const { id } = await other.post('/tickets', {
    subject: 'Delivery help',
    description: 'Private text',
    category: 'Complaint',
    priority: 'Urgent',
  });
  assert.ok(!(await customer.state()).tickets.some((t) => t._id === id));
  await admin.post('/tickets/' + id, {
    status: 'Resolved',
    priority: 'Normal',
    resolution: 'Replied',
  });
  assert.equal((await other.state()).tickets[0].resolution, 'Replied');
  await other.post('/reviews', { title: 'Feedback', rating: 4, review: 'Smooth order' });
  const rev = (await other.state()).reviews[0];
  assert.equal((await customer.state()).reviews.length, 0);
  await admin.post('/reviews/' + rev._id, { status: 'Published' });
  assert.equal((await customer.state()).reviews[0].userId, undefined);
});
const checkout = (p, method = 'Cash on delivery') => ({
  expectedTotal: p.price,
  address: 'Sample delivery address',
  phone: '9000000000',
  requestKey: randomUUID(),
  method,
});
test('checkout verifies price, isolates orders, handles duplicates and refunds, and restores stock', async () => {
  const p = (await customer.state()).products[0],
    productId = p._id;
  await customer.post('/wishlist', { productId });
  await customer.post('/cart', { productId, qty: 1 });
  const body = checkout(p);
  await customer.post('/orders', { ...body, expectedTotal: 1 }, 409);
  const { id } = await customer.post('/orders', body);
  assert.equal((await customer.post('/orders', body)).id, id);
  assert.equal((await c.products.findOne({ _id: productId })).stock, p.stock - 1);
  assert.equal((await customer.state()).user.cart.length, 0);
  const url = '/orders/' + id;
  await other.post(url + '/status', { status: 'Cancelled' }, 404);
  await customer.post(url + '/status', { status: 'Delivered' }, 403);
  for (const status of ['Packed', 'Shipped', 'Delivered'])
    await admin.post(url + '/status', { status });
  await admin.post(url + '/settle', { bankRef: 'COD-1001' });
  await customer.post(url + '/status', { status: 'Return requested' });
  await admin.post(url + '/status', { status: 'Returned' });
  await admin.post(url + '/refund', { refundRef: 'REF-1001' });
  assert.equal((await customer.state()).orders[0].payment, 'Refunded');
  assert.equal((await c.products.findOne({ _id: productId })).stock, p.stock);
});
test('UPI reference cannot confirm payment, payment link requires an exact server match', async () => {
  await admin.post('/settings', { name: 'Test Co', upi: 'example@bank' });
  const p = (await customer.state()).products[0];
  await customer.post('/cart', { productId: p._id, qty: 1 });
  const { id } = await customer.post('/orders', checkout(p, 'UPI')),
    url = '/orders/' + id;
  await customer.post(url + '/reference', { reference: '123456789012' });
  assert.equal((await customer.state()).orders[0].payment, 'Pending');
  await admin.post(url + '/status', { status: 'Packed' }, 400);
  await customer.post(url + '/settle', { bankRef: 'NOTALLOWED' }, 403);
  await admin.post(url + '/settle', { bankRef: 'BANK-1001' });
  assert.equal((await customer.state()).orders[0].payment, 'Paid');
  const link = {
    id: 'plink_test',
    reference_id: id,
    status: 'paid',
    amount: 10000,
    amount_paid: 10000,
    currency: 'INR',
  };
  const o = { linkId: link.id, _id: id, total: 100 };
  assert.ok(confirmed(link, o));
  assert.ok(!confirmed({ ...link, amount_paid: 1 }, o));
  assert.ok(!confirmed({ ...link, reference_id: 'wrong' }, o));
});
test('two checkouts cannot oversell one item and a purchase order adds stock once', async () => {
  const p = (await customer.state()).products[1],
    productId = p._id;
  await admin.post('/products/' + productId, { ...p, stock: 1 });
  for (const a of [customer, other]) await a.post('/cart', { productId, qty: 1 });
  const settled = await Promise.all(
    [customer, other].map(async (a) => {
      const result = await Promise.allSettled([a.post('/orders', checkout(p))]);
      return result[0].status;
    }),
  );
  assert.equal(settled.filter((x) => x === 'fulfilled').length, 1);
  assert.equal((await c.products.findOne({ _id: productId })).stock, 0);
  const supplierId = (await admin.state()).suppliers[0]._id;
  await admin.post('/purchases', { productId, supplierId, qty: 8, unitCost: 500 });
  const po = (await admin.state()).purchases[0];
  await admin.post('/purchases/' + po._id, { action: 'Receive' });
  await admin.post('/purchases/' + po._id, { action: 'Receive' }, 409);
  assert.equal((await c.products.findOne({ _id: productId })).stock, 8);
});
test('interrupted checkout restores reserved units on server restart', async () => {
  const p = (await customer.state()).products[0],
    id = 'ORD-RECOVERY';
  await c.orders.insertOne({
    _id: id,
    userId: 'test',
    status: 'Reserving',
    requestKey: randomUUID(),
    items: [{ productId: p._id, qty: 2 }],
  });
  await c.products.updateOne(
    { _id: p._id },
    { $inc: { stock: -2 }, $set: { ['reservations.' + id]: 2 } },
  );
  await recoverOrders(c);
  await recoverOrders(c);
  assert.equal((await c.products.findOne({ _id: p._id })).stock, p.stock);
  assert.equal(await c.orders.findOne({ _id: id }), null);
});
test('password recovery is one-time and invalidates previous sessions', async () => {
  const tmp = agent(storeBase),
    code = randomUUID().replaceAll('-', '').repeat(2);
  await tmp.post('/auth/register', {
    name: 'Recover Me',
    email: 'recover@example.test',
    password: 'first-test-password',
  });
  const user = (await tmp.state()).user;
  await c.users.updateOne(
    { _id: user._id },
    { $set: { resetHash: digest(code), resetUntil: new Date(Date.now() + 60000) } },
  );
  await agent(storeBase).post('/auth/reset', { code, password: 'updated-test-password' });
  assert.equal((await tmp.state()).user, null);
  await agent(storeBase).post('/auth/reset', { code, password: 'updated-test-password' }, 400);
  await tmp.post('/auth/login', {
    role: 'customer',
    login: user.email,
    password: 'updated-test-password',
  });
  assert.equal((await tmp.state()).user.email, user.email);
});
test('photo upload rejects invalid content and allows only admin changes', async () => {
  const p = (await customer.state()).products[0],
    path = '/products/' + p._id + '/photo';
  const image =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWM4c+bMfwAIMgNknhlgJQAAAABJRU5ErkJggg==';
  await customer.post(path, { image }, 404);
  await staff.post(path, { image }, 403);
  await admin.post(path, { image: 'data:image/png;base64,SGVsbG8=' }, 400);
  await admin.post(path, { image });
  assert.ok((await customer.state()).products.find((x) => x._id === p._id).photo);
  assert.equal((await fetch(storeBase + '/photos/' + p._id)).status, 200);
  await admin.post('/products/' + p._id + '/access', { active: false });
  assert.equal((await fetch(storeBase + '/photos/' + p._id)).status, 404);
  await admin.post('/products/' + p._id + '/access', { active: true });
  await admin.post(path, { image: '' });
  assert.equal((await customer.state()).products.find((x) => x._id === p._id).photo, null);
});
test('store catalog is public and guest cart merges safely on login', async () => {
  const catalog = await agent(storeBase).post('/catalog');
  assert.ok(catalog.products.length > 0);
  assert.equal(catalog.company.upi, undefined);
  assert.ok(catalog.reviews.every((r) => r.status === 'Published' && !r.userId && !r.order));
  assert.equal((await admin.post('/catalog', undefined, 404)).error, 'Unknown API route.');
  const p = catalog.products[0];
  await admin.post('/products/' + p._id + '/access', { active: false });
  assert.ok(!(await agent(storeBase).post('/catalog')).products.some((x) => x._id === p._id));
  await admin.post('/products/' + p._id + '/access', { active: true });
  const shopper = agent(storeBase);
  await shopper.post('/auth/register', {
    name: 'Guest Buyer',
    email: 'guestbuyer@example.test',
    password: 'guest-password-123',
  });
  const res = await shopper.post('/cart/merge', {
    items: [
      { productId: p._id, qty: 2 },
      { productId: 'SKU-MISSING', qty: 1 },
    ],
  });
  assert.equal(res.count, 2);
  assert.deepEqual(res.skipped, ['SKU-MISSING']);
  assert.equal((await shopper.state()).user.cart[0].qty, 2);
});
