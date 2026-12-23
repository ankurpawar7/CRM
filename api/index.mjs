import serverless from 'serverless-http';
import { createApp } from '../server/app.js';
import { connect } from '../server/core.js';

let cachedDb = null;
let cachedApp = null;
let handler = null;
let initError = null;

async function getHandler() {
  if (handler) {
    return handler;
  }
  
  if (initError) {
    throw initError;
  }

  try {
    // Log environment check
    console.log('=== Vercel Serverless Function Starting ===');
    console.log('NODE_ENV:', process.env.NODE_ENV);
    console.log('VERCEL:', process.env.VERCEL);
    console.log('MONGODB_URI exists:', Boolean(process.env.MONGODB_URI));
    console.log('MONGODB_URI length:', process.env.MONGODB_URI?.length || 0);
    
    if (!process.env.MONGODB_URI) {
      const error = new Error('MONGODB_URI environment variable is not set in Vercel. Please add it in Settings > Environment Variables.');
      console.error('❌ CRITICAL:', error.message);
      initError = error;
      throw error;
    }
    
    // Connect to MongoDB
    if (!cachedDb) {
      console.log('Connecting to MongoDB...');
      cachedDb = await connect();
      console.log('✅ MongoDB connected successfully');
    }

    // Create Express app
    if (!cachedApp) {
      console.log('Creating Express app...');
      cachedApp = createApp(cachedDb, {
        mode: 'crm',
        trustProxy: 1,
        staticDir: null, // Vercel serves static files separately
      });
      console.log('✅ Express app created successfully');
    }

    // Create serverless handler
    console.log('Creating serverless handler...');
    handler = serverless(cachedApp, {
      binary: ['image/*', 'application/pdf', 'font/*']
    });
    console.log('✅ Serverless handler created');
    
    return handler;
  } catch (error) {
    console.error('❌ Error initializing handler:', error.message);
    console.error('Error stack:', error.stack);
    initError = error;
    throw error;
  }
}

export default async (req, res) => {
  try {
    console.log(`📥 ${req.method} ${req.url}`);
    
    // Get the serverless handler
    const handleRequest = await getHandler();
    
    // Handle the request
    return await handleRequest(req, res);
  } catch (error) {
    console.error('❌ Serverless function error:', error.message);
    console.error('Error stack:', error.stack);
    
    // Return detailed error
    return res.status(500).json({ 
      error: error.message,
      details: 'Check Vercel function logs for more information',
      envCheck: {
        MONGODB_URI: process.env.MONGODB_URI ? 'SET' : 'NOT SET',
        NODE_ENV: process.env.NODE_ENV || 'NOT SET'
      }
    });
  }
};
