# KLX Learning Hub (TalentFlow) — Frontend UI

Web application for **KLX Learning Hub (TalentFlow)**, built with **Angular 22** (standalone components, signals, zoneless change detection, `OnPush`, SSR-ready) and a custom glassmorphism design system supporting light and dark themes.

---

## Key Capabilities

- **Role-Based Workspaces:** Tailored navigation, dashboards, and actions for `EMPLOYEE`, `MANAGER`, `TRAINING`, and `FINANCE`.
- **Multi-Language Support (Angular i18n):** Instant live switching across **5 languages** — English (`en`), Portuguese (`pt`), French (`fr`), Italian (`it`), and Spanish (`es`) — with **637 translation keys per language**, registered Angular locale formatting for dates/numbers, `localStorage` persistence (`talentflow.locale`), and a topbar + login switcher.
- **Learning & Compliance Management:** Course catalogue CRUD/enrolment/assignments, `PIFOR` & mandatory compliance dashboards with CSV export, manager/training reminders, training requests & sequential approvals, and certification tracking.
- **IFCAM & Data Operations:** Multi-source dataset imports with batch inspection, IFCAM 28-column directory & change report CSV exports, and searchable audit trail.
- **Grounded AI Assistant:** Role-scoped conversational assistant with suggested prompts grounded in live backend data.
- **Future Mode:** Interactive foresight suite featuring Time Machine, Voice Brief, Skill Constellation, and Career Path exploration (`Alt+Shift+F` or the topbar **Travel to the future** toggle).

---

## Tech Stack

- **Framework:** Angular 22 (standalone, Signals, `provideZonelessChangeDetection()`, `OnPush`, SSR)
- **Styling:** SCSS token architecture (`_tokens.scss`, `_themes.scss`, `_glass.scss`, `_primitives.scss`) with light/dark theme switching
- **Internationalization:** Signal-reactive `I18nService`, `TranslatePipe` (`t`), Angular `@angular/common/locales/{pt,fr,it,es}`, static JSON dictionaries (`src/app/core/i18n/locales/*.json`)
- **Testing:** Vitest via Angular CLI (`npm test -- --watch=false` — **23 passing tests across 8 files**)
- **Production Serving:** Multi-stage Node 22 → Nginx container (`nginx.conf`) with SPA fallback, gzip, `32m` dataset upload limit, and `/api/` reverse proxy to the backend

---

## Project Structure

```text
src/app/
├── core/
│   ├── api/            HTTP client helpers & translated error interceptor
│   ├── auth/           JWT session state, role guards, and demo login helpers
│   ├── future/         Future Mode state service & warp transition overlay
│   ├── i18n/           I18nService, TranslatePipe, specs, and en/pt/fr/it/es JSON locales
│   ├── layout/         AppShellComponent (sidebar, topbar, theme & language switchers)
│   ├── notifications/  Notification bell and drawer
│   └── storage/        Centralized localStorage keys
├── features/
│   ├── ai-assistant/   Grounded AI assistant & suggested prompts
│   ├── audit/          Audit trail explorer
│   ├── auth/           Login page with role selector and demo account picker
│   ├── catalogue/      Course catalogue, enrol, assign, bulk assign, create/edit/retire dialogs
│   ├── certifications/ Certification tracking & expiry overview
│   ├── compliance/     Compliance obligations, CSV export, and My Learning panel
│   ├── dashboard/      Role-scoped KPI cards & compliance overview
│   ├── employees/      Employee directory and compliance reminder dialog
│   ├── errors/         403 Forbidden and 404 Not Found pages
│   ├── future/         Time Machine, Voice Brief, Skill Constellation, and Career Path
│   ├── ifcam/          IFCAM sync runs, directory & change report CSV downloads
│   ├── imports/        Dataset uploader and import batch diagnostics
│   └── requests/       Training requests and sequential approval actions
└── shared/
    ├── components/     LanguageSwitcherComponent and shared widgets
    ├── ui/             Glassmorphism data table, KPI cards, modals, buttons, badges, toasts
    └── utils/          Download and formatting utilities
```

---

## Demo Accounts (Local `dev` API)

Password for all `dev` demo accounts: `ChangeMe-dev-only`

| Role | Email |
| --- | --- |
| `EMPLOYEE` | `adriana.esteves.00279@example.invalid` |
| `MANAGER` | `adriana.ramos.01875@example.invalid` |
| `TRAINING` | `pedro.almeida.luar.00030@example.invalid` |
| `FINANCE` | `pedro.almeida.luar.00030@example.invalid` |

---

## Running Locally

### Prerequisites
- **Node.js 22+** and **npm**
- Backend API running at `http://localhost:8080/api/v1` (see `talentflow-api`)

### Development Server

```bash
npm install
npm start
```

Open `http://localhost:4200/`.

- **Development (`ng serve`)** uses `src/environments/environment.development.ts` pointing to `http://localhost:8080/api/v1`.
- **Production (`ng build`)** uses `src/environments/environment.ts` with relative `/api/v1`, proxied by `nginx.conf` to `http://api:8080/api/` in Docker.

---

## Testing & Building

```bash
# Run unit tests once (Vitest, headless)
npm test -- --watch=false

# Production build
npm run build
```

---

## Docker & CI/CD

- **`Dockerfile` & `nginx.conf`**: Multi-stage Node 22 build served by `nginx:1.27-alpine`, serving Angular's browser bundle with SPA routing and proxying `/api/` requests to the backend container.
- **`.github/workflows/frontend-ci.yml`**:
  - Runs `npm ci`, `npm test -- --watch=false`, and `npm run build` on pushes and PRs to `main`, `master`, `dev`, and `develop`.
  - On merge/push to `master`, builds and pushes `ghcr.io/<owner>/talentflow-ui:latest` (and `:<sha>`) to GitHub Container Registry, and optionally connects via Tailscale + SSH to redeploy the `ui` container on the VPS when deployment secrets are configured.
