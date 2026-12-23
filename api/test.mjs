// Simple test endpoint to verify environment variables
export default async (req, res) => {
  try {
    const envVars = {
      MONGODB_URI: process.env.MONGODB_URI ? 'SET (length: ' + process.env.MONGODB_URI.length + ')' : 'NOT SET',
      NODE_ENV: process.env.NODE_ENV || 'NOT SET',
      SMARTCRM_PORT: process.env.SMARTCRM_PORT || 'NOT SET',
      SMARTCRM_STORE_PORT: process.env.SMARTCRM_STORE_PORT || 'NOT SET',
      VERCEL: process.env.VERCEL || 'NOT SET',
      VERCEL_ENV: process.env.VERCEL_ENV || 'NOT SET',
    };
    
    res.status(200).json({
      message: 'Environment variables check',
      environment: envVars,
      allEnvKeys: Object.keys(process.env).filter(k => k.includes('MONGO') || k.includes('SMART') || k.includes('VERCEL'))
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      stack: error.stack
    });
  }
};
