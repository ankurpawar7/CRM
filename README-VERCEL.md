# SmartCRM on Vercel

This guide covers deploying SmartCRM to Vercel with MongoDB Atlas backend.

## Prerequisites

- A Vercel account (sign up at https://vercel.com)
- A MongoDB Atlas account (sign up at https://www.mongodb.com/cloud/atlas)
- Node.js 20 or newer installed locally

## Deployment Steps

### 1. Set up MongoDB Atlas

1. Create a MongoDB Atlas cluster (M0 free tier is sufficient for testing)
2. Create a database user with username and password
3. Get your connection string (format: `mongodb+srv://username:password@cluster.mongodb.net/database`)
4. Add your IP address to the whitelist or use `0.0.0.0/0` for development

### 2. Prepare your project

1. Copy the `MONGODB_URI` connection string from MongoDB Atlas
2. Set up environment variables in Vercel (see step 3)
3. Run `npm install` locally to ensure dependencies are installed
4. Run `npm run build` to test the build locally

### 3. Deploy to Vercel

#### Option A: Deploy via Vercel Dashboard

1. Go to https://vercel.com/new
2. Import your GitHub repository
3. Add environment variables:
   - `MONGODB_URI` - Your MongoDB Atlas connection string
   - `SMARTCRM_PORT` - Optional, defaults to 5000
   - `SMARTCRM_STORE_PORT` - Optional, defaults to 5001
   - `NODE_ENV` - Set to `production`
4. Click Deploy

#### Option B: Deploy via Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel prod
```

### 4. Configure Environment Variables

In your Vercel project settings, add these environment variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster.mongodb.net/smartcrm` |
| `SMARTCRM_PORT` | Admin portal port | `5000` |
| `SMARTCRM_STORE_PORT` | Store portal port | `5001` |
| `NODE_ENV` | Environment | `production` |

### 5. Update Frontend API URL

After deployment, update your frontend to use the Vercel API URL:

```javascript
// In client config
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://your-app.vercel.app/api';
```

## Architecture Notes

### Vercel Serverless Functions

SmartCRM uses Vercel Serverless Functions for the API layer:

- `/api/*` - Admin and Employee portal API routes
- `/store-api/*` - Customer store API routes

### Database Connection

- Uses MongoDB Atlas for data persistence
- Connection pooling is handled automatically by Vercel
- Consider using connection caching for better performance

### Static Files

- Frontend React app is built to `dist/` directory
- Store frontend is built to `dist-store/` directory
- Both are served as static assets

## Limitations

1. **Cold Starts**: Vercel serverless functions may have cold starts on first request
2. **Timeout**: Functions have a maximum execution time (10s for Pro plan)
3. **Local Data**: The local JSON file storage (`data/smartcrm.json`) is not available on Vercel
4. **Multi-Instance**: Vercel may run multiple instances; avoid in-memory state

## Troubleshooting

### Connection Errors

If you see MongoDB connection errors:

1. Verify your `MONGODB_URI` is correct
2. Check that your IP is whitelisted in MongoDB Atlas
3. Ensure the connection string doesn't include special characters that need escaping

### Build Failures

If the build fails:

1. Check that all dependencies are in `package.json`
2. Verify Node.js version is >= 20
3. Try building locally first: `npm run build`

### CORS Errors

If you see CORS errors:

1. Ensure `Access-Control-Allow-Origin` headers are set
2. Check your frontend's API URL points to the Vercel deployment

## Recommended Production Setup

1. Use a custom domain in Vercel
2. Enable HTTPS (automatic on Vercel)
3. Set up database backups in MongoDB Atlas
4. Use environment-specific databases (dev, staging, production)
5. Monitor logs in Vercel Dashboard
6. Set up alerts for errors

## Cost Considerations

- Vercel Pro plan: $20/month (required for custom domains and more build minutes)
- MongoDB Atlas M0 free tier: Free (up to 512MB storage)
- MongoDB Atlas M10+ tier: $9-96/month depending on size

## Support

For issues specific to:
- **Vercel**: Check [Vercel Documentation](https://vercel.com/docs)
- **MongoDB**: Check [MongoDB Documentation](https://docs.mongodb.com/)
- **SmartCRM**: Check the main README.md in the project root
