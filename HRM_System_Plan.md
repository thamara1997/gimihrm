# HRM System — Execution Plan (Build From Scratch)

**Stack:** Next.js (App Router) · Neon Postgres · Drizzle ORM · shadcn/ui · Auth.js
**Approach:** One Next.js app. Employee-facing routes are fully responsive — this *is* your mobile app for now, no separate codebase.

---

## Phase 0 — Project Initialization

Set up the skeleton before touching any feature.

```bash
npx create-next-app@latest hrm-system --typescript --tailwind --app --src-dir
cd hrm-system

# shadcn/ui
npx shadcn@latest init

# Core packages
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit

# Auth
npm install next-auth@beta

# Forms & validation
npm install react-hook-form zod @hookform/resolvers

# Utilities
npm install date-fns
```

**Folder structure to set up immediately:**
```
src/
├── app/
│   ├── (auth)/
│   ├── (admin)/
│   ├── (employee)/
│   └── api/
├── db/
│   ├── schema/
│   ├── index.ts          → Neon + Drizzle client
│   └── migrations/
├── lib/
│   ├── auth/
│   ├── attendance/
│   ├── leave/
│   └── payroll/
├── actions/               → server actions per module
└── components/
    └── ui/                 → shadcn components
```

Create your Neon project, grab the connection string, set `DATABASE_URL` in `.env.local`. Add `drizzle.config.ts` pointing at `src/db/schema` and `src/db/migrations`.

**Deliverable of this phase:** app boots, connects to Neon, shadcn components installable, empty route groups in place.

---

## Phase 1 — Auth & Foundation

This is the backbone everything else depends on — get it solid before building features.

1. **Schema:** `organizations`, `users`, `employees`, `departments`, `roles` in `src/db/schema/`
   - `organizations` → id, name, timezone, country — even running one company for now, having this table from day one means the system is portable to any org later without a schema migration
2. **Migrations:** `npx drizzle-kit generate` → `npx drizzle-kit push`
3. **Auth.js setup:** Credentials provider, session includes `role` + `employeeId`
4. **Middleware:** redirect based on role — `admin`/`hr` → `/admin/dashboard`, `employee` → `/employee/dashboard`. Block cross-access.
5. **Base layouts:**
   - Admin layout: shadcn sidebar (`Sidebar` component), desktop-first, full data tables
   - Employee layout: shadcn layout built **mobile-first** — bottom nav or hamburger drawer, large touch targets, since this doubles as the "mobile app"
6. **Seed script:** create a Super Admin user so you can log in on day one.

**Deliverable:** working login, role-based redirect, empty dashboards for both admin and employee that already look right on a phone screen.

---

## Phase 2 — Employee Management (Admin)

1. Schema additions: `employees` fields (designation, date_joined, manager_id, employment_type)
2. Admin: employee list (shadcn `DataTable`), add/edit employee (shadcn `Form` + `Dialog`), department management
3. Employee: basic profile view (read-only) on their own dashboard

**Deliverable:** HR can onboard all 20 employees into the system with logins.

---

## Phase 3 — Attendance (Pluggable, Vendor-Agnostic)

Built so any organization can configure whatever attendance hardware/method they actually own — you start with Hikvision, but the architecture never assumes it.

### Core Idea: One Normalized Event, Many Sources

Every attendance capture method — no matter the vendor or channel — gets translated into the same internal shape before it touches your core tables:

```ts
// The ONLY shape attendance logic ever deals with
type NormalizedAttendanceEvent = {
  organizationId: string
  employeeId: string
  timestamp: Date
  type: "check_in" | "check_out"
  source: "biometric" | "kiosk" | "app" | "admin"
  sourceDeviceId?: string       // which device/kiosk generated it
  latitude?: number             // only present for app-source events
  longitude?: number
}
```

Attendance status calculation, shift matching, and reporting all operate on this normalized shape — they never know or care whether an event came from a Hikvision device, a kiosk tablet, or someone's phone.

### Schema

```
shifts                  → id, org_id, name, start_time, end_time, grace_minutes
employee_shifts          → employee_id, shift_id, day_of_week (0-6), effective_from

attendance_settings       → org_id, enabled_methods (jsonb array: ["biometric","kiosk","app"]),
                          default_geofence_radius_m

biometric_devices        → id, org_id, vendor (hikvision | zkteco | essl | suprema | other),
                          name, connection_mode (pull | push), host, port,
                          sync_token, last_synced_at, status (active | offline)

kiosks                  → id, org_id, name, office_location_id, device_token,
                          check_in_method (qr | pin | tap), is_active

office_locations         → id, org_id, name, latitude, longitude, radius_meters (default 2000)

attendance_records        → org_id, employee_id, date, check_in, check_out,
                          source, source_device_id (nullable),
                          status (present/late/absent/half-day/short_leave),
                          latitude, longitude (nullable)
short_leave_requests       → employee_id, date, reason, auto_generated (bool),
                          status (pending/approved/rejected), approver_id
```

### Provider Adapter Layer

```
lib/attendance/providers/
├── types.ts             → the NormalizedAttendanceEvent contract every adapter must produce
├── hikvision.ts           → ISAPI polling adapter (your current device)
├── zkteco.ts             → ADMS push adapter (common alternative brand)
├── kiosk.ts              → normalizes kiosk tap/QR/PIN events
├── app-geofence.ts         → normalizes mobile/web check-in + Haversine radius check
└── index.ts              → registry: picks the right adapter based on `biometric_devices.vendor`
```

Adding a new biometric brand later means writing **one new adapter file** implementing the same interface — no changes to schema, UI, or reporting logic. This is the same pattern MintHRM, MiHCM, and most commercial HRM platforms use under the hood.

- **Hikvision (pull):** local sync agent polls `POST /ISAPI/AccessControl/AcsEvent?format=json` every few minutes, normalizes each punch, posts to `/api/attendance/sync`
- **ZKTeco and similar (push):** many budget biometric brands push punches directly to a server URL (ADMS protocol) — handled via a webhook endpoint `/api/attendance/webhook/:deviceToken`, no local agent needed
- **Kiosk:** shared tablet at the office running a simplified check-in screen (tap name / scan QR / enter PIN) — inherently "at the office" by definition, zero geofencing math required
- **App (geofenced):** employee's own phone, only accepted within `office_locations.radius_meters` of the org's registered location — outside that radius, auto-creates a `short_leave_requests` entry instead of marking present

### Organization Settings UI — `/admin/settings/attendance`

Tabbed settings page so any org can configure their own method mix without touching code:

- **General tab:** toggle which methods are enabled for this org (biometric / kiosk / app), set default geofence radius
- **Biometric Devices tab:** list of registered devices, "Add Device" → pick vendor from dropdown, enter host/port, generate a sync token for the local agent, test-connection button, last-synced status
- **Kiosks tab:** list of kiosks, "Add Kiosk" → name it, link to an office location, choose check-in method (QR/PIN/tap), generates a device pairing token
- **Geofence Locations tab:** manage office location(s) + radius per location (supports multiple offices later)
- **Shifts tab:** define shift templates, assign weekly patterns per employee

### Admin Attendance View
- `/admin/attendance` — live view of who's present/absent/late today, filterable by department, shows which source each punch came from
- Monthly summary per employee, CSV export
- Approval queue for regularization requests and auto-generated short leaves

**Deliverable:** attendance capture is fully settings-driven — you configure Hikvision today via the Biometric Devices tab, add a kiosk or another vendor later from the same settings page with zero code changes, and every event (regardless of source) lands in one unified, auditable table.

---

## Phase 4 — Leave Management (Employment-Type Aware)

Built as a **configurable policy engine** — admins define employment types and their leave rules as data, not hardcoded logic, since these numbers can change and shouldn't require a code deploy.

### Schema

```
employment_types         → id, org_id, name (Permanent | Probationary | Trainee | Contract),
                          is_probationary (bool)

leave_types             → id, org_id, name (Annual | Casual | Medical | No-Pay | Short Leave),
                          code, requires_document (bool), counts_as_paid (bool)

leave_policies           → id, org_id, employment_type_id, leave_type_id,
                          accrual_type (fixed_yearly | monthly_accrual),
                          amount, carry_forward_allowed (bool), max_carry_forward,
                          forfeits_on_type_change (bool)   → e.g. probation carry-forward
                                                            dies once they go permanent

employee_leave_balances    → employee_id, leave_type_id, year, allocated, used, carried_forward

leave_requests            → employee_id, leave_type_id, start_date, end_date,
                          duration_type (full_day | half_day | hours),
                          hours (nullable, for short leave), status, approver_id,
                          attachment_url (nullable, for medical certificates)

holiday_calendar          → id, org_id, date, name,
                          type (public | poya | mercantile),
                          optional (bool)   → true = employee may choose to work it
                                              (premium pay) or take it as leave
```

### Leave Policy Logic

- **Permanent:** fixed yearly allocation per policy (e.g. 14 annual / 7 casual / 7 medical) — no monthly accrual, granted at year start
- **Probationary/Trainee:** `monthly_accrual` (e.g. 1 day/month), `carry_forward_allowed: true` within probation, but `forfeits_on_type_change: true` — the moment their `employment_type` flips to Permanent, unused probation-accrued balance is zeroed and they start fresh on the Permanent policy
- **Mid-year conversion (probation → permanent):** a background job triggers on employment type change — grants full casual/medical immediately (not prorated, matching how the law treats these as available once confirmed), and **prorates annual leave** for the remaining months of the current calendar year (same logic pattern as the statutory 2nd-year proration table — 14/10/7/4 by quarter), then switches to the full 14-day cycle from the following January
- **No-Pay, Half-Day, Short Leave:** modeled as their own `leave_types`, not bolted onto attendance — `duration_type` handles half-day, `hours` field handles short leave (e.g. 2-hour early departure). These write into `attendance_records` as `status: half-day` / `short_leave` when approved, so payroll can read deductions from one place
- **Poya / Mercantile / Special holidays:** stored in `holiday_calendar` with `optional: true` — employee dashboard shows a choice: "Work this day (premium pay applies)" or "Take as holiday." If they work it, attendance is logged normally with a `is_premium_day` flag for payroll to apply the multiplier; if not, no leave balance is touched since it's a holiday, not their personal leave

### Employee View (mobile-first)
- Leave balance cards per type (Annual / Casual / Medical), auto-updating as policy dictates
- "Apply for Leave" form — leave type, date range or half-day/hours, reason, optional document upload
- Request history with status
- Upcoming optional holidays shown with the work-or-holiday choice where applicable

### Admin/Manager View
- `/admin/settings/leave-policies` — configure employment types and their leave policy matrix (the settings screen described above)
- `/admin/leave` — pending approvals queue, approve/reject with comment, team leave calendar
- Auto-deduct balance on approval, auto-block overlapping attendance days
- Visibility into who's on probation vs. permanent and their current accrual status

**Deliverable:** leave entitlements are fully driven by employment type and configurable policy — not hardcoded numbers — with correct mid-year proration on probation-to-permanent conversion, proper handling of no-pay/half-day/short-leave as first-class leave types, and optional-holiday work-or-take-leave choice for Poya/Mercantile days.

### How other HRM systems structure this
The pattern across Keka, Zoho People, and similar platforms is the same three-layer separation you're building: **(1) Shift** — defines *when* someone is expected to work (independent of leave), assigned per employee or inherited from a company default; **(2) Leave Policy** — defines *how much* leave someone accrues, tied to employment type/tenure, never to the shift; **(3) Holiday Calendar** — defines *company/region-wide* non-working days, layered on top of both. Keeping these three concerns in separate tables (as above) is exactly why changing someone's shift never affects their leave balance, and why a public holiday doesn't consume anyone's personal leave — a common bug in systems that conflate the three.

---

## Phase 5 — Payroll / Salary

1. Schema: `salary_structures`, `payroll_runs`, `payslips`
2. **Admin:** define salary structure per employee (basic, allowances, deductions — build as configurable JSON so EPF/ETF or tax rules don't need code changes), trigger monthly payroll run
3. Payroll run logic: pull attendance + approved leave → calculate deductions → generate payslip records
4. PDF generation for payslips (`@react-pdf/renderer`), bank transfer CSV export
5. **Employee view (mobile-first):** payslip history list, tap to view/download PDF

**Deliverable:** HR runs payroll monthly, employees see/download payslips from their phone.

---

## Phase 6 — Mobile-View Polish

Since the employee portal *is* the mobile app for now, this phase is dedicated purely to making it feel native:

- Audit every employee-facing screen at 375px width (iPhone SE size) — no horizontal scroll, no cramped tables
- Replace admin-style data tables with card lists on the employee side (attendance history, leave history, payslips)
- Add a persistent bottom nav (Home / Attendance / Leave / Payslips) using shadcn primitives
- Add `manifest.json` + icons so employees can "Add to Home Screen" — gives an app-like icon/launch experience with zero native app work
- Test check-in flow specifically on mobile Safari/Chrome (geolocation permission prompts behave differently than desktop)

**Deliverable:** employee portal feels like a dedicated app when opened on a phone, installable to home screen, no native app store dependency yet.

---

## Suggested Timeline

| Phase | Focus | Est. Time |
|---|---|---|
| 0 | Project init | 1–2 days |
| 1 | Auth & foundation | 3–4 days |
| 2 | Employee management | 3 days |
| 3 | Attendance | 4–5 days |
| 4 | Leave management | 4–5 days |
| 5 | Payroll | 5–6 days |
| 6 | Mobile polish | 3 days |

**Total: ~5–6 weeks** for a fully working internal HRM, built in order so each phase gives you something usable before moving to the next.

---

## Notes for Later (Not Now)
- Native mobile app (Expo/React Native) — only revisit if you need biometric check-in or true offline support
- Splitting payroll into its own service — only relevant at much larger team/eng headcount