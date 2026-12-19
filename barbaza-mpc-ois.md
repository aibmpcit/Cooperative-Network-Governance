# MASTER PROMPT — Barbaza MPC Officers Information System (BMPC-OIS)

You are a senior full-stack engineer. Build a modern, secure, scalable, and responsive web-based system called **Barbaza MPC Officers Information System (BMPC-OIS)** for **Barbaza Multi-Purpose Cooperative (Barbaza MPC)**.

The system is the cooperative's single source of truth for its officers: who they are, which positions and committees they have held and when, which trainings and seminars they attended, and the full leadership history of the cooperative from past to present.

Build the complete, working system: database schema, seed data, authentication, all modules, and UI. Do not leave placeholder pages or "TODO" features.

---

## 1. TECHNOLOGY STACK

- **Framework:** Next.js (App Router) with TypeScript, Server Components and Server Actions
- **Database:** MySQL 8 (local development via Laragon/XAMPP)
- **ORM:** Prisma (MySQL provider)
- **Authentication:** Auth.js (NextAuth v5), Credentials provider, JWT sessions
- **Password hashing:** bcrypt
- **Validation:** Zod (shared between client forms and server actions) + React Hook Form
- **UI:** Tailwind CSS, lucide-react icons, TanStack Table for data tables, Recharts for dashboard charts
- **Exports:** jsPDF + jspdf-autotable (PDF), SheetJS/xlsx (Excel), CSV
- **Date handling:** date-fns

Environment variables (`.env`, never committed):

```
DATABASE_URL="mysql://root:@localhost:3306/bmpc_ois"
AUTH_SECRET="<random 32-byte base64 string>"
```

Before writing code, read the installed framework version's documentation and follow its current conventions; heed any deprecation notices.

---

## 2. USER ROLES AND ACCESS

Access is enforced on **both** the server (route protection middleware/proxy + checks inside every server action and API route) **and** the UI (role-based sidebar and button visibility). Hiding a button is never the only protection.

### 2.1 Super Admin
Full system access.
- **Modules:** Dashboard, Officers, Trainings, Reports, User Management, Reference Data, Audit Trail, Recycle Bin
- Create, read, update, soft-delete, and **restore** all records
- Manage users, roles, and reference data
- View all audit logs

### 2.2 Board Secretary
- **Modules:** Dashboard (governance view), Officers, Reports (officer reports), Reference Data
- Full create/read/update/soft-delete on officers, terms, and committee assignments
- View complete officer and leadership history
- **Cannot** access User Management, Audit Trail, or Recycle Bin
- **Cannot** restore deleted records

### 2.3 HR Development Specialist
- **Modules:** Dashboard (training view only), Trainings, Reports (training reports)
- Full create/read/update/soft-delete on trainings and attendance
- May **view** officer names only for selecting training attendees (no access to officer profiles or personal data)
- **Cannot** access Officers module, User Management, Audit Trail, or Recycle Bin
- **Cannot** restore deleted records

### 2.4 Permission matrix

| Module | Super Admin | Board Secretary | HR Dev. Specialist |
|---|---|---|---|
| Dashboard | Full | Governance view | Training view |
| Officers | CRUD + Restore | CRUD | — |
| Trainings | CRUD + Restore | — | CRUD |
| Reports | All | Officer reports | Training reports |
| Reference Data | Full | Full | — |
| User Management | Full | — | — |
| Audit Trail | View | — | — |
| Recycle Bin | Restore | — | — |

---

## 3. AUTHENTICATION

- Single login field: **Username OR Email**, plus Password
- Passwords hashed with bcrypt (cost ≥ 10); never stored or logged in plain text
- Reject login for INACTIVE or soft-deleted accounts with a clear message
- Generic error for wrong credentials ("Invalid username/email or password") — do not reveal which part was wrong
- Session lifetime: 8 hours; automatic logout on expiry
- Logout button in the header; log every LOGIN, LOGOUT, and FAILED_LOGIN to the audit trail with IP address
- Unauthenticated visitors to any `/dashboard` route are redirected to `/login`; authenticated users visiting `/login` are redirected to the dashboard
- Users can change their own password from a "My Account" page (requires current password)

---

## 4. DASHBOARD MODULE

Show a role-specific dashboard with stat cards, charts, and lists.

### Super Admin
- Total officers, Active officers, Inactive officers, Historical (former) officers
- Upcoming trainings, Completed trainings
- Officers per committee (bar chart), Officers per position (bar chart), Officers per branch
- Recent activities (last 10 audit entries)
- Audit trail summary (actions per type, last 7 days)

### Board Secretary
- Officer statistics (total / active / inactive)
- Current committees with member counts
- Position distribution chart
- Leadership history overview (recent term changes, terms ending within 60 days)

### HR Development Specialist
- Upcoming trainings (next 30 days)
- Completed trainings this year
- Training participation analytics (attendance per training, per month)
- Officers with no training attended this year

---

## 5. OFFICERS MODULE

Manages all officer records from past to present. Officers list is a searchable, filterable, paginated table with a profile page per officer.

### 5.1 Officer information

**Personal Information**
- Officer ID No. (unique)
- Last Name, First Name, Middle Name, Suffix
- Date of Birth (show computed age)
- Sex
- Civil Status (from Reference Data)
- Contact Number, Email
- Address
- Photo (upload, JPG/PNG, max 2 MB, stored under `public/uploads/officers/`)

**Family Information**
- Spouse name
- Dependents (repeatable): Name, Relationship, Date of Birth

**Organizational Information** — stored as *terms* (see 5.2)
- Branch (from Reference Data)
- Position (from Reference Data)
- Committee (from Reference Data)
- Unit (from Reference Data)
- Role within committee (e.g., Chairperson, Vice-Chairperson, Secretary, Member)
- Term Start, Term End

**Employment Details**
- Occupation / Employer
- Membership date with the cooperative

**Educational Information** (repeatable)
- Educational Attainment (from Reference Data)
- School / Institution
- Course / Degree
- Year Graduated

**Trainings** — read-only list on the profile, pulled from the Trainings module attendance records

**Status Information**
- Active / Inactive
- When set to **Inactive**, both are **required**: End of Term date and Reason for Inactive Status
- Reactivating an officer clears nothing — the previous inactive record stays in history

### 5.2 Officer history tracking

Every position/committee assignment is a separate **term record** (`officer_terms`). Terms are never overwritten — a new assignment creates a new term and closes the previous one (sets its Term End and `is_current = false`).

The system must answer questions such as:
- "Who have been the Board Chairpersons of Barbaza MPC, in order?"
- "List every Audit Committee Secretary since 2010."
- "Show all committee memberships of officer X."

Requirements:
- Preserve all previous terms, positions, and committee memberships permanently
- Inactive and former officers remain visible in history and reports
- **Leadership History** page with filters: Committee, Position, Branch, Term (date range), Status
- **Officer timeline** on each profile showing every term in chronological order
- Warn (do not block) when assigning a position that already has a current holder in the same committee/branch

---

## 6. TRAININGS MODULE

Manages past, current, and future trainings and seminars.

### Training details
- Topic / Title
- Description
- Venue
- Training Date (start) and End Date (for multi-day trainings)
- Training Type (from Reference Data)
- Mode: Face-to-Face (F2F) or Virtual
- Organizer
- Resource Speaker
- Status: Upcoming, Completed, Cancelled (Cancelled requires a reason)

### Attendance management
- Add attendees by searching active officers (multi-select)
- Mark each attendee Present / Absent
- Optional certificate upload per attendee (PDF/JPG/PNG)
- Attendance count shown on the training list

### Rules
- Future trainings can be scheduled
- Soft delete only; restore by Super Admin
- Search and filter by date range, venue, type, mode, status

---

## 7. REPORTS MODULE

Printable and exportable reports (PDF, Excel, CSV). Every report applies the current filters and shows the cooperative name "Barbaza Multi-Purpose Cooperative", report title, filters used, date generated, and the name of the user who generated it.

- Officers List (filters: position, committee, branch, unit, status, term)
- Historical Officers / Leadership History (per position or committee)
- Committee History
- Active vs Inactive Officers
- Training List
- Training Attendance (per training and per officer)

Generating an export is logged in the audit trail (action EXPORT).

---

## 8. USER MANAGEMENT MODULE (Super Admin only)

### User information
- Full Name, Username (unique), Email (unique), Password, Role, Status (Active/Inactive)

### Features
- Create, edit, deactivate/activate users
- Reset a user's password (Super Admin sets a temporary password)
- Assign roles
- Soft delete users; a Super Admin cannot delete or deactivate their own account
- At least one active Super Admin must always exist

---

## 9. REFERENCE DATA MODULE

Centralized management of all dropdown values, one tab per table:

- Positions
- Committees
- Branches (with location)
- Units
- Committee Roles
- Educational Attainment
- Civil Status
- Training Types

Features:
- Add / edit / activate / deactivate values
- Prevent duplicates (case-insensitive unique names)
- Inactive values disappear from dropdowns for new records but still display on existing and historical records
- A value in use cannot be hard-deleted; it can only be deactivated

Seed sensible defaults (e.g., Positions: Chairperson, Vice-Chairperson, Secretary, Treasurer, Member; Committees: Board of Directors, Audit Committee, Election Committee, Credit Committee, Ethics Committee, Mediation and Conciliation Committee, Education and Training Committee, Gender and Development Committee; Civil Status: Single, Married, Widowed, Separated; Training Types: Seminar, Workshop, Orientation, Conference).

---

## 10. AUDIT TRAIL MODULE (Super Admin only)

Log every important action with:
- User, Action Type, Module, Description, Record ID
- Old values and new values (JSON) for updates
- IP address
- Date and time

Tracked actions: LOGIN, LOGOUT, FAILED_LOGIN, CREATE, UPDATE, DELETE, RESTORE, STATUS_CHANGE, PASSWORD_RESET, EXPORT.

Audit log view: paginated table, filter by user, action type, module, and date range; detail view shows the old/new value diff. Audit logs are append-only — nobody can edit or delete them.

---

## 11. SOFT DELETE AND RECYCLE BIN

All deletions are soft deletes.
- Deleted records are never permanently removed from the database
- Deleted records do not appear in normal listings, dropdowns, or reports
- Fields on every soft-deletable table: `deleted_at`, `deleted_by`, `restored_at`, `restored_by`
- **Recycle Bin** page (Super Admin only) lists deleted officers, trainings, and users with who deleted them and when, and a Restore button
- Every delete asks for confirmation; every delete and restore is audit-logged

---

## 12. NOTIFICATIONS

In-app notification bell in the header:
- Terms ending within 30 days (Super Admin, Board Secretary)
- Upcoming trainings within 7 days (Super Admin, HR Development Specialist)
- Mark as read / mark all as read

---

## 13. SEARCH, FILTERING, AND TABLES

All list pages use server-side pagination, sorting, and search.

- **Officer filters:** name/ID search, position, committee, branch, unit, status, term date range
- **Training filters:** topic search, date range, venue, type, mode, status, attendee

Filters are reflected in the URL so filtered views can be bookmarked and shared.

---

## 14. DATABASE DESIGN (MySQL)

Normalize properly, use foreign key constraints, `created_at`/`updated_at` timestamps on every table, and soft-delete fields where listed.

Tables:
- `roles`, `users`
- `officers`, `officer_terms`, `dependents`, `officer_education`
- `positions`, `committees`, `committee_roles`, `branches`, `units`, `educational_attainments`, `civil_statuses`, `training_types`
- `trainings`, `training_attendees`
- `notifications`
- `audit_logs`

Key relationships:
- `officer_terms` → `officers`, `positions`, `committees`, `committee_roles`, `branches`, `units`
- `training_attendees` → `trainings`, `officers` (unique on training + officer)
- `users` → `roles`
- `audit_logs` → `users`

Provide a Prisma schema, run it against MySQL, and provide a seed script (`npx prisma db seed`) that creates roles, reference data, the sample accounts below, and ~15 sample officers with terms spanning several years plus a few sample trainings.

---

## 15. UI / UX

- Clean, professional admin dashboard suited to a cooperative
- Responsive (desktop, tablet, mobile); collapsible sidebar
- Header with Barbaza MPC logo/name, notification bell, user menu (My Account, Logout)
- Sidebar menu shows only the modules the user's role can access
- Stat cards, charts, data tables with pagination, search and filters
- Modal or dedicated-page forms with inline validation errors
- Toast messages for success/error
- Confirmation dialogs for delete, deactivate, and status changes
- Empty states and loading states on every list
- Print-friendly layout for officer profiles and reports
- Color theme: professional cooperative style (e.g., deep green or navy primary, neutral grays, white surfaces)

---

## 16. SECURITY

- Password hashing (bcrypt)
- Server-side Zod validation on every input, even if the client validates too
- SQL injection prevention (parameterized queries via the ORM only)
- CSRF protection (framework/Auth.js built-in)
- Role checks in route protection **and** inside every server action / API route
- File uploads: validate type and size, randomize stored file names
- Session timeout (8 hours)
- No secrets in source control

---

## 17. SAMPLE ACCOUNTS (seeded)

| Role | Username | Email | Password |
|---|---|---|---|
| Super Admin | `superadmin` | superadmin@barbazampc.coop | `password` |
| Board Secretary | `boardsec` | boardsecretary@barbazampc.coop | `password` |
| HR Development Specialist | `hrdev` | hr@barbazampc.coop | `password` |

These are for development only; the README must instruct changing them before production use.

---

## 18. BUSINESS RULES SUMMARY

1. Officer history is kept permanently; terms are never overwritten.
2. Inactive officers still appear in historical records and reports.
3. Setting an officer inactive requires an End of Term date and a reason.
4. Trainings can be scheduled in the future.
5. Module access is restricted strictly by role, on the server.
6. Only Super Admin can restore soft-deleted records.
7. Board Secretary and HR Development Specialist cannot restore deleted records.
8. Every create, update, delete, restore, status change, login, logout, and export is audit-logged.
9. Reference values in use are deactivated, never deleted.

---

## 19. DELIVERABLES

1. Complete source code in the stack above
2. Prisma schema and seed script
3. `.env.example`
4. `README.md` with: requirements, setup steps (create database, install, generate, push schema, seed, run), sample accounts, and a short guide per role
5. The app runs with:
   ```
   npm install
   npx prisma db push
   npx prisma db seed
   npm run dev
   ```
   and is usable at http://localhost:3000

---

## 20. EXPECTED OUTCOME

Barbaza MPC Officers Information System is a centralized officer and governance records platform for Barbaza Multi-Purpose Cooperative. It preserves the cooperative's institutional leadership history, manages officer training and development, enforces role-based access and accountability through a full audit trail, and makes officer information easy to find, report, and export.
