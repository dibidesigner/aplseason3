# APL Season 3

APL Season 3 is a cricket score management application with a public cricket experience and a separate admin dashboard. Admin sign-in, SUPER_ADMIN user management, and tournament management are implemented. The MongoDB Atlas connection helper and health-check API are available; live Atlas connectivity depends on local credentials.

## Technology stack

- Next.js 16 with the App Router
- React and TypeScript with strict checking
- Tailwind CSS 4 and a small reusable CSS token system
- Redux Toolkit Query for server state, React Hook Form for forms, and Zod for request/form validation
- Mongoose, Cloudinary, Socket.IO client, and other requested application libraries for future features
- ESLint and Vitest/testing-library development tools

## Getting started

Use Node.js 20.9 or newer and npm. From the project root:

```bash
npm install
npm run dev
```

Before starting, copy `.env.example` to `.env.local` and configure the variables you need. In PowerShell, run `Copy-Item .env.example .env.local`. Set `JWT_SECRET` to a private random value of at least 32 characters. Set the `INITIAL_SUPER_ADMIN_*` values to initialize the development-only user store the first time an admin endpoint is used. Use a strong bootstrap password that meets the password policy. Do not commit or share `.env.local`.

Open [http://localhost:3000](http://localhost:3000) to view the public home. Public sections are available at `/matches`, `/teams`, `/players`, and `/points-table`. Admin sign-in is at `/admin/login`; once signed in, SUPER_ADMIN users can manage accounts at `/admin/users`.

The public match/team cards and admin summary cards use clearly labeled development sample data. User management stores development accounts in the ignored `.local-data/development-user-store.json` file. This adapter intentionally refuses to run in production; configure a durable production user repository before deploying. User passwords are bcrypt hashed, sessions use a signed HTTP-only cookie and are revocable, user changes create audit entries, and only SUPER_ADMIN can access user-management routes. Other admin modules remain placeholders.

## MongoDB Atlas setup

1. Create an account at [MongoDB Atlas](https://www.mongodb.com/atlas) and create a project.
2. Create a cluster in the project. Select a region close to the application server and choose a cluster tier appropriate for your workload.
3. Under **Security → Database & Network Access**, create a database user with a strong password and only the database permissions the application needs. Atlas application accounts and database users are separate.
4. Add the application server's outbound IP address or trusted CIDR range to the project's **IP Access List**. Avoid `0.0.0.0/0` unless you have an explicit reason and compensating controls.
5. In the cluster's **Connect** flow, choose the application/driver connection option and copy the SRV connection string. Replace its username and password placeholders with the database user's credentials. URL-encode special characters in credentials.
6. Copy `.env.example` to `.env.local` and set `MONGODB_URI` to the Atlas connection string. The database name is configured as `apl-season-3` by the application. Do not commit `.env.local` or share its contents.

Atlas connection setup is documented in the [MongoDB Atlas connection guide](https://www.mongodb.com/docs/atlas/driver-connection/), with IP list details in [Configure IP Access List Entries](https://www.mongodb.com/docs/atlas/security/ip-access-list/).

## Admin user management (development)

Admin accounts currently use a separate local JSON development repository so the CRUD flow can be exercised before user models and production persistence are designed. The Atlas connection is not used as a fallback store for user records.

1. Copy `.env.example` to `.env.local`.
2. Set `JWT_SECRET` to a random secret of at least 32 characters.
3. Set `INITIAL_SUPER_ADMIN_FULL_NAME`, `INITIAL_SUPER_ADMIN_USERNAME`, `INITIAL_SUPER_ADMIN_EMAIL`, `INITIAL_SUPER_ADMIN_MOBILE_NUMBER`, and `INITIAL_SUPER_ADMIN_PASSWORD`. Choose a strong password with at least 12 characters, upper and lowercase letters, a number, and a symbol.
4. Start with `npm run dev` and sign in at `/admin/login` using the bootstrap username or email and password.
5. Manage admin accounts at `/admin/users`. User changes, password resets, role changes, deactivation, and deletion invalidate affected sessions. The final active SUPER_ADMIN cannot be deactivated, demoted, or deleted.

The local store is created on first use and ignored by Git. To reset a local development store, stop the dev server and remove `.local-data/development-user-store.json`; the bootstrap values are then applied on its next initialization. Do not use this file store for production or multiple application instances. Production currently fails closed rather than storing credentials insecurely.

## Tournament management

After signing in, ADMIN and SUPER_ADMIN users can view `/admin/tournaments`; SUPER_ADMIN users can create, edit, publish/unpublish, change status, archive, and soft-delete tournaments. The create form is prefilled with APL Season 3 / APL-S3 / season 3, but does not seed a record automatically. Public published tournaments are visible at `/tournaments` and through `/api/public/tournaments`.

Tournament data uses the same development JSON repository as users. New tournaments begin as private drafts. T10 and T20 overs are fixed at 10 and 20; CUSTOM supports 1–50 overs. Registration must end before the tournament begins. Public details omit drafts and private tournaments. Active/completed tournaments are not deletable; completed tournaments are archived to preserve history. Tournament deletion now checks the teams stored in the shared development repository. Team logos use the temporary local upload adapter described in the Team Management section.

See [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) for permissions, lifecycle rules, and local development guidance. See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for endpoint and data contracts.

## Team management

ADMIN and SUPER_ADMIN users can view `/admin/teams`; SUPER_ADMIN users can create, edit, activate/deactivate, and delete teams. Each team belongs to a draft, upcoming, or active tournament. Team names and codes are unique within that tournament, and deletion is blocked when membership history or match dependencies exist. Public team APIs expose approved fields for active teams in public upcoming, active, or completed tournaments.

Teams, players, and tournament-scoped membership history use the same ignored development JSON store. Team and player images are temporarily stored under `.local-data/team-logos` and `.local-data/player-images` (PNG, JPEG, or WebP, up to 2 MB); configure durable storage such as Cloudinary before production. Player assignment, transfer, release, jersey, availability, and leadership updates share the team-membership repository. Match Management is not implemented, so match history and career statistics show an explicit unavailable state with zero counters; no fake match records are created. See [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) and [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

## Player management

SUPER_ADMIN users can create, edit, activate/deactivate, and delete profiles at `/admin/players`; ADMIN users can view them. Profiles include cricket role, batting/bowling style, multiple skills, biography, optional contact details, and profile images. Email and mobile are returned only by authenticated admin APIs. Public player endpoints expose approved fields and never return contact details.

Each player profile is reusable across seasons. Squad memberships remain separate and carry tournament, team, jersey, role, status, availability, and dates. Transfers release the previous membership and preserve its history; captain/vice-captain assignments on the previous team are cleared safely. Players with membership history cannot be deleted. Match statistics are zero-valued and marked unavailable until match/scoring data exists.

## Testing admin endpoints

After signing in, use `/admin/users` for the CRUD interface. API routes are `GET/POST /api/users`, `GET/PUT/DELETE /api/users/:userId`, `PATCH /api/users/:userId/status`, and `POST /api/users/:userId/reset-password`. All require an active SUPER_ADMIN session. `GET /api/auth/session` returns the current session user; `POST /api/auth/logout` revokes the current session.

To test connectivity, start the application with `npm run dev` and open `http://localhost:3000/api/health/database`. A reachable Atlas cluster returns a successful JSON response after a real MongoDB ping. If configuration or connectivity is unavailable, the endpoint returns HTTP 503 without exposing connection details. The connection helper is server-side only; never import it into client components or expose the URI through a `NEXT_PUBLIC_` variable.

## Commands

```bash
npm run dev       # Start the development server
npm run build     # Create a production build
npm start         # Serve the production build
npm run lint      # Run ESLint
npm run typecheck # Run TypeScript validation
npm test          # Run Vitest
```

User-management and tournament API/repository tests use temporary files in the system temp directory; they do not require Atlas credentials.

## Project structure

Routes live in `src/app`. Reusable layouts and interface components belong in `src/components`; development-only sample data and match/team presentation components live in their feature folders. Database and server responsibilities are separated under `src/database` and `src/server`. See [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) for a folder guide and [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) for visual and component conventions.
