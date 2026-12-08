# SwiftParcel Courier Booking & Tracking System

## Run instructions

### Prerequisites
- Node.js 18+ and npm
- Running MongoDB instance

### Backend (`/backend`)
1. Open a terminal in `/backend` and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Create `backend/.env` from `backend/.env.example` and configure `PORT`, `MONGO_URI`, and `JWT_SECRET`.
3. Start the backend server (must run with `node server.js` or `npm start`):
   ```bash
   npm start
   ```
   The API listens on `http://localhost:5000` and exposes `/api/v1/health`.

### Frontend (`/frontend`)
1. Open a second terminal in `/frontend` and install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Create `frontend/.env` from `frontend/.env.example` with `VITE_API_URL=http://localhost:5000/api/v1`.
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser. To build for production, run `npm run build` (and `npm run preview` to preview the built chunks).

## MongoDB setup

1. Start your local MongoDB server (`mongodb://127.0.0.1:27017/swiftparcel`) or set `MONGO_URI` in `backend/.env` to your MongoDB Atlas connection string.
2. Seed the initial hubs and delivery agent account from `/backend`:
   ```bash
   npm run seed
   ```
   This inserts 4 hubs (including 1 non-operational hub: `Vadodara Depot`) and creates the agent user (`agent@swiftparcel.in` / `Agent@123`) in the `Customer`, `Hub`, and `Parcel` collections.

## Richardson level

**Level 2 (Resources + HTTP Verbs + Status Codes)**

The API models distinct domain resources (`/api/v1/auth/...`, `/api/v1/hubs`, `/api/v1/parcels`) and maps operations to standard HTTP methods (`GET`, `POST`, `PATCH`) with appropriate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses return JSON payloads without HATEOAS hypermedia links.

## Bundle size table

| Build | Main JS Bundle (Raw) | Main JS Bundle (Gzip) |
| --- | --- | --- |
| Before lazy loading | 329.19 kB | 106.51 kB |
| After lazy loading | 330.74 kB | 107.22 kB |

Separate lazy chunk produced: `dist/assets/AgentPanel-7EG-me54.js` (`4.72 kB` raw, `1.58 kB` gzip).

## Cache timing table

Measured on `GET /api/v1/hubs` against local MongoDB (`X-Cache: MISS` vs `X-Cache: HIT`):

| Request | MISS (ms) | HIT (ms) |
| --- | --- | --- |
| Run 1 | 74.38 | 24.43 |
| Run 2 | 27.40 | 20.19 |
| Run 3 | 24.85 | 17.80 |
| **Average** | **42.21** | **20.81** |

Cached `HIT` responses are roughly twice as fast on average because `node-cache` serves the hub list directly from process memory and avoids querying and deserializing data from MongoDB.

## Scaling analysis

With 3 Express instances behind a load balancer, each instance maintains its own isolated `node-cache` in memory, so `cache.del()` on one instance leaves stale hub data cached on the other two instances until their TTL expires. Similarly, an in-process `EventEmitter` only fires inside the single Node process handling the request—no other instance can pick up the job, and pending 2-second notifications are lost if that process restarts or crashes. To fix this, replace `node-cache` with a shared external cache such as **Redis** so all instances read and invalidate the same key, and replace `EventEmitter` with a persistent message broker or job queue such as **BullMQ (Redis)** or **RabbitMQ** processed by background workers. Externalizing cache and async job state keeps every API instance **stateless**, enabling safe horizontal scaling and consistent responses regardless of which instance the load balancer selects.
