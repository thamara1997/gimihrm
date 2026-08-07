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

1. **Schema:** `users`, `employees`, `departments`, `roles` in `src/db/schema/`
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

## Phase 3 — Attendance

1. Schema: `attendance_records`, `holidays`, shift config (start/end time, grace period)
2. **Employee view (mobile-first):** big Check-In / Check-Out button on the employee dashboard — this is the screen they'll open most on their phones. Capture timestamp + optional geolocation.
3. **Admin view:** attendance table by date/employee, monthly summary, late/absent auto-flagging, CSV export
4. Regularization request flow (employee requests a correction → manager approves)

**Deliverable:** employees can check in/out from their phone browser; HR can see live attendance status and pull monthly reports.

---

## Phase 4 — Leave Management

1. Schema: `leave_types`, `leave_balances`, `leave_requests`
2. **Employee view (mobile-first):** "Apply for Leave" form (shadcn `Form` + `Calendar` + `Select`), leave balance cards, request history/status
3. **Admin/Manager view:** pending approvals queue, approve/reject with comment, team leave calendar
4. Auto-deduct balance on approval, auto-block overlapping attendance days

**Deliverable:** full leave request → approval → balance update cycle, usable end-to-end from a phone.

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