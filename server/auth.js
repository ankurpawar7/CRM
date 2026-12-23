import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';

import {
  env,
  hashPassword,
  matches,
  check,
  token,
  digest,
  newUser,
  txt,
  email,
  password,
  optional,
  safeUser,
  audit,
} from './core.js';

const cookieOptions = {
  httpOnly: true,
  secure: env.SECURE_COOKIE === 'true',
  sameSite: 'lax',
  path: '/',
};
const cookieProps = (req) => ({
  ...cookieOptions,
  secure:
    cookieOptions.secure ||
    Boolean(req.secure || req.get('x-forwarded-proto')?.split(',')[0].trim() === 'https'),
});
const readCookie = (req, cookieName) => {
  const value = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1);
  return value && /^[a-f0-9]{64}$/.test(value) ? value : '';
};
const sessionId = (req, cookieName = 'crm') => digest(readCookie(req, cookieName));
const throttle = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' },
});
const resetLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  legacyHeaders: false,
  message: { error: 'Please try again later.' },
});
async function issue(c, req, res, user, long = false, cookieName = 'crm') {
  const secret = token(),
    duration = long ? 7 * 86400000 : 12 * 3600000;
  await c.sessions.deleteOne({ _id: sessionId(req, cookieName) });
  await c.sessions.insertOne({
    _id: digest(secret),
    userId: user._id,
    version: user.authVersion,
    until: new Date(Date.now() + duration),
  });
  res.cookie(cookieName, secret, { ...cookieProps(req), maxAge: duration });
  res.json({ role: user.role });
}
export const authenticate =
  (c, cookieName = 'crm', allowedRoles = null) =>
  async (req, res, next) => {
    const s = await c.sessions.findOne({
      _id: sessionId(req, cookieName),
      until: { $gt: new Date() },
    });
    if (s) {
      const user = await c.users.findOne(
        {
          _id: s.userId,
          authVersion: s.version,
          active: true,
          ...(allowedRoles ? { role: { $in: allowedRoles } } : {}),
        },
        { projection: safeUser },
      );
      if (user) req.user = user;
    }
    next();
  };
const updatePass = async (c, filter, newPassword) => {
  const u = await c.users.findOneAndUpdate(
    filter,
    {
      $set: { password: await hashPassword(newPassword) },
      $unset: { resetHash: '', resetUntil: '' },
      $inc: { authVersion: 1 },
    },
    { returnDocument: 'after' },
  );
  check(u, 'This recovery link has expired or has already been used.');
  await c.sessions.deleteMany({ userId: u._id });
  return u;
};
export function authRoutes(
  api,
  c,
  {
    cookieName = 'crm',
    allowedRoles = ['admin', 'employee', 'customer'],
    allowRegister = true,
    allowContact = true,
    portalHint = '',
  } = {},
) {
  api.post('/auth/register', throttle, async (req, res) => {
    check(
      allowRegister,
      portalHint || 'Customer sign-up is available on the separate Customer Store website.',
      403,
    );
    const f = z.object({ name: txt(80, 2), email, password }).parse(req.body);
    const user = await newUser('customer', f.name, f.email, f.password);
    await c.users.insertOne(user);
    await issue(c, req, res, user, false, cookieName);
  });
  api.post('/auth/login', throttle, async (req, res) => {
    const f = z
      .object({
        role: z.enum(['admin', 'employee', 'customer']),
        login: txt(200),
        password: z.string().min(1).max(128),
        remember: z.boolean().optional(),
      })
      .parse(req.body);
    check(
      allowedRoles.includes(f.role),
      portalHint || 'This account must sign in on its dedicated portal.',
      403,
    );
    const key =
      f.role === 'employee' && !f.login.includes('@')
        ? { _id: f.login.toUpperCase() }
        : { email: f.login.toLowerCase() };
    const u = await c.users.findOne({ ...key, role: f.role, active: true });
    const ok = await matches(f.password, u?.password || '0'.repeat(32) + ':' + '0'.repeat(128));
    check(u && ok, 'Check your portal, email or employee ID, and password.', 401);
    await issue(c, req, res, u, f.remember, cookieName);
  });
  api.post('/auth/logout', async (req, res) => {
    await c.sessions.deleteOne({ _id: sessionId(req, cookieName) });
    res.clearCookie(cookieName, cookieProps(req)).json({ ok: true });
  });
  api.post('/auth/forgot', resetLimit, async (req, res) => {
    check(
      false,
      'Email recovery is off. Stop SmartCRM and use the local password reset command in START-HERE.txt.',
    );
  });
  api.post('/auth/reset', throttle, async (req, res) => {
    const f = z.object({ code: z.string().regex(/^[a-f0-9]{64}$/), password }).parse(req.body);
    await updatePass(
      c,
      { resetHash: digest(f.code), resetUntil: { $gt: new Date() }, active: true },
      f.password,
    );
    res.json({ ok: true });
  });
  if (allowContact) {
    api.post('/contact', resetLimit, async (req, res) => {
      const f = z
        .object({ company: txt(120), name: txt(80), email, notes: txt(1000) })
        .parse(req.body);
      await c.leads.insertOne({
        _id: 'CRM-' + token().slice(0, 12),
        created: new Date(),
        company: f.company,
        contact: f.name + ' · ' + f.email,
        notes: f.notes,
        stage: 'New Lead',
        value: 0,
        userId: '',
        due: '',
      });
      res.status(201).json({ ok: true });
    });
  }
  api.post('/account/password', throttle, async (req, res) => {
    check(req.user, 'Sign in to continue.', 401);
    const f = z.object({ current: z.string().min(1).max(128), password }).parse(req.body);
    const user = await c.users.findOne({ _id: req.user._id });
    check(await matches(f.current, user.password), 'Current password is incorrect.');
    const updated = await updatePass(c, { _id: user._id, password: user.password }, f.password);
    await issue(c, req, res, updated, false, cookieName);
  });
}
export function accountRoutes(post, c) {
  post(
    '/account/profile',
    'all',
    z.object({ name: txt(80, 2), phone: optional(25), address: optional(400), gst: optional(20) }),
    async ({ user, body }) => {
      await c.users.updateOne({ _id: user._id }, { $set: body });
    },
  );
  post('/account/read', 'all', z.object({}), async ({ user }) => {
    await c.notifications.updateMany({ userId: user._id, read: false }, { $set: { read: true } });
  });
  post(
    '/settings',
    'admin',
    z.object({
      name: txt(100),
      address: optional(400),
      gst: optional(20),
      upi: z.union([
        z.literal(''),
        z.string().regex(/^[a-z0-9._-]{2,100}@[a-z0-9.-]{2,50}$/i, 'Enter a valid UPI ID.'),
      ]),
    }),
    async ({ user, body }) => {
      await c.settings.updateOne({ _id: 'company' }, { $set: body }, { upsert: true });
      await audit(c, user, 'Updated company settings', 'company');
    },
  );
}
