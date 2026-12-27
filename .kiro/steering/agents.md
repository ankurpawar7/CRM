# [[file:AGENTS.md]]

---

## Project: SmartCRM

A full-stack CRM system with admin portal, customer store, and MongoDB Atlas backend.

### Tech Stack
- Frontend: React 19 + esbuild
- Backend: Express 5 + MongoDB
- Deployment: Vercel

### Current Status
- ✅ Admin Portal (admin@smartcrm.test / admin@19950)
- ✅ Customer Store (customer@smartcrm.test)
- ✅ Employee Portal (employee@smartcrm.test)

### Environment Variables
- `MONGODB_URI` - MongoDB Atlas connection string (REQUIRED for production)
- `NODE_ENV` - Set to `production` for deployment
- `SMARTCRM_PORT` - Admin portal port (default: 5000)
- `SMARTCRM_STORE_PORT` - Store portal port (default: 5001)

### Deployment
See `DEPLOY-VERCEL.md` for Vercel deployment instructions.

### Repository
https://github.com/ankurpawar7/CRM
