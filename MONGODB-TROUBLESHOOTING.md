# 🔧 MongoDB Connection Troubleshooting

## Current Status

**Site:** https://crm-9f97.vercel.app/
**Error:** SSL/TLS alert internal error
**Environment Variables:** ✅ SET correctly

This SSL error means MongoDB is rejecting the connection, likely due to:
1. Wrong username/password
2. User doesn't exist or is disabled
3. User doesn't have correct permissions

---

## ✅ FIX STEPS

### STEP 1: Verify Network Access (You Already Did This)

Go to MongoDB Atlas → Network Access

Should show:
```
0.0.0.0/0  (Includes your IP address)
Status: Active
```

If not there, add it again.

---

### STEP 2: Check Database User

Go to: https://cloud.mongodb.com/

1. Click **"Database Access"** (left sidebar, under Security)
2. Look for user: **`crmedubridgedb_db_user`**

**Check:**
- ✅ User exists?
- ✅ Status is "Active" (not disabled)?
- ✅ Authentication Method: "SCRAM" or "Password"
- ✅ Database User Privileges: "Atlas Admin" or "Read and write to any database"

---

### STEP 3: Reset User Password (Most Likely Fix)

The password in your URI might not match what's in MongoDB Atlas.

**To reset:**

1. In "Database Access" page
2. Find user: `crmedubridgedb_db_user`
3. Click the **"..."** menu (three dots) or **"Edit"** button
4. Click **"Edit Password"**
5. Choose **"Set password manually"**
6. Enter new password: `crm19950` (or any password you want)
7. Click **"Update User"**

**Important:** Note the exact password you set!

---

### STEP 4: Update MongoDB URI in Vercel

After resetting the password in MongoDB Atlas:

1. Go to: https://vercel.com/ankurpawar7s-projects
2. Click your project
3. Settings → Environment Variables
4. Find **MONGODB_URI**
5. Click **"Edit"**
6. Update the connection string with the correct password:

```
mongodb+srv://crmedubridgedb_db_user:YOUR_NEW_PASSWORD@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority
```

Replace `YOUR_NEW_PASSWORD` with the password you just set!

7. Click **"Save"**
8. Go to **Deployments** → Click **"..."** → **"Redeploy"**

---

### STEP 5: Alternative - Create New User

If the user doesn't exist, create a new one:

1. In MongoDB Atlas, click **"Database Access"**
2. Click **"Add New Database User"**
3. Authentication Method: **"Password"**
4. Username: `smartcrm_user` (or any name)
5. Password: `secure_password_123` (choose a strong password)
6. Database User Privileges: Select **"Read and write to any database"**
7. Click **"Add User"**

Then update Vercel MONGODB_URI:
```
mongodb+srv://smartcrm_user:secure_password_123@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority
```

---

## 🧪 Test After Each Change

After updating:

1. **Wait 2 minutes** for Vercel to redeploy
2. **Test:** https://crm-9f97.vercel.app/api/health

**Expected:**
```json
{"ok":true,"portal":"crm","storage":"mongodb"}
```

**If still error:** Check Vercel function logs for details

---

## 🔍 Check Vercel Function Logs

To see the EXACT error:

1. Go to: https://vercel.com/ankurpawar7s-projects
2. Click your project
3. Click **"Deployments"**
4. Click the latest deployment
5. Click **"Functions"** tab
6. Click **"/api/index.mjs"**
7. Read the error logs

Look for messages like:
- "Authentication failed" → Wrong password
- "User not found" → User doesn't exist
- "Unauthorized" → Wrong permissions

---

## 📋 Checklist

- [ ] Network Access shows 0.0.0.0/0
- [ ] Database Access shows user: crmedubridgedb_db_user
- [ ] User status is "Active"
- [ ] User has "Read and write to any database" permission
- [ ] Password in MongoDB Atlas matches URI
- [ ] Updated MONGODB_URI in Vercel
- [ ] Redeployed on Vercel
- [ ] Waited 2-3 minutes
- [ ] Tested /api/health endpoint
- [ ] Checked Vercel function logs

---

## 🎯 Most Common Issues

### Issue 1: Wrong Password

**Symptoms:** SSL/TLS error
**Fix:** 
1. Reset password in MongoDB Atlas → Database Access
2. Update MONGODB_URI in Vercel with new password
3. Redeploy

### Issue 2: User Doesn't Exist

**Symptoms:** Authentication failed
**Fix:**
1. Create new user in Database Access
2. Update MONGODB_URI with new username/password
3. Redeploy

### Issue 3: Wrong Permissions

**Symptoms:** Unauthorized or access denied
**Fix:**
1. Edit user in Database Access
2. Change role to "Atlas Admin"
3. No need to redeploy (permissions apply immediately)

### Issue 4: Special Characters in Password

**Symptoms:** Authentication failed
**Fix:**
1. If password has special characters (@, #, %, etc.)
2. They must be URL-encoded in the connection string
3. Or use a simple password without special characters

---

## 🔐 Recommended MongoDB User Setup

Create a new user with these exact settings:

**Username:** `smartcrm_prod_user`
**Password:** `SmartCRM2024!` (choose your own secure password)
**Privileges:** "Read and write to any database"
**Network Access:** 0.0.0.0/0

**Connection String:**
```
mongodb+srv://smartcrm_prod_user:SmartCRM2024!@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority
```

Add this to Vercel environment variables and redeploy.

---

## 📞 Quick Actions

**Action 1: Reset Everything**

If nothing works, start fresh:

1. MongoDB Atlas → Database Access
2. Delete old user (if exists)
3. Create new user: `crm_user` / password: `password123`
4. Update Vercel MONGODB_URI:
   ```
   mongodb+srv://crm_user:password123@cluster0.zs3ihrh.mongodb.net/smartcrm?retryWrites=true&w=majority
   ```
5. Redeploy
6. Test

**Action 2: Use MongoDB Compass to Test**

Download MongoDB Compass and test your connection string locally:
1. Download: https://www.mongodb.com/try/download/compass
2. Open Compass
3. Paste your connection string
4. Click "Connect"
5. If it fails locally, the URI is wrong
6. If it works locally but fails on Vercel, check Vercel env vars

---

## ✅ Success Indicators

After fixing:

**At /api/health:**
```json
{"ok":true,"portal":"crm","storage":"mongodb"}
```

**In Vercel logs:**
```
✅ Connected to MongoDB Atlas
Database name: smartcrm
```

**At your site:**
- No 500 errors
- Login page works
- Can login and see dashboard

---

**Start here:** https://cloud.mongodb.com/ → Database Access → Edit User Password

**Then:** Update MONGODB_URI in Vercel → Redeploy → Test

🚀
