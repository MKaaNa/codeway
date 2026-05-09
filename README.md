# Config Panel — Mobile App Configuration Management

A full-stack admin panel + REST API for managing mobile app runtime configuration.
Built with **Node.js + Express** (backend) and **Vue.js 3 + Vite** (frontend), backed by **Firebase / Firestore**.

## Live URLs

| Service | URL |
|---|---|
| **Admin Panel** | `https://YOUR_FRONTEND_URL.onrender.com` |
| **REST API** | `https://YOUR_BACKEND_URL.onrender.com` |
| **Health Check** | `https://YOUR_BACKEND_URL.onrender.com/health` |

> Replace the placeholder URLs above with your actual Render deployment URLs after deploy.

---

## Features

- **REST API** — `GET /api/config/:appId` returns default or country-specific config
- **Admin Panel** — Vue 3 SPA with Firebase Auth login and a responsive parameter table
- **Optimistic locking** — concurrent edits are safe; stale writes are rejected with HTTP 409
- **Country overrides** — per-country parameter values stored in a separate Firestore collection
- **AI suggestions** — OpenAI GPT-4o-mini proposes country-specific values for the top 5 GDP countries
- **Deployment-ready** — ships as two separate services ideal for Render's free tier

---

## Project Structure

```
config-panel/
├── backend/                  Node.js + Express API
│   ├── src/
│   │   ├── app.js            Express app (CORS, routes, error handler)
│   │   ├── firebase.js       Firebase Admin SDK initialisation
│   │   ├── middleware/
│   │   │   ├── firebaseAuth.js   Bearer token verification
│   │   │   └── apiKeyAuth.js     X-API-Key check for GET endpoints
│   │   ├── routes/
│   │   │   └── config.routes.js  GET, PUT, and /suggestions routes
│   │   └── services/
│   │       ├── firestore.service.js  Firestore CRUD + optimistic locking
│   │       └── openai.service.js     GPT-4o-mini suggestion generator
│   ├── server.js             Entry point
│   ├── package.json
│   └── .env.example
│
└── frontend/                 Vue 3 + Vite SPA
    ├── src/
    │   ├── firebase.js           Firebase Web SDK initialisation
    │   ├── main.js               App bootstrap (Pinia + Vue Router)
    │   ├── App.vue
    │   ├── router/index.js       Routes + auth guard
    │   ├── stores/auth.store.js  Pinia auth store
    │   ├── services/api.service.js  Axios API client (auto-attaches token)
    │   ├── assets/main.css       Global design system styles
    │   ├── views/
    │   │   ├── SignIn.vue        Login page
    │   │   └── Dashboard.vue     Parameter management panel
    │   └── components/
    │       ├── EditParameterModal.vue      Inline parameter editor
    │       ├── CountryAudienceModal.vue    Country-specific overrides
    │       └── AISuggestModal.vue          AI suggestions viewer + one-click apply
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── .env.example
```

---

## Firestore Data Model

```
configs/
  {appId}/
    parameters:  { freeUsageLimit: 5, supportEmail: "...", ... }
    version:     3          ← incremented on every PUT (optimistic locking)
    updatedAt:   "2024-01-15T10:30:00.000Z"

countryOverrides/
  {appId}_{COUNTRY}/        e.g.  "codeway_TR"
    parameters:  { btnText: "Şimdi Dene!" }
    updatedAt:   "2024-01-15T11:00:00.000Z"
```

---

## Prerequisites

- **Node.js** ≥ 18
- A **Firebase project** with:
  - Firestore enabled (Native mode)
  - Authentication enabled (Email/Password sign-in provider)
  - A service account key (JSON) for the backend
  - A Web app registered (for the frontend SDK)
- An **OpenAI API key** (for the `/suggestions` endpoint)

---

## Local Setup

### 1 — Clone & install

```bash
git clone <your-repo-url>
cd config-panel

# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2 — Configure environment variables

**Backend**

```bash
cd backend
cp .env.example .env
```

Edit `.env`:

| Variable | Description |
|---|---|
| `PORT` | Port to listen on (default `3000`) |
| `FRONTEND_URL` | CORS origin for the admin panel |
| `API_KEY` | Static key mobile clients send in `X-API-Key` |
| `FIREBASE_SERVICE_ACCOUNT` | Full service account JSON as a single-line string |
| `OPENAI_API_KEY` | Your OpenAI API key |

How to get `FIREBASE_SERVICE_ACCOUNT`:
1. Firebase Console → Project Settings → Service Accounts → **Generate new private key**
2. Download the JSON file
3. Minify it to a single line (e.g. `jq -c . service-account.json`)
4. Paste the whole string as the env var value

**Frontend**

```bash
cd frontend
cp .env.example .env
```

Edit `.env`:

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend base URL (`http://localhost:3000` locally) |
| `VITE_API_KEY` | Same value as `API_KEY` in the backend |
| `VITE_FIREBASE_*` | Firebase Web SDK config (from Firebase Console → Project Settings → Your apps) |
| `VITE_DEFAULT_APP_ID` | App ID pre-loaded on the dashboard |

### 3 — Seed initial data (optional)

You can create an initial config document directly in the Firebase Console under:
`Firestore → configs → <your-app-id>`

Example document:
```json
{
  "parameters": {
    "freeUsageLimit": 5,
    "supportEmail": "support@codeway.co",
    "privacyPage": "https://codeway.com/privacy_en.html",
    "minimumVersion": "1.0",
    "latestVersion": "2.1",
    "compressionQuality": 0.7,
    "btnText": "Try now!",
    "paywallStructure": "{\"products\":[\"plantapp_weekly\"],\"layoutType\":\"custom_layout\",\"is_ft_active\":true}",
    "placeholderText": "Show me the diseased parts."
  },
  "version": 1,
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### 4 — Run locally

```bash
# Terminal 1 — backend
cd backend
npm run dev      # nodemon, auto-restart on changes

# Terminal 2 — frontend
cd frontend
npm run dev      # Vite dev server at http://localhost:5173
```

The Vite dev server proxies all `/api/*` requests to `http://localhost:3000`, so no CORS issues during development.

---

## API Reference

All endpoints live under `/api/config`.

### `GET /api/config/:appId`
Returns the configuration for an app.

**Auth:** `X-API-Key: <your-api-key>` header

**Query params:**
- `country` _(optional)_ — ISO-2 country code (e.g. `TR`). If a country override exists, its parameters are merged on top of the defaults.

**Response 200:**
```json
{
  "parameters": { "freeUsageLimit": 5, "btnText": "Try now!", ... },
  "version": 3,
  "updatedAt": "2024-01-15T10:30:00Z"
}
```

---

### `PUT /api/config/:appId`
Updates the main config or a country-level override.

**Auth:** `Authorization: Bearer <firebase-id-token>`

**Body (main config update):**
```json
{
  "parameters": { "freeUsageLimit": 10, "btnText": "Start now!" },
  "version": 3
}
```

**Body (country override):**
```json
{
  "parameters": { "btnText": "Şimdi Başla!" },
  "country": "TR"
}
```

**Response 200:** `{ "success": true, "version": 4 }`

**Response 409 (version conflict):**
```json
{ "error": "Config was modified by another user...", "serverVersion": 4 }
```

---

### `GET /api/config/:appId/suggestions`
Generates AI-powered country-specific parameter suggestions using GPT-4o-mini.

**Auth:** `Authorization: Bearer <firebase-id-token>`

**Response 200:**
```json
{
  "suggestions": {
    "US": { "btnText": "Try it free!", "freeUsageLimit": 5 },
    "CN": { "btnText": "立即尝试", "supportEmail": "support-cn@codeway.co" },
    "DE": { "btnText": "Jetzt testen", "privacyPage": "https://codeway.com/privacy_de.html" },
    "JP": { "btnText": "今すぐ試す", "freeUsageLimit": 3 },
    "GB": { "btnText": "Try for free", "supportEmail": "support-uk@codeway.co" }
  },
  "reasoning": {
    "US": "US market prefers action-oriented CTAs and a 5-use trial is standard.",
    ...
  }
}
```

---

## Deployment on Render (Free Tier)

### Backend — Web Service

1. Push your code to GitHub
2. New → **Web Service** → connect your repository
3. **Root directory:** `backend`
4. **Build command:** `npm install`
5. **Start command:** `node server.js`
6. **Environment variables:** add all keys from `.env.example` with real values
7. Copy the service URL (e.g. `https://config-api-xyz.onrender.com`)

### Frontend — Static Site

1. New → **Static Site** → connect the same repository
2. **Root directory:** `frontend`
3. **Build command:** `npm install && npm run build`
4. **Publish directory:** `dist`
5. **Environment variables:**
   - `VITE_API_URL` → your backend service URL from step above
   - All `VITE_FIREBASE_*` and `VITE_API_KEY` variables
6. Add a rewrite rule: `/* → /index.html` (status 200) for Vue Router to work

> **Free tier note:** Render free web services spin down after inactivity. The first request after a spin-down takes ~30 s. Consider upgrading to the Starter plan for production use.

---

## Concurrency & Optimistic Locking

Every write to the main config document runs inside a **Firestore transaction**:

1. Client reads the config and stores the current `version` number locally
2. Client sends `{ parameters, version }` to `PUT /api/config/:appId`
3. Inside the transaction, the backend reads the current version from Firestore
4. If `clientVersion !== storedVersion` → the transaction is aborted → **HTTP 409**
5. The frontend catches the 409, shows an error toast, and refreshes the config
6. The user can then retry their edit with the up-to-date data

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend runtime | Node.js 18+ |
| API framework | Express 4 |
| Database | Cloud Firestore |
| Admin auth | Firebase Admin SDK |
| AI suggestions | OpenAI GPT-4o-mini |
| Frontend framework | Vue.js 3 (Composition API) |
| Build tool | Vite 5 |
| State management | Pinia |
| Routing | Vue Router 4 |
| Auth (frontend) | Firebase Auth (Web SDK) |
| HTTP client | Axios |
| Deployment | Render |
