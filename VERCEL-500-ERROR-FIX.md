# 🔧 Fix Vercel 500 Error

## ✅ Good News!

Your 404 error is FIXED! The message "🔗 Backend API URL: Same domain (Vercel)" confirms that:
- ✅ Frontend deployed successfully
- ✅ Backend URL configured correctly
- ✅ API calls are reaching your backend

The 500 error means your backend is running but encountering an error.

---

## 🔍 Common Causes of 500 Error

### 1. Missing Environment Variables ⚠️ (Most Common)

**Check if you added ALL 4 environment variables in Vercel:**

```
MONGODB_URI = mongodb+srv://crmedubridgedb_db_user:crm19950@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority

NODE_ENV = production

SMARTCRM_PORT = 5000

SMARTCRM_STORE_PORT = 5001
```

**How to check:**
1. Go to: https://vercel.com/dashboard
2. Select your project
3. Go to **Settings** → **Environment Variables**
4. Verify all 4 variables are there

**If any are missing:**
1. Click **"Add"**
2. Add the missing variable
3. Go to **Deployments** → Click the latest deployment → **Redeploy**

---

### 2. MongoDB Connection Failed

**Possible reasons:**
- Wrong `MONGODB_URI`
- MongoDB Atlas network access not configured
- MongoDB user doesn't have permissions

**Fix:**

**Step 1:** Check MongoDB Atlas Network Access
1. Go to: https://cloud.mongodb.com/
2. Login
3. Select your cluster (cluster0)
4. Click **"Network Access"** (left sidebar)
5. Check if **0.0.0.0/0** is in the IP Access List
6. If not, click **"Add IP Address"** → **"Allow Access from Anywhere"** → **"Confirm"**

**Step 2:** Verify MongoDB User Permissions
1. In MongoDB Atlas, click **"Database Access"** (left sidebar)
2. Find user: `crmedubridgedb_db_user`
3. Check permissions: Should have **"Read and write to any database"**
4. If not, click **"Edit"** → Select **"Atlas Admin"** or **"Read and write to any database"** → **"Update User"**

**Step 3:** Test MongoDB Connection
1. Copy your `MONGODB_URI`
2. Try connecting with MongoDB Compass or mongosh locally
3. If connection fails locally, the URI is wrong

---

### 3. serverless-http Package Issue

**Check if `serverless-http` is installed:**

Your `package.json` should have:
```json
"dependencies": {
  "serverless-http": "^4.0.0"
}
```

**If missing:**
```bash
npm install serverless-http
git add package.json package-lock.json
git commit -m "Add serverless-http dependency"
git push origin main
```

---

## 🔧 Quick Fix Steps

### Step 1: Check Vercel Logs

**This is the MOST IMPORTANT step!**

1. Go to: https://vercel.com/dashboard
2. Select your project
3. Click **"Deployments"**
4. Click on your latest deployment
5. Click **"Functions"** tab
6. Click on **"/api/index.mjs"**
7. **Read the error logs** - they tell you exactly what's wrong!

**Common error messages:**

**"Cannot find module"** → Missing dependency, run `npm install`

**"MongoServerError"** → MongoDB connection issue, check MongoDB Atlas

**"ECONNREFUSED"** → Can't connect to MongoDB, check network access

**"Unauthorized"** → Wrong MongoDB credentials, check `MONGODB_URI`

---

### Step 2: Update Environment Variables

1. Go to: https://vercel.com/dashboard
2. Your project → **Settings** → **Environment Variables**
3. Verify or add:

```
MONGODB_URI = mongodb+srv://crmedubridgedb_db_user:crm19950@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority

NODE_ENV = production

SMARTCRM_PORT = 5000

SMARTCRM_STORE_PORT = 5001
```

4. After adding/updating, **redeploy**:
   - Go to **Deployments**
   - Click latest deployment
   - Click **"Redeploy"** button

---

### Step 3: Test API Endpoints

**Test 1: Health Check**
```
https://your-project.vercel.app/api/health
```

**Expected response:**
```json
{
  "ok": true,
  "portal": "crm",
  "storage": "mongodb"
}
```

**If this works:** Your backend is fine, the issue is with `/api/state` specifically

**If this fails:** Backend isn't starting properly, check logs

---

## 🐛 Debugging Guide

### View Detailed Error Logs

**Method 1: Vercel Dashboard**
1. Dashboard → Your Project → **Functions**
2. Click `/api/index.mjs`
3. View real-time logs

**Method 2: Vercel CLI**
```bash
npm install -g vercel
vercel logs
```

---

## 🔄 I've Updated Your Code

I've improved `api/index.mjs` with:
- ✅ Better error logging
- ✅ Proper error handling
- ✅ Connection caching
- ✅ Detailed error messages

**To apply the fix:**
```bash
cd "c:\Users\win 10\Documents\CRM"
git add .
git commit -m "Fix Vercel 500 error - Improve error handling"
git push origin main
```

Vercel will auto-deploy in 2 minutes.

---

## 📊 Troubleshooting Checklist

Go through this checklist:

- [ ] All 4 environment variables added in Vercel
- [ ] `MONGODB_URI` is correct (no typos, complete string)
- [ ] MongoDB Atlas allows connections from 0.0.0.0/0
- [ ] MongoDB user has read/write permissions
- [ ] `serverless-http` is in package.json dependencies
- [ ] Latest code pushed to GitHub
- [ ] Vercel redeployed after adding env vars
- [ ] Checked Vercel function logs for specific error
- [ ] `/api/health` endpoint works

---

## ✅ Expected Behavior After Fix

**Console should show:**
```
🔗 Backend API URL: Same domain (Vercel)
```

**Network tab should show:**
```
GET /api/state → 200 OK
```

**Dashboard should load with:**
- Login page (if not logged in)
- Dashboard with data (if logged in)
- No 500 errors

---

## 🎯 Most Likely Solution

**90% of the time, the issue is:**

1. **Missing `MONGODB_URI` in Vercel environment variables**

**Fix:**
1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Add: `MONGODB_URI = mongodb+srv://crmedubridgedb_db_user:crm19950@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority`
3. Redeploy: Deployments → Latest → Redeploy

**Wait 2 minutes → Refresh your site → Should work!** ✅

---

## 📞 Need More Help?

**Check Vercel logs first!** They show the exact error.

**Common fixes:**
- Add missing environment variables
- Allow MongoDB network access from anywhere (0.0.0.0/0)
- Verify MongoDB URI is correct
- Ensure serverless-http is installed

**After applying any fix:**
1. Push code: `git push origin main`
2. Or redeploy: Vercel Dashboard → Deployments → Redeploy
3. Wait 2 minutes
4. Clear browser cache (Ctrl + Shift + R)
5. Test again

---

## 🎊 Once Fixed

Your SmartCRM will be fully operational on Vercel:
- ✅ No 404 errors
- ✅ No 500 errors
- ✅ Login works
- ✅ Dashboard loads with MongoDB data
- ✅ All features working

**You're almost there!** The 404 is fixed, just need to resolve the 500. Check those environment variables! 🚀
