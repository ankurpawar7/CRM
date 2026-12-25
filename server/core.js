import { scrypt, randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
export { connect } from './files.js';

// Environment detection
const isVercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true';
const isDev = process.env.NODE_ENV !== 'production';

// Port configuration - use Vercel's PORT if available
const vercelPort = process.env.PORT ? Number(process.env.PORT) : null;
const defaultPort = vercelPort || 5000;
const defaultStorePort = vercelPort ? vercelPort + 1 : 5001;

export const env = {};
export const host = '0.0.0.0',
  port = Number(process.env.SMARTCRM_PORT || defaultPort),
  storePort = Number(process.env.SMARTCRM_STORE_PORT || defaultStorePort);

// Origin configuration for Vercel
const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null;
const origin = vercelUrl || process.env.ORIGIN || 'http://localhost:' + port;
const storeOrigin = vercelUrl?.replace('://', '://store.') || process.env.STORE_ORIGIN || 'http://localhost:' + storePort;

export const emailOn = false,
  gatewayOn = false;
export const id = (prefix) => prefix + '-' + randomBytes(6).toString('hex').toUpperCase();
export const token = () => randomBytes(32).toString('hex');
export const digest = (value) => createHash('sha256').update(value).digest('hex');
const derive = promisify(scrypt);
export async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const key = await derive(password, salt, 64, { N: 32768, r: 8, p: 2, maxmem: 67108864 });
  return salt + ':' + key.toString('hex');
}
export async function matches(password, hash) {
  const encoded = await hashPassword(password, hash.split(':')[0]);
  return timingSafeEqual(Buffer.from(encoded), Buffer.from(hash));
}
export function check(valid, message, status = 400) {
  if (!valid) throw Object.assign(new Error(message), { status, expose: true });
}
export function found(value) {
  check(value, 'Record unavailable. Refresh the page and try again.', 404);
  return value;
}
export const txt = (max = 120, min = 1) => z.string().trim().min(min).max(max);
export const optional = (max = 120) => txt(max, 0).default('');
export const money = z.number().int().min(0).max(100000000);
export const password = z.string().min(10, 'Choose at least 10 characters.').max(128);
export const email = txt(200).toLowerCase().pipe(z.email());
export const date = z.iso.date();
export const safeUser = { password: 0, resetHash: 0, resetUntil: 0, authVersion: 0 };
export const row = (prefix, values) => ({ _id: id(prefix), created: new Date(), ...values });
export const newUser = async (role, name, email, password, extra = {}) =>
  row(role === 'employee' ? 'EMP' : role === 'admin' ? 'ADM' : 'CUS', {
    role,
    name,
    email,
    password: await hashPassword(password),
    active: true,
    authVersion: 1,
    phone: '',
    address: '',
    gst: '',
    cart: [],
    wishlist: [],
    ...extra,
  });
export const settings = { _id: 'company', name: 'SmartCRM', gst: '', address: '', upi: '' };
export const byId = (c, ref) => c.users.findOne({ _id: ref }, { projection: safeUser });
export const employee = async (c, ref) =>
  found(
    await c.users.findOne({ _id: ref, active: true, role: 'employee' }, { projection: safeUser }),
  );
export const notify = (c, userId, message, path) =>
  c.notifications.insertOne(row('MSG', { userId, message, path, read: false }));
export const audit = (c, user, action, ref) =>
  c.audit.insertOne(row('LOG', { actor: user.name, userId: user._id, action, ref }));
export async function change(collection, filter, values) {
  const result = await collection.findOneAndUpdate(
    filter,
    { $set: { ...values, updated: new Date() } },
    { returnDocument: 'after' },
  );
  check(result, 'Record unavailable or already updated. Please refresh.', 409);
  return result;
}
// Serialize dependent writes for this single-server, local file build.
export function writer() {
  let pending = Promise.resolve();
  return (fn) => {
    const job = pending.then(fn);
    pending = job.catch(() => {});
    return job;
  };
}
