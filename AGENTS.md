# AGENTS.md - SmartCRM Project Guide

## Project Overview

SmartCRM is a full-stack Customer Relationship Management system with:
- Admin Portal (Employee/Admin workspace)
- Customer Store (E-commerce)
- MongoDB Atlas backend
- React + Node.js stack

## Development Environment

- Node.js 20+ required
- MongoDB Atlas connection via `MONGODB_URI` environment variable
- Build with `npm run build`
- Start server with `node start.mjs`

## Directory Structure

```
CRM/
├── client/          # React frontend
├── server/          # Node.js backend
├── dist/           # Admin portal build
├── dist-store/     # Store portal build
├── data/           # Local data (smartcrm.json)
├── public/         # Static assets
├── api/            # Vercel API routes
└── tests/          # Integration tests
```

## Key Files

- `shared.js` - Shared constants and utilities
- `build.js` - Build configuration
- `vercel.json` - Vercel deployment config
- `server/app.js` - Express API routes
- `server/auth.js` - Authentication logic

## Database Schema

Collections: users, sessions, products, orders, leads, tickets, reviews, shifts, leaves, payslips, suppliers, purchases, settings, notifications, audit

## API Endpoints

- `/api/*` - Admin/Employee portal
- `/store-api/*` - Customer store

## Deployment

- Vercel: See `DEPLOY-VERCEL.md`
- MongoDB Atlas: Required for production

## Testing

```bash
npm test
```

## GitHub Repo
https://github.com/ankurpawar7/CRM
