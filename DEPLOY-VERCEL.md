# Deploy SmartCRM to Vercel

This guide covers deploying SmartCRM to Vercel with MongoDB Atlas backend.

## Prerequisites

- A Vercel account (sign up at https://vercel.com)
- A MongoDB Atlas account (sign up at https://www.mongodb.com/cloud/atlas)
- Node.js 20 or newer installed locally (for building)

## Deployment Steps

### 1. Set up MongoDB Atlas (REQUIRED)

Vercel requires a database for data persistence. SmartCRM uses MongoDB Atlas.

1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free cluster (M0 free tier is sufficient for testing)
3. Create a database user with username and password
4. Get your connection string (format: `mongodb+srv://username:password@cluster.mongodb.net/smartcrm`)
5. Add your IP address to the whitelist or use `0.0.0.0/0` for development
6. Note: Vercel's IP addresses vary, so use `0.0.0.0/0` for production deployment

### 2. Prepare your project

1. Ensure all dependencies are installed:
   ```bash
   npm install
   ```

2. Test the build locally:
   ```bash
   npm run build
   ```

3. The build creates:
   - `dist/` - Admin portal (React)
   - `dist-store/` - Customer store (React)

### 3. Deploy to Vercel

#### Option A: Deploy via Vercel Dashboard (Recommended)

1. Go to https://vercel.com/new
2. Sign in with GitHub/GitLab/Bitbucket
3. Import your repository
4. Configure project:
   - **Root Directory**: Leave as default (root)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Add environment variables:
   - `MONGODB_URI` - Your MongoDB Atlas connection string
   - `NODE_ENV` - Set to `production`
6. Click Deploy

#### Option B: Deploy via Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# For production
vercel --prod
```

### 4. Configure Environment Variables

In your Vercel project settings, add these environment variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster.mongodb.net/smartcrm` |
| `NODE_ENV` | Environment | `production` |
| `SMARTCRM_PORT` | Admin portal port (optional) | `5000` |
| `SMARTCRM_STORE_PORT` | Store portal port (optional) | `5001` |

### 5. Update Frontend API URL

After deployment, update your frontend to use the Vercel API URL:

In `client/config.js`:
```javascript
// For Vercel deployment
export const API_URL = 'https://your-app-name.vercel.app';
```

## Architecture

### Vercel Serverless Functions

SmartCRM uses Vercel Serverless Functions for the API layer:

- **`/api/*`** - Admin and Employee portal API routes
- **`/store-api/*`** - Customer store API routes

### Database

- **MongoDB Atlas** for data persistence
- Connection pooling is handled automatically by Vercel
- Indexes are created automatically on first run

### Static Files

- Admin frontend: `dist/` (served as static files)
- Store frontend: `dist-store/` (served as static files)

## Limitations

1. **Cold Starts**: Vercel serverless functions may have cold starts on first request
2. **Timeout**: Functions have a maximum execution time (10s for Pro plan)
3. **Local Data**: The local JSON file storage is not available on Vercel
4. **Multi-Instance**: Vercel may run multiple instances; avoid in-memory state

## Troubleshooting

### Connection Errors

If you see MongoDB connection errors:

1. Verify your `MONGODB_URI` is correct
2. Check that your IP is whitelisted in MongoDB Atlas (use `0.0.0.0/0` for production)
3. Ensure the connection string doesn't include special characters

### Build Failures

If the build fails:

1. Check that all dependencies are in `package.json`
2. Verify Node.js version is >= 20
3. Try building locally first: `npm run build`

### CORS Errors

If you see CORS errors:

1. Ensure `Access-Control-Allow-Origin` headers are set (already configured in `vercel.json`)
2. Check your frontend's API URL points to the Vercel deployment

## Recommended Production Setup

1. **Custom Domain**: Set up a custom domain in Vercel
2. **HTTPS**: Enable HTTPS (automatic on Vercel)
3. **Database Backups**: Set up database backups in MongoDB Atlas
4. **Environment-Specific DB**: Use separate databases for dev, staging, production
5. **Monitoring**: Monitor logs in Vercel Dashboard
6. **Alerts**: Set up alerts for errors

## Cost Considerations

- **Vercel Pro**: $20/month (required for custom domains and more build minutes)
- **MongoDB Atlas M0**: Free (up to 512MB storage)
- **MongoDB Atlas M10+**: $9-96/month depending on size

## Support

For issues specific to:
- **Vercel**: Check [Vercel Documentation](https://vercel.com/docs)
- **MongoDB**: Check [MongoDB Documentation](https://docs.mongodb.com/)
- **SmartCRM**: Check the main README.md in the project root
