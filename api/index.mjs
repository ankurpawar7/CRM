import serverless from 'serverless-http';
import { createApp } from '../server/app.js';
import { connect } from '../server/core.js';

let cachedDb = null;
let cachedApp = null;
let handler = null;

async function getHandler() {
  if (handler) {
    return handler;
  }

  try {
    // Connect to MongoDB
    if (!cachedDb) {
      console.log('Connecting to MongoDB...');
      cachedDb = await connect();
      console.log('MongoDB connected successfully');
    }

    // Create Express app
    if (!cachedApp) {
      console.log('Creating Express app...');
      cachedApp = createApp(cachedDb, {
        mode: 'crm',
        trustProxy: 1,
        staticDir: null, // Vercel serves static files separately
      });
      console.log('Express app created successfully');
    }

    // Create serverless handler
    handler = serverless(cachedApp, {
      binary: ['image/*', 'application/pdf', 'font/*']
    });
    
    return handler;
  } catch (error) {
    console.error('Error initializing handler:', error);
    throw error;
  }
}

export default async (req, res) => {
  try {
    console.log(`${req.method} ${req.url}`);
    
    // Get the serverless handler
    const handleRequest = await getHandler();
    
    // Handle the request
    return await handleRequest(req, res);
  } catch (error) {
    console.error('Serverless function error:', error);
    console.error('Error stack:', error.stack);
    
    // Return detailed error in development
    const isDev = process.env.NODE_ENV !== 'production';
    
    return res.status(500).json({ 
      error: isDev ? error.message : 'Internal server error',
      ...(isDev && { stack: error.stack })
    });
  }
};
