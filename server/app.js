import { photoRoutes, serveProductPhoto } from './photos.js';
import express from 'express';
import { z } from 'zod';
import helmet from 'helmet';
import {
  settings,
  origin,
  storeOrigin,
  env,
  port,
  storePort,
  gatewayOn,
  emailOn,
  safeUser,
  check,
  writer,
  byId,
} from './core.js';
import { authenticate, authRoutes, accountRoutes } from './auth.js';
import { workRoutes } from './work.js';
import { storeRoutes } from './store.js';

async function catalog(c) {
  const [products, reviews, companyDoc] = await Promise.all([
    c.products
      .find({ active: true }, { projection: { reservations: 0, receipts: 0 } })
      .sort({ created: -1 })
      .toArray(),
    c.reviews
      .find({ status: 'Published' }, { projection: { email: 0 } })
      .sort({ created: -1 })
      .toArray(),
    c.settings.findOne({ _id: 'company' }),
  ]);
  const company = companyDoc || settings;
  return {
    products,
    reviews: reviews.map(({ userId, order, ...rest }) => rest),
    company: { name: company.name, hasUpi: Boolean(company.upi) },
    gatewayOn,
    gatewayTest: false,
  };
}
async function snapshot(c, user, extras = {}) {
  if (!user) return { user: null, emailOn, ...extras };
  const admin = user.role === 'admin',
    staff = user.role === 'employee',
    customer = user.role === 'customer';
  const own = { userId: user._id },
    scope = admin ? {} : own;
  const list = (name, filter = {}, projection = {}, limit = 0) =>
    c[name].find(filter, { projection }).sort({ created: -1 }).limit(limit).toArray();
  const data = {
    user,
    emailOn,
    gatewayOn,
    gatewayTest: false,
    ...extras,
    company: c.settings.findOne({ _id: 'company' }).then((s) => s || settings),
    notifications: list('notifications', own, {}, 60),
    tickets: list('tickets', scope),
    ...(admin || staff
      ? {
          shifts: list('shifts', scope),
          leaves: list('leaves', scope),
          tasks: list('tasks', scope),
          payslips: list('payslips', scope),
          leads: list('leads', scope),
        }
      : {}),
    ...(admin || customer
      ? {
          products: list('products', admin ? {} : { active: true }, {
            reservations: 0,
            receipts: 0,
          }),
          orders: list(
            'orders',
            { ...scope, status: { $ne: 'Reserving' } },
            admin ? { requestKey: 0 } : { requestKey: 0, bankRef: 0, verifiedBy: 0 },
          ),
          reviews: list(
            'reviews',
            admin ? {} : { $or: [own, { status: 'Published' }] },
            admin ? {} : { email: 0 },
          ).then((rows) =>
            rows.map((r) => {
              if (!admin && r.userId !== user._id) {
                delete r.userId;
                delete r.order;
              }
              return r;
            }),
          ),
        }
      : {}),
    ...(admin
      ? {
          users: list('users', {}, { ...safeUser, cart: 0, wishlist: 0 }),
          purchases: list('purchases'),
          suppliers: list('suppliers'),
          audit: list('audit', {}, {}, 100),
        }
      : {}),
  };
  const keys = Object.keys(data),
    values = await Promise.all(Object.values(data));
  return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
}
export function createApp(c, options = {}) {
  const mode = options.mode === 'store' ? 'store' : 'crm',
    store = mode === 'store',
    appPort = options.port ?? (store ? storePort : port),
    appOrigin = options.origin ?? (store ? storeOrigin : origin),
    cookieName = store ? 'crm_shop' : 'crm',
    allowedRoles = store ? ['customer'] : ['admin', 'employee'],
    staticDir = options.staticDir ?? (store ? 'dist-store' : 'dist'),
    indexFile = store ? 'store.html' : 'index.html',
    portalHint = store
      ? 'Employees and admins must sign in on the SmartCRM Portal (' + origin + ').'
      : 'Customers must sign in on the Customer Store website (' + storeOrigin + ').';
  const app = express(),
    api = express.Router(),
    serialize = options.serialize || writer();
  app.disable('x-powered-by');
  const trustProxy =
    options.trustProxy ??
    (env.NETLIFY || env.RENDER || env.RAILWAY_ENVIRONMENT || env.TRUST_PROXY ? 1 : 0);
  if (trustProxy) app.set('trust proxy', trustProxy);
  const extraOrigins = [env.APP_ORIGIN, env.CORS_ORIGIN, env.URL, env.DEPLOY_PRIME_URL]
    .flatMap((v) => (v ? String(v).split(',') : []))
    .map((v) => v.trim())
    .filter(Boolean);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: { 'upgrade-insecure-requests': null, 'img-src': ["'self'", 'data:'] },
      },
      strictTransportSecurity: env.SECURE_COOKIE === 'true' ? undefined : false,
    }),
  );
  app.use('/api', api);
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const hostHeader = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    const protoHeader = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
    const requestOrigin = hostHeader ? `${protoHeader}://${hostHeader}` : '';
    const allowed = [
      appOrigin,
      ...extraOrigins,
      ...(requestOrigin ? [requestOrigin] : []),
      ...(env.SECURE_COOKIE === 'true'
        ? []
        : ['http://127.0.0.1:' + appPort, 'http://localhost:' + appPort]),
    ];
    if (req.method !== 'GET') {
      check(
        !req.headers.origin || allowed.includes(req.headers.origin),
        'This site is not allowed to send requests.',
        403,
      );
      check(req.is('application/json'), 'Send JSON data.', 415);
    }
    next();
  });
  if (!store) {
    api.post(
      '/products/:id/photo',
      authenticate(c, cookieName, allowedRoles),
      (req, res, next) => {
        check(req.user?.role === 'admin', 'Administrator access required.', 403);
        next();
      },
      express.json({ limit: '3mb' }),
    );
  }
  api.use(express.json({ limit: '50kb' }));
  api.get('/health', async (req, res) => {
    res.json({
      ok: true,
      portal: mode,
      storage: process.argv.includes('--memory')
        ? 'memory'
        : env.MONGODB_URI?.startsWith('mongodb')
          ? 'mongodb'
          : 'local-file',
    });
  });
  if (store) {
    api.get('/catalog', async (req, res) => res.json(await catalog(c)));
    api.get('/photos/:id', serveProductPhoto(c, { publicOnly: true }));
  }
  api.use(authenticate(c, cookieName, allowedRoles));
  authRoutes(api, c, {
    cookieName,
    allowedRoles,
    allowRegister: store,
    allowContact: !store,
    portalHint,
  });
  const extras = store ? {} : { storeUrl: storeOrigin };
  api.get('/state', async (req, res) => res.json(await snapshot(c, req.user, extras)));
  api.use((req, res, next) => {
    check(req.user, 'Sign in to continue.', 401);
    next();
  });
  function post(path, roles, schema, handle) {
    api.post(path, async (req, res) => {
      check(
        roles === 'all' || roles.split(' ').includes(req.user.role),
        'You do not have access to this action.',
        403,
      );
      const body = schema.parse(req.body);
      const result = await serialize(async () => {
        const user = await byId(c, req.user._id);
        check(user?.active, 'Account is disabled.', 403);
        return handle({ user, body, ref: req.params.id });
      });
      res.json(result || { ok: true });
    });
  }
  if (!store) photoRoutes(api, post, c);
  accountRoutes(post, c);
  workRoutes(post, c);
  storeRoutes(post, c);
  api.use((req, res) => res.status(404).json({ error: 'Unknown API route.' }));
  if (staticDir) app.use(express.static(staticDir, { index: indexFile }));
  app.use((err, req, res, next) => {
    if (err instanceof z.ZodError) {
      const issue = err.issues[0];
      return res
        .status(400)
        .json({ error: [issue.path.join(' '), issue.message].filter(Boolean).join(' · ') });
    }
    if (err.code === 11000)
      return res.status(409).json({
        error:
          'This ' +
          ({
            email: 'email',
            sku: 'SKU',
            bankRef: 'bank reference',
            month: 'payslip',
            date: 'shift',
          }[Object.keys(err.keyPattern || {})[0]] || 'record') +
          ' already exists.',
      });
    if (err.expose && err.status)
      return res
        .status(err.status)
        .json({ error: err.type ? 'Invalid request body.' : err.message });
    console.error(req.method, req.path, err.name, err.code || '', err.stack?.split('\n')[1]);
    res.status(500).json({
      error: 'Unable to complete the request. Check the terminal and local file permissions.',
    });
  });
  return app;
}
