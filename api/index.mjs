import serverless from 'serverless-http';
import { createApp } from '../server/app.js';
import { connect } from '../server/core.js';

let cachedDb = null;
let cachedApp = null;

async function getApp() {
  if (cachedApp) {
    return cachedApp;
  }

  if (!cachedDb) {
    cachedDb = await connect();
  }

  cachedApp = createApp(cachedDb, {
    mode: 'crm',
    trustProxy: 1,
    staticDir: null, // Vercel serves static files separately
  });

  return cachedApp;
}

export default async (req, res) => {
  try {
    const app = await getApp();
    const handler = serverless(app);
    return await handler(req, res);
  } catch (error) {
    console.error('Serverless function error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
