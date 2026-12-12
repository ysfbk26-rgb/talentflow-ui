# TalentFlow UI - Frontend Architecture (Phase 1)

Angular 22 (standalone components, signals, zoneless, OnPush, SSR) for **talentflow-api**
(Spring Boot, Java 25, PostgreSQL). The app is organised **by feature**, mirroring the backend modules.

## Folder structure

```
src/
├─ environments/                environment.ts (prod) / environment.development.ts (ng serve)
├─ styles.scss                  imports the design system (order matters)
├─ styles/
│  ├─ _tokens.scss              tier 1: raw palette + spacing/typography/radius/motion scales
│  ├─ _themes.scss              tier 2: semantic tokens, :root = light, [data-theme='dark'] = dark
│  ├─ _base.scss                reset + element defaults
│  ├─ _primitives.scss          .btn, .input/.select, .table, .skeleton, .page-header, utilities
│  └─ _mixins.scss              breakpoints (up/down) for component styles
└─ app/
   ├─ app.config.ts             router, HttpClient + interceptors, hydration, title strategy, theme init
   ├─ app.routes.ts             lazy feature routes + role guards
   ├─ app.routes.server.ts      /login prerendered, authenticated pages rendered client-side
   ├─ core/                     app-wide singletons (one instance, never feature-specific)
   │  ├─ api/                   PageResponse/ProblemDetail models, ApiError, errorInterceptor, http params
   │  ├─ auth/                  AuthService (signals), authInterceptor, authGuard/guestGuard, roleGuard, DTOs
   │  ├─ config/                API_BASE_URL + APP_ENVIRONMENT injection tokens
   │  ├─ layout/                AppShellComponent, navigation.ts (features, roles, icons), title strategy
   │  ├─ storage/               SSR-safe localStorage wrapper + all storage keys
   │  └─ theme/                 ThemeService (light/dark signal)
   ├─ shared/                   reusable, app-agnostic building blocks (no feature imports)
   │  ├─ ui/                    UI kit, public API in shared/ui/index.ts
   │  ├─ pages/                 ComingSoonPage + comingSoonRoutes() for unbuilt features
   │  └─ utils/
   └─ features/                 one folder per backend module, lazy loaded
      ├─ auth/ dashboard/ employees/ catalogue/ imports/
      ├─ compliance/ requests/ certifications/ ifcam/ audit/ ai-assistant/   (placeholders)
      └─ errors/                forbidden + not-found
```

Inside a feature: `<feature>.routes.ts`, `pages/` (routed smart components that call services),
`components/` (feature-only presentational pieces), `services/` (typed HTTP clients) and
`models/` (TypeScript interfaces that mirror the Spring DTO records one-to-one).

**Dependency rules:** `features -> core, shared`; `core -> shared`; `shared -> nothing app-specific`.
Features never import each other's pages. They may reuse another feature's `services/` or `models/`, as the dashboard does.

## Design system & light/dark mode

1. **Never write a colour in a component.** Use semantic tokens: `var(--bg-surface)`, `var(--text-secondary)`, `var(--border-subtle)`, `var(--btn-primary-bg)`, `var(--status-at-risk-fg)`.
2. `_themes.scss` defines **the same variable names twice**: once on `:root` (light) and once on `[data-theme='dark']`.
   `ThemeService` sets `data-theme` on `<html>`, so every component switches theme by itself.
3. To change the brand colour, edit `--color-primary*` / `--btn-primary-*` in `_themes.scss`. To add a token, add it to **both** theme blocks.
4. Spacing, radius, font sizes and motion come from `_tokens.scss` (`--space-4`, `--radius-lg`, `--text-sm`, ...).
5. Breakpoints in component SCSS: `@use 'styles/mixins' as *;  @include down(md) { ... }`.

```ts
const theme = inject(ThemeService);
theme.theme();       // 'light' | 'dark'  (signal)
theme.toggle();      // persisted in localStorage('tf.theme')
theme.useSystemTheme();
```
An inline script in `index.html` applies the saved theme before Angular boots, so the page never flashes the wrong theme.

## UI kit (`src/app/shared/ui`)

| Component | Usage |
|---|---|
| `AppButtonComponent` | `<button appButton variant="primary\|secondary\|ghost\|danger" size="sm\|md\|lg" [loading]="x" fullWidth iconOnly>` (also on `<a>`) |
| `AppBadgeComponent` | `<app-badge tone="neutral\|primary\|info\|success\|warning\|danger">` |
| `AppStatusPillComponent` | `<app-status-pill status="AT_RISK" />`, mapped centrally in `status-pill.config.ts` |
| `AppCardComponent` | `<app-card title subtitle [padded]>` with slots `[card-actions]`, `[card-footer]` |
| `AppKpiCardComponent` | `<app-kpi-card label value suffix delta icon tone loading hint />` |
| `AppModalComponent` | native `<dialog>` (focus trap, Escape, backdrop): `[open]`, `(closed)`, slots `[modal-header]`, `[modal-footer]` |
| `ToastService` | `toasts.success('Saved')`, `.error(title, message)`, rendered by `<app-toast-container />` in App |
| `AppIconComponent` | `<app-icon name="users" [size]="18" />`. Add icons in `icons.ts` |
| `AppDataTableComponent<T>` | see below |

### Reusing the data table

```ts
columns: TableColumn<EmployeeSummary>[] = [
  { key: 'fullName', header: 'Employee', sortable: true },
  { key: 'businessUnit', header: 'Business unit', value: (e) => e.businessUnit?.name },
  { key: 'active', header: 'Status', align: 'end', hideBelow: 'md' },
];
```
```html
<!-- client mode: give it every row; search/sort/paging happen in the browser -->
<app-data-table [rows]="rows()" [columns]="columns" [loading]="res.isLoading()" />

<!-- server mode: give it one page + total and refetch on (queryChange) -->
<app-data-table mode="server" [rows]="page()?.content" [totalItems]="page()?.totalElements"
                [pageIndex]="query().page" [pageSize]="query().size"
                [rowClickable]="true" (rowClick)="open($event)" (queryChange)="onQuery($event)">
  <div table-actions class="filters"> ...selects/buttons... </div>
  <ng-template appCell="active" [appCellOf]="rows()" let-row>
    <app-status-pill [status]="row.active ? 'ACTIVE' : 'INACTIVE'" />
  </ng-template>
</app-data-table>
```
Inputs also include `searchable`, `paginated`, `pageSizeOptions`, `initialSort`, `bordered`, `dense`, `emptyTitle`, `emptyMessage`, `caption`, `trackBy`.
`[appCellOf]` is optional. It only gives `let-row` its type.

## HTTP, auth & errors

- **API base URL:** `API_BASE_URL` token from `environment*.ts` (`http://localhost:8080/api/v1`). The backend CORS config allows `http://localhost:4200`.
- **Auth:** `AuthService.login({ email, password, role })` -> `POST /auth/login`. The single-role JWT is stored in localStorage and dropped at `expiresAt`.
  `user()`, `activeRole()`, `isAuthenticated()`, `hasRole(...)`, `loadMe()`, `logout()`.
- `authInterceptor` adds `Authorization: Bearer` only to API calls. `errorInterceptor` parses RFC 7807
  `ProblemDetail` (`title`, `detail`, `code`, `errors[]`) into `ApiError`, shows a toast, and logs out on 401.
  To handle an error yourself, pass `new HttpContext().set(SKIP_ERROR_TOAST, true)`.
- **Role access** lives in one place, `core/layout/navigation.ts` (`APP_FEATURES`). Both the sidebar and `roleGuard` read it.
  Guards only shape the UX. The API stays the authority through `@PreAuthorize`.

## Adding a feature (Phase 3 recipe)

1. Create `features/<name>/models` (mirror the Java records), `services/<name>-api.service.ts` and `pages/`.
2. Replace `comingSoonRoutes(...)` in `features/<name>/<name>.routes.ts` with real routes.
3. Set `status: 'available'` (and the roles) for the feature in `APP_FEATURES`.
4. Build the pages from the UI kit and tokens only, and use `rxResource` for data loading.

## Commands

```bash
npm start            # ng serve on http://localhost:4200 (development environment)
npm run build        # production build (SSR + prerendered /login)
npm test             # vitest unit tests
npx prettier --write "src/**/*.{ts,html,scss}"
```
