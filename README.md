# ServicePulse

Real-time API Monitoring & Incident Management Platform

## Project Setup

This is an intermediate-level full-stack project demonstrating:
- Google OAuth authentication with JWT
- API health monitoring with cron jobs
- Incident detection and email notifications
- Analytics and public status pages

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React + Vite + Tailwind CSS |
| Backend | Node.js 24 LTS + Express |
| Database | **Supabase (PostgreSQL) + Prisma ORM** |
| Scheduling | node-cron (built-in to backend) |
| Auth | Google OAuth 2.0 + JWT |
| Email | Resend (or Nodemailer) |
| Charts | Recharts |

## Getting Started

### Prerequisites

- Node.js 24 LTS
- **Supabase account** (free tier includes PostgreSQL)
- Google OAuth credentials
- Resend account for email

### Database Setup (using Supabase)

1. **Sign up at [supabase.com](https://supabase.com)** - Free tier includes 500MB database
2. Create a new project, then go to **Settings > Database > Connection Pooling**
3. Copy the connection string format:
   ```
   postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres?schema=public
   ```
4. **Important:** Replace `YOUR_PASSWORD` with the password from Supabase dashboard

### Alternative: Local PostgreSQL (for development)
```bash
# Install PostgreSQL locally, or use Docker:
docker run -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres
```

### Install Dependencies

```bash
npm install
cd client && npm install
cd ../server && npm install
```

### Database Setup

1. Copy `.env.example` to `.env` in the `server/` folder
2. Fill in your database URL and other credentials
3. Run migrations:

```bash
npm run db:migrate
```

### Run Development Servers

**Terminal 1 - Server:**
```bash
npm run dev --prefix server
# Server runs on http://localhost:3000
```

**Terminal 2 - Client:**
```bash
npm run dev --prefix client
# Client runs on http://localhost:5173
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/health | Health check |
| GET | /api/auth/google | Google OAuth callback |
| GET | /api/me | Get current user |
| GET | /api/monitors | List monitors |
| POST | /api/monitors | Create monitor |
| PUT | /api/monitors/:id | Update monitor |
| DELETE | /api/monitors/:id | Delete monitor |

## Development Phases

### Phase 1: Project Setup (Complete)
- [x] Folder structure
- [x] Express server running
- [x] React frontend scaffold
- [x] Prisma schema deployed

### Phase 2: Authentication
- [ ] Google OAuth flow
- [ ] JWT token management
- [ ] Protected routes

### Phase 3: Monitor CRUD
- [ ] Create/Edit/Delete monitors
- [ ] Status tracking
- [ ] Public slug generation

### Phase 4: Health Checks
- [ ] Cron scheduler
- [ ] HTTP health checks
- [ ] SSRF protection
- [ ] 60-second intervals

### Phase 5: Incidents & Alerts
- [ ] State machine logic
- [ ] 3 failure → incident, 2 success → resolve
- [ ] Email notifications
- [ ] Deduplication

### Phase 6: Analytics
- [ ] Uptime percentage
- [ ] Response time charts
- [ ] Historical data

### Phase 7: Public Pages
- [ ] Shareable status pages
- [ ] Badge SVGs

## Deployment

## Deployment

ServicePulse can be deployed using these free-tier services:

| Component | Recommended Service | Notes |
|-----------|--------------------|-------|
| Frontend | Vercel | One-click GitHub deploy, free tier |
| Backend | Railway | Free PostgreSQL + 500h/month compute |
| Database | Supabase | Free 500MB PostgreSQL (alternative to Railway DB) |
| Database | Railway PostgreSQL | Alternative to Supabase |

### Deployment Steps

1. **Backend**: Connect Railway to your GitHub repo
2. **Frontend**: Connect Vercel to your GitHub repo
3. Set environment variables in both platforms (DATABASE_URL, GOOGLE_CLIENT_ID, etc.)
4. Set Vercel to proxy `/api/*` to your Railway backend URL