import serverless from 'serverless-http';
import { connect, writer } from '../../server/core.js';
import { initialize } from '../../server/setup.js';
import { recoverOrders } from '../../server/store.js';
import { createApp } from '../../server/app.js';

/**
 * Normalize Netlify function paths (`/.netlify/functions/api/...` or `/...`)
 * so routes mounted under `/api` in Express always match.
 */
export function normalizeNetlifyEvent(event) {
  const rawPath = event?.path || '/';
  let path = rawPath;
  if (rawPath === '/.netlify/functions/api' || rawPath === '/.netlify/functions/api/') {
    path = '/api';
  } else if (rawPath.startsWith('/.netlify/functions/api/')) {
    path = '/api' + rawPath.slice('/.netlify/functions/api'.length);
  } else if (!rawPath.startsWith('/api/') && rawPath !== '/api') {
    path = '/api' + (rawPath.startsWith('/') ? rawPath : '/' + rawPath);
  }

  const sourceIp =
    event?.requestContext?.identity?.sourceIp ||
    event?.headers?.['x-nf-client-connection-ip'] ||
    event?.headers?.['x-forwarded-for']?.split(',')[0].trim() ||
    '127.0.0.1';

  return {
    ...event,
    path,
    requestContext: {
      ...event?.requestContext,
      identity: {
        ...event?.requestContext?.identity,
        sourceIp,
      },
    },
  };
}

/**
 * Create a reusable serverless handler that initializes persistence once per cold start.
 */
export function createNetlifyHandler(options = {}) {
  let wrapped = null;
  let pending = null;

  return async (event, context) => {
    if (context && 'callbackWaitsForEmptyEventLoop' in context) {
      context.callbackWaitsForEmptyEventLoop = false;
    }

    if (!options.connect && process.env.NETLIFY && !process.env.MONGODB_URI?.startsWith('mongodb')) {
      return {
        statusCode: 503,
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        body: JSON.stringify({
          error: 'Backend database not configured. Set MONGODB_URI in Netlify environment variables.',
        }),
      };
    }

    if (!wrapped) {
      if (!pending) {
        pending = (async () => {
          const c = await (options.connect ? options.connect() : connect());
          await initialize(c);
          await recoverOrders(c);
          const app = createApp(c, {
            mode: 'crm',
            staticDir: null,
            serialize: writer(),
            trustProxy: 1,
          });
          wrapped = serverless(app, { binary: ['image/*', 'application/octet-stream'] });
          return wrapped;
        })().catch((err) => {
          pending = null;
          throw err;
        });
      }
      await pending;
    }

    return wrapped(normalizeNetlifyEvent(event), context);
  };
}

const defaultHandler = createNetlifyHandler();
export const handler = (event, context) => defaultHandler(event, context);
