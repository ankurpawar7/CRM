import { MongoClient } from 'mongodb';

// Don't use dotenv in production - Vercel injects env vars directly
// import 'dotenv/config';

let client = null;
let db = null;
let connectionPromise = null;

export async function connectToMongoDB() {
  if (db) return db;
  if (connectionPromise) return connectionPromise;

  const uri = process.env.MONGODB_URI;
  
  console.log('Attempting MongoDB connection...');
  console.log('MONGODB_URI exists:', Boolean(uri));
  console.log('NODE_ENV:', process.env.NODE_ENV);
  
  if (!uri || !uri.startsWith('mongodb')) {
    const error = new Error(
      `MONGODB_URI is not configured. Found: ${uri ? 'exists but invalid' : 'undefined'}`
    );
    console.error('MongoDB configuration error:', error.message);
    throw error;
  }

  connectionPromise = (async () => {
    try {
      console.log('Creating MongoDB client...');
      client = new MongoClient(uri, {
        connectTimeoutMS: 30000,
        socketTimeoutMS: 30000,
        serverSelectionTimeoutMS: 30000,
        maxPoolSize: 10,
        minPoolSize: 1,
        retryWrites: true,
        retryReads: true,
        w: 'majority',
      });
      
      console.log('Connecting to MongoDB...');
      await client.connect();
      console.log('✅ Connected to MongoDB Atlas');
      
      db = client.db(); // Uses database from URI
      console.log('Database name:', db.databaseName);
      
      return db;
    } catch (error) {
      connectionPromise = null;
      client = null;
      console.error('❌ MongoDB connection error:', error.message);
      console.error('Error code:', error.code);
      console.error('Error name:', error.name);
      throw error;
    }
  })();

  return connectionPromise;
}

export async function getCollection(name) {
  const database = await connectToMongoDB();
  return database.collection(name);
}

export async function closeConnection() {
  if (client) {
    await client.close();
    client = null;
    db = null;
    connectionPromise = null;
    console.log('MongoDB connection closed');
  }
}

// Create indexes on startup
export async function createIndexes(db) {
  try {
    // Users collection
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    
    // Shifts collection
    await db.collection('shifts').createIndex({ userId: 1, date: 1 }, { unique: true });
    await db.collection('shifts').createIndex({ userId: 1, open: 1 });
    
    // Payslips collection
    await db.collection('payslips').createIndex({ userId: 1, month: 1 }, { unique: true });
    
    // Products collection
    await db.collection('products').createIndex({ sku: 1 }, { unique: true });
    
    // Orders collection
    await db.collection('orders').createIndex({ userId: 1, requestKey: 1 }, { unique: true });
    await db.collection('orders').createIndex({ bankRef: 1 });
    
    // Sessions collection
    await db.collection('sessions').createIndex({ until: 1 }, { expireAfterSeconds: 0 });
    
    console.log('MongoDB indexes created');
  } catch (error) {
    console.error('Error creating indexes:', error.message);
  }
}
