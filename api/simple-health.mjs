// Simple health check without database connection
export default async (req, res) => {
  console.log('📥 GET /api/simple-health');
  
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');
  
  res.status(200).json({
    ok: true,
    message: 'Vercel function is working',
    env: {
      NODE_ENV: process.env.NODE_ENV,
      MONGODB_URI_SET: Boolean(process.env.MONGODB_URI),
      MONGODB_URI_LENGTH: process.env.MONGODB_URI?.length || 0,
    },
    timestamp: new Date().toISOString()
  });
};
