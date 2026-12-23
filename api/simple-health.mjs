// Simple health check without database connection
export default async (req, res) => {
  res.status(200).json({
    ok: true,
    message: 'API is working',
    env: {
      NODE_ENV: process.env.NODE_ENV,
      MONGODB_URI_SET: Boolean(process.env.MONGODB_URI),
      MONGODB_URI_LENGTH: process.env.MONGODB_URI?.length || 0,
    },
    timestamp: new Date().toISOString()
  });
};
