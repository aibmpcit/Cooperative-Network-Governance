# Barbaza MPC Officers Information System

Keeps the records of Barbaza Multi-Purpose Cooperative's officers: their profiles, every position and committee term they have held, the trainings they attended, and a full audit trail. The specification is in [barbaza-mpc-ois.md](barbaza-mpc-ois.md).

Built with Next.js, TypeScript, Prisma, and MySQL 8.

## Set up

You need Node.js 22 or newer and a running MySQL 8 server (Laragon works).

1. Copy `.env.example` to `.env`. Set `DATABASE_URL` and a new `AUTH_SECRET`.
2. Run:

   ```bash
   npm install
   npm run db:create   # creates the database if it doesn't exist
   npm run db:push     # creates the tables
   npm run db:seed     # adds sample data, only if there are no accounts yet
   npm run dev
   ```

3. Open http://localhost:3000.

## Sample accounts

All use the password `password`.

| Username | Role | Can use |
| --- | --- | --- |
| `superadmin` | Super Admin | Everything, including users, the audit trail, and the recycle bin |
| `boardsec` | Board Secretary | Officers, leadership history, officer reports, reference data |
| `hrdev` | HR Development Specialist | Trainings, attendance, certificates, training reports. Sees officer names and ID numbers only |

## Start with real records

The sample officers are made up, so use a separate database for real records. Put a new database name in `DATABASE_URL`, and add these to `.env`:

```bash
ADMIN_NAME="Your Name"
ADMIN_USERNAME="yourname"
ADMIN_EMAIL="you@example.com"
ADMIN_PASSWORD="<a strong password>"
```

Run `npm run db:create`, `npm run db:push`, and `npm run db:seed`. This creates the dropdown lists and one Super Admin account, with no sample people. Remove the `ADMIN_` lines from `.env` afterwards, then create the other accounts under User management.

## Run it for real use

```bash
npm run build
npm start
```

Serve it over HTTPS. Back up these two things together:

- the MySQL database
- `storage/uploads` (or the folder in `UPLOAD_DIR`), which holds officer photos and certificates

These files are outside `public/` on purpose. They open only for signed-in users whose role allows it.

## Good to know

- Officers, trainings, and users are never permanently deleted. They go to the recycle bin, where a Super Admin can restore them.
- A new assignment never overwrites an old one. The earlier term is closed and stays in the history.
- Sessions end after 8 hours. Ten wrong passwords in 15 minutes lock an account for a while.

## Where things are

| Path | Contents |
| --- | --- |
| `app/dashboard` | One folder per screen: `page.tsx` checks access and loads data, `view.tsx` is the interface |
| `lib/actions.ts` | Every change to the data. Each goes through `lib/server/act.ts`, which checks the role and writes the audit entry |
| `lib/permissions.ts` | Who can do what |
| `lib/schemas.ts` | Validation rules shared by the forms and the server |
| `prisma/schema.prisma` | Database tables |

## Checks

```bash
npm test
npm run typecheck
npm run lint
```
