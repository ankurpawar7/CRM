import { MongoClient } from 'mongodb';

// Vercel serverless MongoDB connection cache
// MongoDB connections should be cached across serverless invocations
let client = null;
let db = null;
let connectionPromise = null;

export async function getMongoDB() {
  if (db) return db;
  
  if (!connectionPromise) {
    connectionPromise = (async () => {
      const uri = process.env.MONGODB_URI;
      
      if (!uri) {
        throw new Error('MONGODB_URI environment variable is required for Vercel deployment');
      }
      
      // Check if this is a local development environment without Atlas
      if (!uri.startsWith('mongodb+srv://')) {
        throw new Error('Vercel requires MongoDB Atlas (mongodb+srv:// URI)');
      }
      
      const options = {
        maxPoolSize: 10,
        minPoolSize: 1,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      };
      
      client = new MongoClient(uri, options);
      await client.connect();
      db = client.db();
      
      // Create indexes if needed
      await createIndexes(db);
      
      console.log('Connected to MongoDB Atlas');
      return db;
    })();
  }
  
  return await connectionPromise;
}

export async function closeMongoDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
    connectionPromise = null;
    console.log('MongoDB connection closed');
  }
}

// Vercel serverless handler
export async function withMongoDB(handler) {
  try {
    const database = await getMongoDB();
    const result = await handler(database);
    
    // Don't close connection in Vercel - keep it warm for next invocation
    // closeMongoDB(); // Commented out to keep connection warm
    
    return result;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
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
    
    // Sessions collection (TTL index for auto-expiry)
    await db.collection('sessions').createIndex({ until: 1 }, { expireAfterSeconds: 0 });
    
    console.log('MongoDB indexes created/verified');
  } catch (error) {
    console.error('Error creating indexes:', error.message);
    // Don't throw - indexes may already exist
  }
}

// Helper to get collection by name
export async function getCollection(name) {
  const database = await getMongoDB();
  return database.collection(name);
}
