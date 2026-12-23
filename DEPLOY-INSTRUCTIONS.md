# How to Fix the 404 Error on Netlify

## Problem
Your Netlify site at `https://mysmartcrm.netlify.app` returns 404 for `/api/state` because:
- The backend server is not deployed
- `netlify.toml` has a placeholder URL that doesn't exist

## Solution: Deploy Backend to Render

### Step 1: Deploy to Render
1. Go to https://dashboard.render.com/
2. Sign in with GitHub
3. Click **"New +"** → **"Web Service"**
4. Click **"Connect a repository"** → Select `ankurpawar7/CRM`
5. Render will auto-detect `render.yaml`
6. Configure:
   - **Name**: `smartcrm` (or any name)
   - **Environment**: Node
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node start.mjs`
7. Click **"Advanced"** → **"Add Environment Variable"**:
   - **Key**: `MONGODB_URI`
   - **Value**: `mongodb+srv://crmedubridgedb_db_user:crm19950@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority`
8. Click **"Create Web Service"**
9. Wait 2-3 minutes for deployment to complete
10. **Copy your Render URL** (e.g., `https://smartcrm-xyz123.onrender.com`)

### Step 2: Update netlify.toml
Once you have your Render URL, update `netlify.toml`:

```toml
[[redirects]]
  from = "/api/*"
  to = "https://YOUR-ACTUAL-RENDER-URL.onrender.com/api/:splat"
  status = 200
  force = true
```

Replace `YOUR-ACTUAL-RENDER-URL` with your real Render URL.

### Step 3: Push Changes
```bash
git add netlify.toml
git commit -m "Fix API redirect with Render backend URL"
git push
```

Netlify will auto-redeploy with the correct redirect.

---

## Alternative: Deploy to Railway

1. Go to https://railway.app/
2. Click "New Project" → "Deploy from GitHub repo"
3. Select `ankurpawar7/CRM`
4. Add environment variable `MONGODB_URI`
5. Railway will auto-detect `railway.toml` and deploy
6. Copy your Railway URL and update `netlify.toml`

---

## Why This is Necessary

GitHub Pages and Netlify are **static hosting** - they can't run your Node.js backend.
You need a separate service (Render/Railway/Heroku) to run the Express server.

The architecture is:
- **Frontend (Netlify)**: `https://mysmartcrm.netlify.app` → serves React app
- **Backend (Render)**: `https://smartcrm-xyz.onrender.com` → runs Express + MongoDB
- **Redirect**: Netlify proxies `/api/*` requests to your Render backend
