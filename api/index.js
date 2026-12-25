// Vercel Serverless Function for SmartCRM API
// Handles all /api/* and /store-api/* routes

import { createApp } from '../server/app.js';
import { connect } from '../server/files.js';
import { host, port as defaultPort, storePort } from '../server/core.js';

// MongoDB connection cache for Vercel
let connectionCache = null;
let connectionPromise = null;

// Load environment variables
import 'dotenv/config';

// HTTP method handlers
export async function GET(req) {
  return handleRequest(req, 'GET');
}

export async function POST(req) {
  return handleRequest(req, 'POST');
}

export async function PUT(req) {
  return handleRequest(req, 'PUT');
}

export async function DELETE(req) {
  return handleRequest(req, 'DELETE');
}

export async function PATCH(req) {
  return handleRequest(req, 'PATCH');
}

export async function OPTIONS(req) {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS, PATCH',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cookie',
    },
  });
}

async function handleRequest(req, method) {
  try {
    // Initialize connection if needed
    if (!connectionCache) {
      if (!connectionPromise) {
        connectionPromise = initializeConnection();
      }
      connectionCache = await connectionPromise;
    }

    // Parse URL
    const url = new URL(req.url);
    const path = url.pathname;
    
    // Determine if this is store API
    const isStoreApi = path.startsWith('/store-api/');
    
    // Extract API path
    const apiPath = path.replace(/^\/api\/?/, '/').replace(/^\/store-api\/?/, '/');
    
    // Get query params
    const searchParams = url.searchParams;
    const query = Object.fromEntries(searchParams.entries());
    
    // Get headers
    const headers = new Headers(req.headers);
    headers.delete('host');
    headers.delete('content-length');
    
    // Get body
    let body = null;
    const contentType = headers.get('content-type') || '';
    
    if (method !== 'GET' && method !== 'OPTIONS') {
      if (contentType.includes('application/json')) {
        try {
          body = await req.json().catch(() => null);
        } catch {}
      } else if (contentType.includes('multipart/form-data')) {
        const formData = await req.formData();
        body = Object.fromEntries(formData.entries());
      }
    }

    // Create Express-like request object
    const expressReq = {
      method,
      headers: Object.fromEntries(headers.entries()),
      body,
      params: {},
      query,
      cookies: parseCookies(headers.get('cookie') || ''),
      originalUrl: path + url.search,
      url: apiPath,
      is: (type) => contentType.includes(type),
      get: (header) => headers.get(header),
    };

    // Create response object
    const expressRes = {
      statusCode: 200,
      headers: {},
      body: null,
      setHeader(name, value) {
        this.headers[name] = value;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.body = data;
        this.headers['Content-Type'] = 'application/json';
      },
      send(data) {
        if (typeof data === 'string') {
          this.body = data;
        } else if (data !== undefined) {
          this.body = data;
          this.headers['Content-Type'] = 'application/json';
        }
      },
      end() {},
      redirect(status, url) {
        this.statusCode = status;
        this.headers['Location'] = url;
      },
      cookie(name, value, options = {}) {
        const cookieStr = serializeCookie(name, value, options);
        if (!this.headers['Set-Cookie']) {
          this.headers['Set-Cookie'] = [];
        }
        this.headers['Set-Cookie'].push(cookieStr);
      },
    };

    // Determine portal mode
    const mode = isStoreApi ? 'store' : 'crm';

    // Create Express app
    const app = createApp(connectionCache, {
      mode,
      serialize: () => async (fn) => fn(),
    });

    // Add static middleware
    const staticDir = mode === 'store' ? 'dist-store' : 'dist';
    app.use(express.static(staticDir, { index: mode === 'store' ? 'store.html' : 'index.html' }));

    // Handle request with Express app
    await new Promise((resolve) => {
      app(expressReq, expressRes, resolve);
    });

    // Build Vercel response
    const response = new Response(
      expressRes.body !== null ? JSON.stringify(expressRes.body) : expressRes.body || '',
      {
        status: expressRes.statusCode,
        headers: {
          ...expressRes.headers,
          'Access-Control-Allow-Origin': '*',
        },
      }
    );

    // Add cookies to response
    if (expressRes.headers['Set-Cookie']) {
      if (Array.isArray(expressRes.headers['Set-Cookie'])) {
        expressRes.headers['Set-Cookie'].forEach((cookie) => {
          response.headers.append('Set-Cookie', cookie);
        });
      } else {
        response.headers.set('Set-Cookie', expressRes.headers['Set-Cookie']);
      }
    }

    return response;

  } catch (error) {
    console.error('API Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
}

async function initializeConnection() {
  // Use MongoDB if MONGODB_URI is set
  const useMongoDB = process.env.MONGODB_URI && process.env.MONGODB_URI.startsWith('mongodb');
  
  if (useMongoDB) {
    try {
      // Import MongoDB connector
      const mongodb = await import('../server/mongodb.js');
      const db = await mongodb.connectToMongoDB();
      await mongodb.createIndexes(db);
      
      const names = [
        'users', 'sessions', 'products', 'photos', 'orders',
        'leads', 'tickets', 'reviews', 'tasks', 'shifts',
        'leaves', 'payslips', 'suppliers', 'purchases',
        'settings', 'notifications', 'audit',
      ];
      
      const collections = {};
      for (const name of names) {
        collections[name] = db.collection(name);
      }
      
      return {
        ...collections,
        close: async () => {
          await mongodb.closeConnection();
        },
      };
    } catch (error) {
      console.error('MongoDB connection failed:', error);
      return null;
    }
  }
  
  // Default to memory mode (no persistence on Vercel)
  return null;
}

// Cookie utilities
function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  
  cookieHeader.split(';').forEach((pair) => {
    const [name, value] = pair.trim().split('=');
    if (name && value) {
      cookies[name] = decodeURIComponent(value);
    }
  });
  
  return cookies;
}

function serializeCookie(name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  
  if (options.maxAge) {
    parts.push(`Max-Age=${options.maxAge}`);
  }
  if (options.expires) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }
  if (options.httpOnly) {
    parts.push('HttpOnly');
  }
  if (options.secure) {
    parts.push('Secure');
  }
  if (options.sameSite) {
    parts.push(`SameSite=${options.sameSite}`);
  }
  if (options.path) {
    parts.push(`Path=${options.path}`);
  }
  
  return parts.join('; ');
}

// Express mock for compatibility
const express = {
  Router() {
    return {
      use() {},
      post() {},
      get() {},
      put() {},
      delete() {},
      patch() {},
    };
  },
  json() {
    return (req, res, next) => next();
  },
  urlencoded() {
    return (req, res, next) => next();
  },
  static(dir, options) {
    return (req, res, next) => next();
  },
};
