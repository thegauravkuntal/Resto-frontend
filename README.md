# Restrosoft — Frontend

React + Vite frontend for **Restrosoft** (AIVENSYS Software Solutions), a MERN restaurant management app.

## Run locally

```bash
npm install
npm run dev
```

Runs on `http://localhost:5173` and proxies `/api` to `http://localhost:5000` (see `vite.config.js`).

**Vercel live demo (no backend/DB needed):** Root Directory = `frontend` (or repo root if imported standalone). `vercel.json` handles SPA routing. Leave `VITE_API_URL` empty — the app automatically runs in self-contained demo mode with sample data (resets on refresh). If a wrong `VITE_API_URL` was set earlier, remove it or set `VITE_DEMO=true` and **Redeploy**.

**Connecting a real backend later:** set `VITE_API_URL` to your deployed backend origin (e.g. `https://restro-backend.vercel.app`), unset `VITE_DEMO`, and **Redeploy** so it is baked into the build. Local dev needs no env vars (Vite proxies `/api` to `:5000`).

Requires the companion backend: https://github.com/thegauravkuntal/Restro-backend

## Features
- Role-based login (Admin/Owner, Waiter) with Dark / Light mode toggle (saved in browser)
- Horizons-inspired emerald dark admin theme, responsive desktop/tablet/mobile layout with slide-in mobile nav
- Dashboard with animated stats, 7-day sales bar chart, order-status donut
- POS Billing (dine-in table selection, takeaway, delivery), auto bill generation & print
- Orders, Kitchen/KOT, Tables, Menu, Customers, Inventory & Purchase, Reservations, Reports, Settings, Waiter View

## Demo logins (after running backend `npm run seed`)
- Admin: `admin@restrosoft.com` / `admin123`
- Waiter: `waiter@restrosoft.com` / `waiter123`
