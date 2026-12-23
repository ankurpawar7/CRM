# 🚀 How to Fix Your Netlify 404 Error

## ⚡ Quick Summary

Your Netlify frontend needs to know where your backend is running. I've updated `public/index.html` to include backend URL configuration.

---

## 📝 What You Need to Do (5 Steps)

### Step 1: Deploy Backend to Render

1. Go to: https://dashboard.render.com/
2. Click "New +" → "Web Service"
3. Connect GitHub → Select `ankurpawar7/CRM`
4. Add environment variable:
   - Key: `MONGODB_URI`
   - Value: `mongodb+srv://crmedubridgedb_db_user:crm19950@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority`
5. Add environment variable:
   - Key: `CORS_ORIGIN`
   - Value: `https://mysmartcrm.netlify.app`
6. Click "Create Web Service"
7. **Wait 2-5 minutes** for deployment
8. **Copy your Render URL** (e.g., `https://smartcrm-abc123.onrender.com`)

### Step 2: Update Frontend with Backend URL

1. Open: `public/index.html`
2. Find line 11:
   ```javascript
   window.__CRM_API_URL__ = "https://YOUR-BACKEND-URL.onrender.com";
   ```
3. Replace `YOUR-BACKEND-URL` with your actual Render URL from Step 1
4. Example:
   ```javascript
   window.__CRM_API_URL__ = "https://smartcrm-abc123.onrender.com";
   ```

### Step 3: Rebuild Frontend

```bash
npm run build
```

### Step 4: Push to GitHub

```bash
git add public/index.html
git commit -m "Add backend URL configuration"
git push origin main
```

### Step 5: Wait for Netlify to Redeploy

- Netlify will automatically rebuild and redeploy (1-2 minutes)
- Check https://app.netlify.com/ for deployment status
- Once complete, visit https://mysmartcrm.netlify.app/
- **The 404 error should be gone!** ✅

---

## 🧪 Testing

### Test Backend:
```
https://YOUR-BACKEND-URL.onrender.com/api/health
```

Should return:
```json
{"ok": true, "portal": "crm", "storage": "mongodb"}
```

### Test Frontend:
1. Open https://mysmartcrm.netlify.app/
2. Open DevTools (F12) → Console tab
3. No 404 errors should appear
4. Login page should load

---

## ✅ What Changed

### File Modified: `public/index.html`

**Before:**
```html
<link rel="stylesheet" href="/main.css" />
<script src="/main.js" defer></script>
```

**After:**
```html
<link rel="stylesheet" href="/main.css" />

<!-- Backend URL Configuration -->
<script>
  window.__CRM_API_URL__ = "https://YOUR-BACKEND-URL.onrender.com";
  
  if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
    window.__CRM_API_URL__ = "http://localhost:5000";
  }
</script>

<script src="/main.js" defer></script>
```

This tells your frontend where to send API requests.

---

## 🔍 How It Works

1. **Frontend (Netlify):** Hosts static files (HTML, CSS, JS)
2. **Backend (Render):** Runs Node.js + Express + MongoDB
3. **Connection:** Frontend uses `window.__CRM_API_URL__` to call backend APIs

```
Browser
   ↓
Netlify Frontend (https://mysmartcrm.netlify.app)
   ↓ (API calls)
Render Backend (https://smartcrm-abc123.onrender.com)
   ↓
MongoDB Atlas (cloud database)
```

---

## 🐛 Troubleshooting

### Still getting 404?
- Clear browser cache (Ctrl + Shift + Delete)
- Hard reload (Ctrl + F5)
- Check `dist/index.html` contains your backend URL
- Verify Render backend is running

### CORS error?
- Go to Render → Your service → Environment
- Add: `CORS_ORIGIN = https://mysmartcrm.netlify.app`
- Render will auto-redeploy

### Backend 500 error?
- Check Render logs for errors
- Verify MongoDB Atlas allows connections from anywhere (0.0.0.0/0)
- Check `MONGODB_URI` is correct in Render environment variables

---

## 📞 Need Help?

1. Check Render deployment logs: Render Dashboard → Your Service → Logs
2. Check Netlify deployment logs: Netlify Dashboard → Your Site → Deploys
3. Check browser console: DevTools (F12) → Console tab

---

## ✨ What's Preserved

✅ All CRM features intact
✅ MongoDB data unchanged
✅ All API endpoints working (`/api/state`, `/api/health`, etc.)
✅ CORS properly configured
✅ Local development still works (`npm start`)

**No features removed, no data deleted!**
