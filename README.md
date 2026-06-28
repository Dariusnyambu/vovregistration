# VOV Event Attendance Management System

A modern, mobile-friendly event check-in system built on React + Vite, using your existing **Google Apps Script** and **Google Sheets** as the database.

## Features

- **Staff authentication** — Role-based login (Admin / Staff) stored in a `Staff` sheet
- **Live dashboard** — Auto-refreshes every 5 seconds with registration stats and recent check-ins
- **Fast check-in search** — Search by phone, name, email, or registration ID
- **One-click check-in** — Mark attendees present with timestamp and staff name
- **Walk-in registration** — Register and check in new attendees on the spot
- **Attendance table** — Search, filter, sort, paginate, export CSV/Excel, print
- **Reports** — Charts by type, county, and hourly check-ins
- **Dark mode** — Full theme support
- **Keyboard shortcuts** — Press `/` to focus search

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite, TypeScript |
| Styling | Tailwind CSS v4 |
| State / Data | TanStack Query, React Hook Form |
| Icons | Lucide React |
| Charts | Recharts |
| Animation | Framer Motion |
| Backend | Google Apps Script Web App |
| Database | Google Sheets |

---

## Setup Instructions

### Step 1: Google Apps Script

1. Open your Google Sheet: `1xUy_9RuWPQPfxX93LKYEvqZtL6UEQ8djgOEtt36wJHA`
2. Go to **Extensions → Apps Script**
3. Replace `Code.gs` with the contents of [`google-apps-script/Code.gs`](google-apps-script/Code.gs)
4. Run **`initializeSystem`** once from the script editor (Run → select `initializeSystem` → Run)
   - This creates the `Staff` sheet with default admin credentials
   - Adds attendance columns to `Attendees` if missing
   - Creates an `ActivityLog` sheet for staff actions
5. **Deploy as Web App:**
   - Click **Deploy → New deployment**
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Copy the deployment URL

### Step 2: Default Staff Login

After running `initializeSystem()`:

| Field | Value |
|-------|-------|
| Username | `admin` |
| Password | `admin123` |

**Change this password immediately** by updating the `Password` column in the `Staff` sheet (use SHA-256 hash — run `hashPassword("yourpassword")` in the script editor to generate one).

### Step 3: Frontend

```bash
# Install dependencies
npm install

# Copy environment file and set your Apps Script URL
cp .env.example .env

# Edit .env — paste your Web App deployment URL:
# VITE_API_URL=https://script.google.com/macros/s/YOUR_ID/exec

# Start development server
npm run dev

# Build for production
npm run build
```

### Step 4: Verify

1. Open `http://localhost:5173`
2. Log in with `admin` / `admin123`
3. Go to **Check-in** and search for an attendee
4. Mark them present — verify the Google Sheet updates

---

## Google Sheet Structure

### Attendees (existing + new columns)

| Column | Description |
|--------|-------------|
| ID | Registration ID (e.g. `VOV-1234567890`) |
| Timestamp | Registration date/time |
| Full Name | Attendee name |
| Phone | Phone number |
| Email | Email address |
| Gender | Gender |
| County | County |
| Town | Town |
| Church Name | Church name |
| Church Location | Church location |
| Position | Position/role |
| Attendance Type | Registration type (Walk-in, etc.) |
| Notes | Notes |
| **Attendance Status** | Present / empty |
| **Check-in Time** | ISO timestamp |
| **Checked In By** | Staff member name |
| **Attendance Date** | Date of check-in |
| **Organization** | Organization name |

### Staff

| Column | Description |
|--------|-------------|
| Name | Full name |
| Username | Login username |
| Password | SHA-256 hashed password |
| Role | Admin or Staff |

### ActivityLog (auto-created)

Logs all check-ins and walk-in registrations.

---

## API Endpoints

All attendance endpoints require a valid `token` from login.

### GET

| Action | Auth | Description |
|--------|------|-------------|
| `attendees` | No | All attendees (original) |
| `analytics` | No | Basic analytics (original) |
| `checkDuplicate` | No | Duplicate check (original) |
| `searchAttendee` | Yes | Search by query (`q`) |
| `dashboardStats` | Yes | Dashboard statistics |
| `attendanceReport` | Yes | Full report data |
| `getAttendance` | Yes | Paginated attendance list |
| `exportData` | Yes | Export all matching records |
| `recentCheckIns` | Yes | Recent check-in feed |

### POST

| Action | Auth | Description |
|--------|------|-------------|
| `attendee` | No | Public registration (original) |
| `login` | No | Staff login |
| `checkIn` | Yes | Mark attendee present |
| `walkIn` | Yes | Register walk-in + check in |
| `initialize` | No | One-time system setup |

### Response Format

```json
{
  "success": true,
  "message": "Optional message",
  "data": { },
  "token": "session-token"
}
```

---

## Deployment Guide

### Frontend (Static Hosting)

Build the app and deploy to any static host:

```bash
npm run build
```

The `dist/` folder can be deployed to:

- **Vercel:** `npx vercel --prod`
- **Netlify:** Drag `dist/` to Netlify dashboard, or connect your repo
- **GitHub Pages:** Set `base` in `vite.config.ts` if using a subpath

Set the environment variable `VITE_API_URL` in your hosting platform's settings.

### Google Apps Script

- Each code change requires **Deploy → Manage deployments → Edit → New version → Deploy**
- The Web App URL stays the same unless you create a new deployment

### CORS Note

Google Apps Script Web Apps handle CORS automatically when deployed with "Anyone" access. The frontend uses standard GET/POST requests — no special CORS configuration needed.

---

## Project Structure

```
├── google-apps-script/
│   └── Code.gs              # Extended backend (deploy to Apps Script)
├── src/
│   ├── api/client.ts        # Axios API client
│   ├── components/          # UI components
│   ├── contexts/            # Auth, Theme, Toast providers
│   ├── hooks/               # Custom hooks
│   ├── pages/               # Route pages
│   ├── types/               # TypeScript types
│   └── utils/               # Formatters, export helpers
├── .env.example
└── README.md
```

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `/` | Focus search bar (Check-in page) |
| `Escape` | Clear search |

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Unauthorized" errors | Log out and log back in; sessions are stored in Apps Script Properties |
| API returns empty data | Verify `SPREADSHEET_ID` in Code.gs matches your sheet |
| Login fails | Run `initializeSystem()` to create the Staff sheet |
| CORS / network errors | Ensure Web App is deployed with "Anyone" access |
| Changes not reflected | Redeploy Apps Script after code changes |

---

## License

Private — VOV Event Registration System
