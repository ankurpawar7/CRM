# 🚀 Deploy SmartCRM to Vercel - Complete Guide

## ✨ Why Vercel is Better for Your Project

**Vercel hosts BOTH frontend AND backend together!**

✅ No need for separate Render deployment
✅ Frontend and backend on same domain (no CORS issues!)
✅ Automatic deployments from GitHub
✅ Free SSL certificate
✅ Serverless backend (scales automatically)

---

## 📋 What I've Prepared for You

### ✅ Files Created:

1. **`vercel.json`** - Vercel configuration
2. **`api/index.mjs`** - Serverless backend handler
3. **Updated `public/index.html`** - Set `window.__CRM_API_URL__ = ""`  (empty = same domain)
4. **Updated `package.json`** - Added `vercel-build` script

### ✅ How It Works:

```
Your Vercel Project:
├─ /                    → Frontend (React app from /dist)
└─ /api/*               → Backend (Express API as serverless function)
```

**Example:**
- `https://smartcrm.vercel.app/` → Your React frontend
- `https://smartcrm.vercel.app/api/state` → Your backend API

**Same domain = No CORS problems!** ✅

---

## 🚀 Step-by-Step Deployment

### STEP 1: Push Your Code to GitHub (1 minute)

```bash
cd "c:\Users\win 10\Documents\CRM"
git add .
git commit -m "Prepare for Vercel deployment"
git push origin main
```

---

### STEP 2: Deploy to Vercel (5 minutes)

#### 2.1 Go to Vercel

Open: https://vercel.com/

Click **"Sign Up"** or **"Log In"** (use GitHub login)

#### 2.2 Import Your Project

1. Click **"Add New..."** → **"Project"**
2. Find **"ankurpawar7/CRM"** in the list
3. Click **"Import"**

#### 2.3 Configure Your Project

You'll see a configuration screen:

**Project Name:** `smartcrm` (or any name you want)

**Framework Preset:** Select **"Other"**

**Root Directory:** `.` (keep as is)

**Build Command:** 
```
npm run vercel-build
```

**Output Directory:**
```
dist
```

**Install Command:**
```
npm install
```

#### 2.4 Add Environment Variables

Click **"Environment Variables"** section

Add these **4 variables**:

**Variable 1:**
```
Name:  MONGODB_URI
Value: mongodb+srv://crmedubridgedb_db_user:crm19950@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority
```

**Variable 2:**
```
Name:  NODE_ENV
Value: production
```

**Variable 3:**
```
Name:  SMARTCRM_PORT
Value: 5000
```

**Variable 4:**
```
Name:  SMARTCRM_STORE_PORT
Value: 5001
```

#### 2.5 Deploy

Click **"Deploy"** button

**Wait 2-3 minutes** - Watch the build logs

When done, you'll see: **"🎉 Congratulations!"**

---

### STEP 3: Get Your URL

After deployment:

1. You'll see your project URL: `https://smartcrm-abc123.vercel.app`
2. Click **"Visit"** to open your site
3. Your CRM should load! ✅

---

## 🧪 Testing Your Deployment

### Test 1: Frontend Loads

Open: `https://your-project.vercel.app/`

**Expected:** Login page displays with no 404 errors

### Test 2: Backend API Works

Open: `https://your-project.vercel.app/api/health`

**Expected:**
```json
{
  "ok": true,
  "portal": "crm",
  "storage": "mongodb"
}
```

### Test 3: Login Works

1. Go to your site
2. Login with your credentials
3. Dashboard should load with data from MongoDB

### Test 4: Data Persists

1. Create a new lead/task/ticket
2. Save it
3. Refresh the page
4. Data should still be there ✅

---

## 🏗️ Architecture on Vercel

```
┌─────────────────────────────────────────────┐
│  VERCEL DEPLOYMENT                          │
│  https://smartcrm.vercel.app               │
├─────────────────────────────────────────────┤
│                                             │
│  / (Root)                                   │
│  ├─ index.html                             │
│  ├─ main.js                                │
│  └─ main.css                               │
│                                             │
│  /api/* (Serverless Functions)             │
│  ├─ /api/state                             │
│  ├─ /api/health                            │
│  ├─ /api/auth/login                        │
│  └─ ... all other endpoints                │
│                                             │
└──────────────┬──────────────────────────────┘
               │
               │ Connects to
               ↓
┌─────────────────────────────────────────────┐
│  MONGODB ATLAS                              │
│  cluster0.zs3ihrh.mongodb.net              │
│                                             │
│  All your CRM data:                         │
│  ├─ users                                   │
│  ├─ tickets                                 │
│  ├─ tasks                                   │
│  ├─ leads                                   │
│  └─ ... all collections                     │
└─────────────────────────────────────────────┘
```

---

## 🔧 Configuration Files Explained

### vercel.json

```json
{
  "version": 2,
  "builds": [
    {
      "src": "api/index.mjs",
      "use": "@vercel/node"           // Serverless Node.js function
    },
    {
      "src": "package.json",
      "use": "@vercel/static-build",  // Build frontend
      "config": {
        "distDir": "dist"             // Output directory
      }
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/api/index.mjs"        // Route API calls to serverless function
    },
    {
      "src": "/(.*)",
      "dest": "/dist/$1"              // Route everything else to static files
    }
  ]
}
```

### api/index.mjs

This file wraps your Express app as a serverless function:

```javascript
import serverless from 'serverless-http';
import { createApp } from '../server/app.js';
import { connect } from '../server/core.js';

// Cache database connection and app instance
// (Vercel reuses serverless functions)
let cachedDb = null;
let cachedApp = null;

export default async (req, res) => {
  // Connect to MongoDB once, reuse connection
  if (!cachedDb) {
    cachedDb = await connect();
  }
  
  // Create Express app once, reuse it
  if (!cachedApp) {
    cachedApp = createApp(cachedDb);
  }
  
  // Handle the request
  const handler = serverless(cachedApp);
  return await handler(req, res);
};
```

### public/index.html

```html
<script>
  // Empty string = same domain (Vercel)
  window.__CRM_API_URL__ = "";
  
  // For local dev
  if (window.location.hostname === "localhost") {
    window.__CRM_API_URL__ = "http://localhost:5000";
  }
</script>
```

---

## 🎯 Key Advantages of Vercel

### 1. Same Domain = No CORS Issues

**Netlify + Render:**
```
Frontend: https://mysmartcrm.netlify.app
Backend:  https://smartcrm.onrender.com
Problem:  Need CORS configuration
```

**Vercel:**
```
Frontend: https://smartcrm.vercel.app/
Backend:  https://smartcrm.vercel.app/api/*
Benefit:  Same domain, no CORS needed!
```

### 2. Automatic Deployments

Push to GitHub → Vercel automatically rebuilds and deploys ✅

### 3. Preview Deployments

Every pull request gets its own preview URL for testing

### 4. Built-in Analytics

Track visitors, performance, and errors

---

## 🔄 Making Changes After Deployment

### Update Code:

```bash
# Make your changes
git add .
git commit -m "Your update message"
git push origin main
```

Vercel will automatically redeploy! (takes 1-2 minutes)

### Update Environment Variables:

1. Go to Vercel dashboard: https://vercel.com/dashboard
2. Select your project
3. Go to **Settings** → **Environment Variables**
4. Add/edit variables
5. Click **Save**
6. Redeploy: **Deployments** → **Redeploy** (or just push new code)

---

## 🐛 Troubleshooting

### Problem: Build fails on Vercel

**Check the build logs:**
1. Vercel Dashboard → Your Project → Deployments
2. Click on the failed deployment
3. Read the error message

**Common causes:**
- Missing dependencies: Run `npm install` locally first
- Build command wrong: Should be `npm run vercel-build`
- Node version: Vercel uses Node 20 by default (you need >=20)

### Problem: API returns 500 error

**Check serverless function logs:**
1. Vercel Dashboard → Your Project → Functions
2. Click on `/api/index.mjs`
3. View logs

**Common causes:**
- MongoDB connection failed: Check `MONGODB_URI` in environment variables
- Missing environment variables: Add all 4 variables

### Problem: Frontend loads but APIs fail

**Check:**
1. `window.__CRM_API_URL__` is set to `""` (empty string) in `public/index.html`
2. API routes are `/api/*` not just `/*`
3. MongoDB Atlas allows connections from anywhere (0.0.0.0/0)

### Problem: Data doesn't persist

**Check MongoDB Atlas:**
1. Go to https://cloud.mongodb.com/
2. Login
3. Check **Network Access** → Should allow 0.0.0.0/0
4. Check **Database Access** → User should have read/write permissions
5. Browse Collections → Should see your data

---

## 📊 Monitoring Your Deployment

### Vercel Dashboard

**URL:** https://vercel.com/dashboard

**What you can see:**
- Deployment status
- Build logs
- Function logs (serverless backend)
- Analytics (visitors, page views)
- Performance metrics

### MongoDB Atlas

**URL:** https://cloud.mongodb.com/

**What you can monitor:**
- Database size
- Number of operations
- Connection count
- Collections and documents

---

## 🎉 Success Checklist

After deployment, verify:

- [ ] Code pushed to GitHub
- [ ] Project imported to Vercel
- [ ] All 4 environment variables added
- [ ] Build completed successfully
- [ ] Site URL works: `https://your-project.vercel.app`
- [ ] API health check works: `/api/health` returns `{"ok":true}`
- [ ] No 404 errors in console
- [ ] Login page displays
- [ ] Can login successfully
- [ ] Dashboard loads with data
- [ ] Can create/edit records
- [ ] Data persists after refresh

---

## 🌟 Additional Features

### Custom Domain (Optional)

1. Buy a domain (e.g., from Namecheap, GoDaddy)
2. Vercel Dashboard → Your Project → **Settings** → **Domains**
3. Add your domain
4. Update DNS records (Vercel provides instructions)
5. Wait for DNS propagation (5-30 minutes)
6. Your site will be live at your custom domain!

### Vercel CLI (Optional)

Install Vercel CLI for local testing:

```bash
npm install -g vercel

# Run locally (simulates Vercel environment)
vercel dev

# Deploy from command line
vercel --prod
```

---

## 📚 Resources

**Vercel Documentation:**
- https://vercel.com/docs
- https://vercel.com/docs/serverless-functions/introduction

**MongoDB Atlas:**
- https://www.mongodb.com/docs/atlas/

**Your Project:**
- Repository: https://github.com/ankurpawar7/CRM
- Vercel Dashboard: https://vercel.com/dashboard

---

## ✨ Summary

**What We Did:**
1. ✅ Created `vercel.json` configuration
2. ✅ Created `api/index.mjs` serverless backend
3. ✅ Updated `public/index.html` for Vercel
4. ✅ Added `vercel-build` script to package.json

**What You Need to Do:**
1. Push code to GitHub
2. Import project to Vercel
3. Add 4 environment variables
4. Click Deploy

**Result:**
- ✅ Frontend and backend on same domain
- ✅ No CORS issues
- ✅ Automatic deployments
- ✅ All CRM features working
- ✅ MongoDB data preserved

**Total time: 10 minutes**

🎊 **Your SmartCRM will be live on Vercel!** 🎊
