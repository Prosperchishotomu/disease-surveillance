# Rural Health AI — Epidemiological Disease Surveillance & Outbreak Detection Module
## Full-Stack Engineering Specification Prompt
### NBCC 2026 | Hurungwe District Community Health Application

---

## OVERVIEW & PROJECT CONTEXT

You are building the **Epidemiological Disease Surveillance and Outbreak Detection** subsystem for **Rural Health AI** — a mobile and web health platform serving rural communities in Hurungwe District, Zimbabwe (Chitindiva, Kazangarare, Kebvunde, and surrounding villages).

This module sits alongside the core symptom-checker and clinic-locator features. Its purpose is to give **Community Health Workers (CHWs)** a protected, real-time intelligence dashboard showing disease trends, regional case loads, and automated outbreak alerts, without ever exposing individual patient identity.

The deliverable is **two coordinated applications sharing one backend**:

1. **Web Dashboard** — React (Vite) SPA, desktop-first, for CHWs monitoring from a clinic or office device.
2. **Mobile App** — React Native (Expo), smartphone-first, for CHWs doing field rounds.

Both consume the same Node.js / Express REST API backed by a JSON flat-file database (upgradeable to MongoDB without API changes).

---

## PART 1 — BACKEND SPECIFICATION

### 1.1 Technology Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 LTS |
| Framework | Express.js 4.x |
| Database | `lowdb` v3 (JSON flat-file, zero-dependency) |
| Geospatial | Haversine formula (hand-rolled, no external library) |
| Date handling | `date-fns` |
| Validation | `zod` |
| CORS | `cors` middleware |
| Environment | `dotenv` |

### 1.2 Project Structure

```
/backend
  /src
    /config
      clinics.js          ← hardcoded clinic coordinates & catchment names
      db.js               ← lowdb initialisation + schema seed
    /middleware
      errorHandler.js
      validate.js
    /routes
      cases.js            ← POST /api/log-case
      trends.js           ← GET  /api/trends
      auth.js             ← POST /api/auth/verify-passcode
    /services
      haversine.js        ← great-circle distance calculation
      outbreakDetector.js ← heuristic scanning engine
      anonymiser.js       ← coordinate → region mapper
    /utils
      dateHelpers.js
    server.js
  /data
    cases.json            ← auto-created on first run
  .env
  package.json
```

### 1.3 Clinic Reference Data (`/src/config/clinics.js`)

Hardcode the following clinic nodes. The anonymiser will map every incoming patient coordinate to the nearest of these, then store only the `regionName`.

```js
export const CLINICS = [
  {
    id: "clinic_chitindiva",
    name: "Chitindiva Rural Health Centre",
    regionName: "Chitindiva Region",
    latitude: -16.4820,
    longitude: 29.8340,
  },
  {
    id: "clinic_kazangarare",
    name: "Kazangarare Clinic",
    regionName: "Kazangarare Region",
    latitude: -16.5110,
    longitude: 29.7950,
  },
  {
    id: "clinic_kebvunde",
    name: "Kebvunde Health Post",
    regionName: "Kebvunde Region",
    latitude: -16.4530,
    longitude: 29.8710,
  },
  {
    id: "clinic_hurungwe_central",
    name: "Hurungwe District Hospital",
    regionName: "Karoi Urban Region",
    latitude: -16.8020,
    longitude: 29.6850,
  },
  {
    id: "clinic_magunje",
    name: "Magunje Rural Health Centre",
    regionName: "Magunje Region",
    latitude: -16.2740,
    longitude: 29.7320,
  },
];
```

### 1.4 Database Schema (`cases.json`)

The `lowdb` store will maintain a single `cases` array. Each record:

```json
{
  "id": "uuid-v4-string",
  "disease": "Malaria",
  "region": "Chitindiva Region",
  "severity": "High",
  "timestamp": "2026-06-02T14:23:11.000Z"
}
```

**Fields:**
- `id` — UUID v4, auto-generated server-side (never sent to client).
- `disease` — String. Normalised to Title Case.
- `region` — String. Derived from Haversine nearest-clinic lookup. Never the raw coordinates.
- `severity` — Enum: `"Low"` | `"Medium"` | `"High"`.
- `timestamp` — ISO 8601 UTC string. Server-assigned; client does not send this.

### 1.5 API Endpoints

#### `POST /api/log-case`

**Purpose:** Triggered automatically by the diagnostic engine whenever a patient receives a disease prediction.

**Request Body (JSON):**
```json
{
  "predictedDisease": "Malaria",
  "severity": "High",
  "userLocation": {
    "latitude": -16.4831,
    "longitude": 29.8351
  }
}
```

**Validation rules (zod):**
- `predictedDisease`: non-empty string, max 100 chars.
- `severity`: must be exactly one of `["Low", "Medium", "High"]`.
- `userLocation.latitude`: number, range −90 to 90.
- `userLocation.longitude`: number, range −180 to 180.

**Anonymisation logic:**
1. Accept `userLocation.latitude` and `userLocation.longitude`.
2. Run `haversine(userLat, userLng, clinic.latitude, clinic.longitude)` against every clinic in `CLINICS`.
3. Select the clinic with minimum distance.
4. Extract only its `regionName`.
5. **Discard the coordinates entirely** — never write them to the database.

**Haversine formula implementation:**
```js
// haversine.js
const R = 6371; // Earth radius km
export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
```

**Success Response `201`:**
```json
{
  "success": true,
  "message": "Case logged anonymously.",
  "region": "Chitindiva Region"
}
```

**Error Responses:**
- `400` — Validation failure with field-level errors.
- `500` — Database write failure.

---

#### `GET /api/trends`

**Purpose:** Returns aggregated surveillance intelligence for the dashboard. No authentication required (data is already de-identified), but the frontend passcode gate restricts who can view the UI.

**Query Parameters (all optional):**
- `days` — integer 1–30, default `7`. Controls the rolling window for daily timeline data.

**Processing steps (executed in order on each request):**

1. Read all records from `cases.json`.
2. Run `outbreakDetector(records)` → produces alerts array.
3. Aggregate total count.
4. Aggregate disease distribution (all-time, sorted descending by count).
5. Aggregate regional distribution (all-time, sorted descending by count).
6. Build daily timeline for the past `days` days: for each date in the window, count records with a matching date prefix in `timestamp`.

**Success Response `200`:**
```json
{
  "meta": {
    "generatedAt": "2026-06-09T08:00:00.000Z",
    "windowDays": 7
  },
  "summary": {
    "totalReports": 142,
    "activeAlerts": 2
  },
  "alerts": [
    {
      "level": "CRITICAL",
      "region": "Chitindiva Region",
      "disease": "Malaria",
      "caseCount": 7,
      "severity": "High",
      "message": "7 High-severity Malaria cases detected in Chitindiva Region in the past 7 days.",
      "recommendedAction": "Required Action: Deploy rapid diagnostic test kits and artemisinin-based treatment supplies to Chitindiva Rural Health Centre. Notify District Medical Officer."
    },
    {
      "level": "WARNING",
      "region": "Kazangarare Region",
      "disease": "Typhoid",
      "caseCount": 4,
      "severity": "High",
      "message": "4 High-severity Typhoid cases detected in Kazangarare Region in the past 7 days.",
      "recommendedAction": "Required Action: Issue boiled water advisory for Kazangarare Region. Deploy oral rehydration salts to Kazangarare Clinic."
    }
  ],
  "diseaseChart": [
    { "disease": "Malaria", "count": 58 },
    { "disease": "Typhoid", "count": 31 },
    { "disease": "Pneumonia", "count": 24 },
    { "disease": "Diarrhoea", "count": 19 },
    { "disease": "Flu", "count": 10 }
  ],
  "regionalChart": [
    { "region": "Chitindiva Region", "count": 47 },
    { "region": "Kazangarare Region", "count": 38 },
    { "region": "Kebvunde Region", "count": 29 },
    { "region": "Karoi Urban Region", "count": 18 },
    { "region": "Magunje Region", "count": 10 }
  ],
  "dailyTimeline": [
    { "date": "2026-06-03", "count": 8 },
    { "date": "2026-06-04", "count": 12 },
    { "date": "2026-06-05", "count": 6 },
    { "date": "2026-06-06", "count": 15 },
    { "date": "2026-06-07", "count": 9 },
    { "date": "2026-06-08", "count": 11 },
    { "date": "2026-06-09", "count": 7 }
  ]
}
```

---

#### `POST /api/auth/verify-passcode`

**Purpose:** Validates the CHW dashboard passcode. Stateless — no sessions or JWTs. The frontend stores an in-memory flag only.

**Request Body:**
```json
{ "passcode": "2026" }
```

**Logic:** Compare `passcode` against `process.env.CHW_PASSCODE` (default: `"2026"`).

**Success Response `200`:**
```json
{ "authenticated": true }
```

**Failure Response `401`:**
```json
{ "authenticated": false, "message": "Invalid passcode." }
```

---

### 1.6 Outbreak Detection Algorithm (`outbreakDetector.js`)

```
FUNCTION detectOutbreaks(allRecords):

  cutoff = NOW - 7 days

  recentHighSeverity = FILTER allRecords WHERE
    severity == "High"
    AND timestamp >= cutoff

  grouped = GROUP recentHighSeverity BY (region, disease)

  alerts = []

  FOR EACH group IN grouped:
    count = group.length
    region = group.region
    disease = group.disease

    IF count >= 5:
      alerts.PUSH({
        level: "CRITICAL",
        region, disease, caseCount: count,
        severity: "High",
        message: `${count} High-severity ${disease} cases in ${region} in 7 days.`,
        recommendedAction: buildActionString(region, disease, "CRITICAL")
      })
    ELSE IF count >= 3:
      alerts.PUSH({
        level: "WARNING",
        region, disease, caseCount: count,
        severity: "High",
        message: `${count} High-severity ${disease} cases in ${region} in 7 days.`,
        recommendedAction: buildActionString(region, disease, "WARNING")
      })

  RETURN alerts sorted by caseCount DESC
```

`buildActionString(region, disease, level)` maps disease → contextual clinical action:

| Disease | CRITICAL action | WARNING action |
|---|---|---|
| Malaria | Deploy RDT kits + artemisinin to [clinic]. Notify DMO. | Issue net distribution alert. Begin active case finding. |
| Typhoid | Issue boiled-water advisory. Mobilise antibiotics. Notify DMO. | Inspect water sources. Deploy ORS to [clinic]. |
| Pneumonia | Refer severe cases to district hospital. Deploy antibiotics. | Advise indoor smoke reduction. Monitor elderly. |
| Diarrhoea | Deploy ORS. Inspect sanitation facilities. Issue hygiene advisory. | Distribute hygiene kits. Begin environmental monitoring. |
| Cholera | IMMEDIATELY notify National Health Authorities. Enforce isolation protocol. | Issue water quality alert. Deploy chlorination equipment. |
| Default | Deploy diagnostics to [clinic]. Notify District Medical Officer. | Increase community health worker patrols in [region]. |

---

### 1.7 CORS & Environment

`.env`:
```
PORT=3001
CHW_PASSCODE=2026
```

CORS: allow all origins in development; restrict to app origin in production.

---

## PART 2 — WEB DASHBOARD SPECIFICATION (React / Vite)

### 2.1 Technology Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + Vite |
| Styling | Tailwind CSS v3 |
| Charts | Recharts |
| Icons | Lucide React |
| HTTP | Axios |
| State | React Context + `useState` / `useEffect` |
| Fonts | Google Fonts: `Inter` (body/data), `Space Grotesk` (headings) |

### 2.2 Pages & Routes

| Route | Component | Access |
|---|---|---|
| `/` | `LandingPage` | Public |
| `/login` | `PasscodeGate` | Public |
| `/dashboard` | `DashboardPage` | CHW-authenticated only |
| `/dashboard/alerts` | `AlertsPage` | CHW-authenticated only |
| `/dashboard/map` | `RegionalMapPage` | CHW-authenticated only |
| `*` | `NotFoundPage` | Public |

A `<ProtectedRoute>` wrapper redirects unauthenticated users from `/dashboard/*` to `/login`.

---

### 2.3 Page Specifications

#### Page 1: `LandingPage` (`/`)

**Purpose:** Entry point explaining the surveillance module to CHWs.

**Layout:**
```
┌─────────────────────────────────────────────────────┐
│  NAVBAR: [Logo] Rural Health AI    [CHW Login →]     │
├─────────────────────────────────────────────────────┤
│  HERO SECTION                                        │
│  ┌──────────────────────┐  ┌───────────────────┐    │
│  │  Headline:           │  │  Animated pulse   │    │
│  │  "Early Warning.     │  │  icon (radar or   │    │
│  │   Faster Response."  │  │  cross)           │    │
│  │                      │  │                   │    │
│  │  Subtext:            │  │                   │    │
│  │  "Real-time disease  │  │                   │    │
│  │   surveillance for   │  │                   │    │
│  │   Hurungwe District."│  │                   │    │
│  │                      │  │                   │    │
│  │  [Open Dashboard →]  │  │                   │    │
│  └──────────────────────┘  └───────────────────┘    │
├─────────────────────────────────────────────────────┤
│  FEATURE CARDS (3 across)                            │
│  [Anonymous Logging] [Outbreak Alerts] [Trend Data]  │
├─────────────────────────────────────────────────────┤
│  FOOTER: © 2026 Rural Health AI | Hurungwe District  │
└─────────────────────────────────────────────────────┘
```

**Design details:**
- Dark deep-green background (`#0B2A1A`) for the hero.
- Headline in `Space Grotesk` Bold 56px with a lime-green accent word.
- Feature cards on white/light-green with a left border accent in amber (warning color signal).

---

#### Page 2: `PasscodeGate` (`/login`)

**Purpose:** Restrict dashboard access to authorised CHWs.

**Layout:**
```
┌──────────────────────────────────┐
│         [Stethoscope Icon]       │
│  Community Health Worker Access  │
│  ─────────────────────────────── │
│  Enter your access passcode:     │
│  ┌────────────────────────────┐  │
│  │  ● ● ● ●  (PIN dots)      │  │
│  └────────────────────────────┘  │
│  [1][2][3]                       │
│  [4][5][6]   ← Numeric keypad    │
│  [7][8][9]                       │
│     [0]  [⌫]                    │
│                                  │
│  [Unlock Dashboard]              │
│  Error: "Incorrect passcode."    │
└──────────────────────────────────┘
```

**Behaviour:**
- 4-digit PIN display with filled dots, not plain text input.
- On submit, call `POST /api/auth/verify-passcode`.
- On success: set `isAuthenticated = true` in Context, navigate to `/dashboard`.
- On failure: shake animation on the PIN dots, show inline error message, clear the input.
- 3 failed attempts: show "Too many attempts. Contact your supervisor." and disable for 30 seconds.

**Design details:**
- Full-screen centred card on a dark background with a subtle radial gradient.
- Numeric keypad built from styled `<button>` elements (no native `<input type="tel">`).
- Lock icon transitions to checkmark on success with a green flash.

---

#### Page 3: `DashboardPage` (`/dashboard`) — PRIMARY PAGE

**Purpose:** Main intelligence view for CHWs.

**Layout:**
```
┌─────────────────────────────────────────────────────────────────────┐
│  SIDEBAR (left, collapsible)                                         │
│  ┌──────────┐  [🏠 Overview]                                        │
│  │  Logo    │  [🔔 Alerts]                                           │
│  └──────────┘  [🗺 Regional Map]                                    │
│                [⬇  Log Test Case]  ← Dev/demo utility               │
│                [⬅  Logout]                                          │
├─────────────────────────────────────────────────────────────────────┤
│  TOP BAR                                                             │
│  "Surveillance Overview"                [Last updated: 09 Jun 2026] │
│                                         [↺ Refresh]                 │
├───────────────────────┬─────────────────────────────────────────────┤
│  ALERT BANNER STRIP   │  Auto-scrolling marquee if multiple alerts  │
│  ■ CRITICAL: 7 Malaria cases — Chitindiva Region                    │
│  ▲ WARNING:  4 Typhoid cases — Kazangarare Region                   │
│  (or: ✓ No active outbreaks detected this week.)                    │
├───────────┬───────────┬──────────────┬──────────────────────────────┤
│  STAT KPI │  STAT KPI │   STAT KPI   │         STAT KPI             │
│  Total    │  Active   │  High-Sev    │  Regions                     │
│  Reports  │  Alerts   │  Cases (7d)  │  Monitored                   │
│  142      │  2        │  11          │  5                           │
├───────────┴───────────┴──────────────┴──────────────────────────────┤
│  ┌──────────────────────────────┐  ┌──────────────────────────────┐ │
│  │  DISEASE DISTRIBUTION        │  │  DAILY REPORTING RATE (7d)   │ │
│  │  (Horizontal progress bars)  │  │  (Bar chart via Recharts)    │ │
│  │                              │  │                              │ │
│  │  Malaria    ████████░░  58   │  │   15 ┤    █                  │ │
│  │  Typhoid    █████░░░░░  31   │  │   10 ┤  █ █ █               │ │
│  │  Pneumonia  ████░░░░░░  24   │  │    5 ┤█ █ █ █ █ █           │ │
│  │  Diarrhoea  ███░░░░░░░  19   │  │    0 └──────────────────     │ │
│  │  Flu        ██░░░░░░░░  10   │  │      Mon Tue Wed Thu Fri Sat │ │
│  └──────────────────────────────┘  └──────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────┤
│  REGIONAL LOAD                                                       │
│  (Horizontal bar chart with colour-coded severity tint)             │
│  Chitindiva Region   ██████████████████░░  47  [CRITICAL]           │
│  Kazangarare Region  ███████████████░░░░░  38  [WARNING]            │
│  Kebvunde Region     ████████████░░░░░░░░  29                       │
│  Karoi Urban         ████████░░░░░░░░░░░░  18                       │
│  Magunje Region      █████░░░░░░░░░░░░░░░  10                       │
└─────────────────────────────────────────────────────────────────────┘
```

**Alert Banner Behaviour:**
- CRITICAL alerts → solid red background `#C0392B`, white text, pulsing left border animation, bell icon.
- WARNING alerts → amber `#E67E22`, dark text, steady amber border, triangle icon.
- Clean state (no alerts) → green `#1E8449`, white text, checkmark icon. Static — no animation.
- Multiple alerts stack vertically, not a carousel.

**KPI Cards:**
- White cards with a thin top border coloured by status (red = has critical, amber = has warnings, green = all clear).
- Number in `Space Grotesk` Bold 40px; label in Inter Regular 13px uppercase tracked.

**Disease Distribution bars:**
- Each bar is a `div` with `width` animated via CSS transition from 0% on mount.
- Bar colour: Malaria = `#E74C3C`, Typhoid = `#E67E22`, Pneumonia = `#3498DB`, Diarrhoea = `#2ECC71`, Flu = `#9B59B6`, others = `#95A5A6`.
- Show count number at end of bar.

**Auto-refresh:** Poll `GET /api/trends` every 60 seconds with a countdown timer shown in the top bar.

---

#### Page 4: `AlertsPage` (`/dashboard/alerts`)

**Purpose:** Dedicated full-page view of all current outbreak alerts with detailed clinical guidance.

**Layout:**
```
┌──────────────────────────────────────────────────────────┐
│  ← Back to Overview          Active Outbreak Alerts      │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │ 🔴 CRITICAL OUTBREAK                             │   │
│  │ ──────────────────────────────────────────────── │   │
│  │ Disease:  Malaria                                │   │
│  │ Region:   Chitindiva Region                      │   │
│  │ Cases:    7 high-severity cases in past 7 days   │   │
│  │                                                  │   │
│  │ Recommended Action:                              │   │
│  │ "Deploy rapid diagnostic test kits and           │   │
│  │  artemisinin-based treatment supplies to         │   │
│  │  Chitindiva Rural Health Centre.                 │   │
│  │  Notify District Medical Officer."               │   │
│  │                                                  │   │
│  │ Detected: 09 Jun 2026, 08:04 AM          [✓ Ack]│   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │ 🟠 WARNING ALERT                                 │   │
│  │  ...                                             │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  If no alerts:                                           │
│  ┌──────────────────────────────────────────────────┐   │
│  │  ✅  No active outbreak alerts this week.        │   │
│  │  All monitored regions are within normal ranges. │   │
│  └──────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

Each alert card:
- Full-width card with left border 6px (red for CRITICAL, amber for WARNING).
- Expandable: clicking the card expands it to show recommended action text.
- `[✓ Ack]` button — client-side acknowledgement only (marks the card with a faded checkmark overlay; does not alter the database).

---

#### Page 5: `RegionalMapPage` (`/dashboard/map`)

**Purpose:** Visual grid showing disease burden per region with inline mini-statistics.

**Layout:**
```
┌──────────────────────────────────────────────────────────┐
│  Regional Health Load Overview                           │
│  "Showing all-time case distribution by catchment area." │
│                                                          │
│  ┌───────────────┐  ┌───────────────┐  ┌─────────────┐ │
│  │ CHITINDIVA    │  │ KAZANGARARE   │  │ KEBVUNDE    │ │
│  │ ─────────────│  │ ──────────────│  │ ────────────│ │
│  │ 47 cases      │  │ 38 cases      │  │ 29 cases    │ │
│  │ ████████████  │  │ ██████████░░  │  │ ████████░░░ │ │
│  │               │  │               │  │             │ │
│  │ Top disease:  │  │ Top disease:  │  │ Top:        │ │
│  │ Malaria (21)  │  │ Typhoid (18)  │  │ Malaria(14) │ │
│  │               │  │               │  │             │ │
│  │ 🔴 CRITICAL   │  │ 🟠 WARNING    │  │ ✅ Normal   │ │
│  └───────────────┘  └───────────────┘  └─────────────┘ │
│                                                          │
│  ┌───────────────┐  ┌───────────────┐                   │
│  │ KAROI URBAN   │  │ MAGUNJE       │                   │
│  │ ...           │  │ ...           │                   │
│  └───────────────┘  └───────────────┘                   │
└──────────────────────────────────────────────────────────┘
```

Each region card:
- Border colour driven by alert status (red/amber/green).
- Clicking the card navigates to a filtered alert view for that region.

---

### 2.4 Web Dashboard — Design System

#### Colour Palette

| Token | Hex | Usage |
|---|---|---|
| `--color-bg` | `#F0F4F1` | Page background (very light mint-grey) |
| `--color-surface` | `#FFFFFF` | Card/panel backgrounds |
| `--color-sidebar` | `#0B2A1A` | Sidebar background |
| `--color-sidebar-text` | `#A8D5B5` | Sidebar nav text |
| `--color-sidebar-active` | `#2ECC71` | Active nav item |
| `--color-primary` | `#1A6B38` | Primary buttons, links |
| `--color-primary-light` | `#2ECC71` | Accent hover states |
| `--color-critical` | `#C0392B` | CRITICAL alert colour |
| `--color-warning` | `#E67E22` | WARNING alert colour |
| `--color-safe` | `#1E8449` | Clean-state colour |
| `--color-text-primary` | `#1A1A2E` | Primary text |
| `--color-text-secondary` | `#6B7280` | Secondary/label text |
| `--color-border` | `#E5E7EB` | Card borders |

#### Typography

| Role | Font | Weight | Size |
|---|---|---|---|
| Dashboard headings | Space Grotesk | 700 | 28–40px |
| Section headers | Space Grotesk | 600 | 18–22px |
| KPI numbers | Space Grotesk | 700 | 36–48px |
| Body text | Inter | 400 | 14–16px |
| Labels / tags | Inter | 500 | 11–13px, uppercase, tracked |
| Data table | Inter | 400 | 13px |

#### Spacing

Use a consistent 8px base grid. Padding scale: 8 / 16 / 24 / 32 / 48px.

#### Motion

- Progress bars: `transition: width 800ms cubic-bezier(0.4, 0, 0.2, 1)` on mount.
- CRITICAL alert banner: `@keyframes pulse-border` — left border cycles between `#C0392B` and `#E74C3C` every 1.5s.
- KPI cards: `opacity 0 → 1` with a 40ms stagger on page load.
- No gratuitous animations elsewhere.

#### Component Library Patterns

- All buttons: `border-radius: 8px`, padding `10px 20px`, Inter Medium 14px.
- Cards: `border-radius: 12px`, `box-shadow: 0 1px 3px rgba(0,0,0,0.08)`.
- Sidebar nav items: left border 3px transparent; on active, border becomes `--color-sidebar-active`.

---

## PART 3 — MOBILE APP SPECIFICATION (React Native / Expo)

### 3.1 Technology Stack

| Layer | Technology |
|---|---|
| Framework | React Native (Expo SDK 51) |
| Navigation | React Navigation v6 (Stack + Bottom Tab) |
| Styling | StyleSheet (no Tailwind; use the same colour tokens) |
| Charts | `react-native-chart-kit` |
| Icons | `@expo/vector-icons` (MaterialCommunityIcons) |
| HTTP | Axios |
| Storage | `AsyncStorage` (persist auth state between app restarts) |

### 3.2 Screens & Navigation

```
App Navigator (Stack)
  └── AuthStack
        └── PasscodeScreen
  └── AppStack (requires auth)
        └── BottomTabNavigator
              ├── Tab: Overview  → OverviewScreen
              ├── Tab: Alerts    → AlertsScreen
              ├── Tab: Regions   → RegionsScreen
              └── Tab: Log Case  → LogCaseScreen (dev/demo)
```

---

### 3.3 Screen Specifications

#### Screen 1: `PasscodeScreen`

**Purpose:** CHW authentication gate.

**Layout:**
```
┌────────────────────────────┐
│  [Back arrow]              │
│                            │
│  🏥 Rural Health AI        │
│  CHW Surveillance          │
│  ──────────────────        │
│  Enter Access Code         │
│                            │
│  ● ● ● ●   (PIN dots)      │
│                            │
│  [1] [2] [3]               │
│  [4] [5] [6]               │
│  [7] [8] [9]               │
│      [0] [⌫]              │
│                            │
│  (Error message here)      │
└────────────────────────────┘
```

On success → navigate to `OverviewScreen` and store auth flag in AsyncStorage.

---

#### Screen 2: `OverviewScreen` (Home Tab)

**Purpose:** Mobile-optimised surveillance overview.

**Scrollable layout (top to bottom):**

1. **Header strip** — "Surveillance Overview" + last-updated time + refresh icon button.

2. **Alert Banner(s)** — Full-width cards, red for CRITICAL, amber for WARNING, green for clean state. Each shows disease name, region, and case count. Tapping navigates to `AlertsScreen`.

3. **KPI row** — Horizontal `ScrollView` with 4 mini KPI cards:
   - Total Reports
   - Active Alerts
   - High-Severity (7d)
   - Regions

4. **Disease Distribution** — Section header + list of rows, each row: disease name, bar (animated `View` width), count label. Same colour mapping as web.

5. **Daily Trend chart** — `BarChart` from `react-native-chart-kit`, 7-day window, teal/green bars on dark background.

6. **Regional Load** — List of region rows with bar and alert badge.

---

#### Screen 3: `AlertsScreen` (Alerts Tab)

Mirrors the web Alerts page layout, adapted for a mobile card-list pattern.

- Each alert is a `TouchableOpacity` card expanding inline on press to show the recommended action.
- CRITICAL cards have a red `Animated` left border that fades in and out.
- Empty state: centred green checkmark with "All clear this week."

---

#### Screen 4: `RegionsScreen` (Regions Tab)

Vertical `FlatList` of region cards. Each card shows:
- Region name (bold)
- Total case count
- Top disease
- Alert badge (CRITICAL / WARNING / Normal)
- A thin progress bar showing relative case load.

Tapping a card opens a modal (bottom sheet) with expanded stats for that region.

---

#### Screen 5: `LogCaseScreen` (Log Case Tab — Demo/Dev utility)

**Purpose:** Allow the team to manually log test cases during NBCC demonstration.

**Layout:** Simple form with:
- Disease picker (`Picker` component) — list of common diseases.
- Severity picker — Low / Medium / High.
- Simulated location selector — dropdown of the 5 clinic areas (bypasses GPS; simulates a coordinate near that clinic).
- `[Log Case]` button → calls `POST /api/log-case` → shows success/failure toast.
- Recent submissions list — shows last 5 cases logged in this session.

---

### 3.4 Mobile Design Details

**Colours:** Same token set as web; deep green sidebar becomes the status bar background.

**Typography:**
- iOS: System font (SF Pro) for body, `SpaceGrotesk-Bold` loaded via `expo-font` for headings.
- Android: Roboto for body, `SpaceGrotesk-Bold` for headings.

**Navigation bottom tab bar:**
- Background: `#0B2A1A` (dark green).
- Active tab icon + label: `#2ECC71` (lime green).
- Inactive: `#A8D5B5` (muted green).

**Safe Area:** Use `react-native-safe-area-context` on all screens.

**Loading states:** Use `ActivityIndicator` in green while API data is fetching.

---

## PART 4 — SHARED IMPLEMENTATION NOTES

### 4.1 Connecting Frontend to Backend

The backend URL must be configurable via environment variable:
- Web: `VITE_API_BASE_URL=http://localhost:3001`
- Mobile: `EXPO_PUBLIC_API_BASE_URL=http://192.168.x.x:3001` (local network IP for device testing)

All API calls go through a shared `api.js` Axios instance with the base URL set from the env variable.

### 4.2 Demo Data Seeding

Include a `seed.js` script in the backend that populates `cases.json` with ~80 realistic test records spanning the past 14 days, covering all 5 regions and including enough high-severity Malaria cases in Chitindiva to trigger a CRITICAL alert and enough high-severity Typhoid in Kazangarare to trigger a WARNING alert. This ensures the dashboard is visually rich during the NBCC presentation.

```
node src/seed.js
```

### 4.3 Error Handling

All API errors must return the structure:
```json
{ "error": true, "message": "Human-readable description", "code": "ERROR_CODE" }
```

Frontend components must handle three states for every data-fetching operation:
1. **Loading** — skeleton/spinner UI.
2. **Error** — error banner with retry button.
3. **Success** — populated UI.

### 4.4 Accessibility

- All interactive elements have accessible labels (`aria-label` on web, `accessibilityLabel` on mobile).
- Colour is never the sole indicator of meaning — CRITICAL alerts include the word "CRITICAL" and a bell icon in addition to the red colour.
- Minimum touch target size on mobile: 44×44dp.

---

## PART 5 — FILE STRUCTURE OVERVIEW

```
/rural-health-ai-surveillance
  /backend
    (see §1.2)
  /web
    /public
    /src
      /api
        api.js
      /components
        AlertBanner.jsx
        KpiCard.jsx
        DiseaseBar.jsx
        RegionalBar.jsx
        Sidebar.jsx
        TopBar.jsx
        ProtectedRoute.jsx
      /contexts
        AuthContext.jsx
        TrendsContext.jsx
      /pages
        LandingPage.jsx
        PasscodeGate.jsx
        DashboardPage.jsx
        AlertsPage.jsx
        RegionalMapPage.jsx
        NotFoundPage.jsx
      /styles
        tokens.css
      App.jsx
      main.jsx
    index.html
    vite.config.js
    tailwind.config.js
  /mobile
    /assets
    /src
      /api
        api.js
      /components
        AlertCard.jsx
        DiseaseBar.jsx
        KpiCard.jsx
        RegionCard.jsx
      /screens
        PasscodeScreen.jsx
        OverviewScreen.jsx
        AlertsScreen.jsx
        RegionsScreen.jsx
        LogCaseScreen.jsx
      /navigation
        AppNavigator.jsx
      /context
        AuthContext.jsx
    App.js
    app.json
  README.md
```

---

## PART 6 — DEVELOPER SETUP INSTRUCTIONS (for README)

```bash
# 1. Clone and install
cd backend && npm install
cd ../web && npm install
cd ../mobile && npm install

# 2. Seed demo data
cd backend && node src/seed.js

# 3. Start backend
cd backend && npm run dev      # runs on http://localhost:3001

# 4. Start web dashboard
cd web && npm run dev          # runs on http://localhost:5173

# 5. Start mobile app
cd mobile && npx expo start    # scan QR code with Expo Go
```

---

## PART 7 — NBCC PRESENTATION NOTES

During the live demonstration, use the **Log Case** screen or the seed script to show:
1. A new High-severity Malaria case logged for Chitindiva → watch the dashboard update within 60 seconds.
2. The CRITICAL alert banner appearing automatically — no manual refresh needed.
3. The Daily Timeline bar chart updating in real time.
4. The Regional Load bar for Chitindiva growing and turning red.

This live loop demonstrates the full pipeline: **patient symptom check → anonymous case log → outbreak detection → CHW dashboard alert** in under 2 minutes.

---

*End of Engineering Specification — Rural Health AI Epidemiological Surveillance Module*
*Prepared for NBCC 2026 | Hurungwe District Community Health Application*
