// Direct MongoDB connection for /api/state endpoint
import { MongoClient } from 'mongodb';

let cachedClient = null;

async function connectToDatabase() {
  if (cachedClient) {
    return cachedClient;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured');
  }

  console.log('Connecting to MongoDB...');
  const startTime = Date.now();
  
  const client = new MongoClient(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });

  await client.connect();
  const duration = Date.now() - startTime;
  console.log(`✅ Connected to MongoDB in ${duration}ms`);
  
  cachedClient = client;
  return client;
}

export default async (req, res) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('📥 GET /api/state');
    
    const client = await connectToDatabase();
    const db = client.db('smartcrm');
    
    // Get the state document
    const state = await db.collection('state').findOne({}) || {
      initialized: false,
      users: [],
      customers: [],
      tickets: [],
      products: [],
      orders: []
    };

    console.log('✅ State retrieved successfully');
    
    return res.status(200).json(state);
  } catch (error) {
    console.error('❌ Error in /api/state:', error.message);
    return res.status(500).json({ 
      error: 'Failed to retrieve state',
      message: error.message 
    });
  }
};
