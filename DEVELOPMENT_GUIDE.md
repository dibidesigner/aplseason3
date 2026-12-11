# Development guide

## Local setup

Use Node.js 20.9 or newer. Copy `.env.example` to `.env.local`, configure `JWT_SECRET` and the `INITIAL_SUPER_ADMIN_*` values, then run:

```bash
npm install
npm run dev
```

The ignored `.local-data/development-user-store.json` is the shared, persistent development repository for admin accounts, sessions, audit records, and tournaments. It initializes the first SUPER_ADMIN from the environment and does not add sample accounts or tournaments. The tournament form is prefilled with APL Season 3, season 3, and code `APL-S3` for convenience.

## Tournament module architecture

- `src/app/admin/(dashboard)/tournaments` composes admin pages.
- `src/app/(public)/tournaments` displays only published public tournaments.
- `src/app/api/tournaments` exposes authenticated tournament management routes.
- `src/app/api/public/tournaments` exposes published, public tournament reads.
- `src/features/tournament-management` contains types, Zod validation, React Hook Form screens, and RTK Query endpoints.
- `src/store/api/baseApi.ts` defines the single RTK Query API; `src/store/store.ts` and `StoreProvider.tsx` register it once for the app.
- `src/server/services/tournamentService.ts` applies lifecycle rules; `src/server/repositories/tournamentRepository.ts` is the storage boundary.
- Tournament writes append entries through `src/server/repositories/activityLogRepository.ts` in the same serialized store update.

The repository is local development storage only and refuses to run in production. Do not deploy it or run multiple server instances against the JSON file. Add a MongoDB repository behind the service/repository boundary before production use.

## Permissions

Both ADMIN and SUPER_ADMIN can read the admin tournament list and details. This codebase has no granular permission grants, so tournament creation, editing, deletion, publication, archival, and status changes are SUPER_ADMIN-only. Public routes expose only PUBLIC tournaments in UPCOMING, ACTIVE, or COMPLETED status. A private tournament is returned as not found through public detail routes.

## Status rules

- New records must begin as DRAFT and PRIVATE.
- Publish is allowed only for a DRAFT with a start date today or later. Publishing sets UPCOMING and PUBLIC.
- An upcoming tournament can become ACTIVE on or after its start date, or be cancelled. An eligible upcoming public tournament may be unpublished before its start date; that returns it to a private DRAFT.
- An active tournament can become COMPLETED when no unfinished matches are reported, or be cancelled.
- COMPLETED and CANCELLED are terminal in this phase. Completed records can be archived; archived history remains readable.
- Active and completed tournaments cannot be deleted. Other deletion is soft deletion and is rejected when related teams or matches exist.

Team records now exist in the development repository and tournament deletion checks them. Match dependency counts remain zero until Match Management is implemented. Team deletion checks membership history and the match dependency seam. There is no tournament reopen operation yet.

## Logos

Tournament logos currently accept a public image URL or a local public asset path. The form previews that image. Binary uploads and signed Cloudinary upload integration are not enabled because the project has no upload preset or server credentials configured.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Repository and API tests use isolated temporary stores and do not require MongoDB Atlas.

## Step 07: team management

Team records are scoped to tournaments and persisted in the shared development store. ADMIN can read; SUPER_ADMIN can write. New teams may only target DRAFT, UPCOMING, or ACTIVE tournaments. Duplicate names and codes are rejected per tournament. Team deletion is soft and preserves its audit event; it is blocked when any membership record or match exists.

Player profiles are global records; tournament registrations are managed only through `teamMembershipRepository.ts`. Assignments require an active player, active team, and eligible tournament. A player can have only one active team per tournament; a confirmed SUPER_ADMIN transfer releases the source membership and preserves its history. Jersey numbers are unique within a team. Releasing/transferring a captain or vice-captain clears that leadership assignment. Availability (AVAILABLE, UNAVAILABLE, INJURED, RETIRED) is stored on the membership, not the global profile. Player records with membership history cannot be deleted.

Match Management is not implemented, so player match-history/statistics endpoints explicitly report unavailable and career counters remain zero. The player dependency adapter returns zero until match records exist and must be connected before Match Management stores them.

Team and player images use the shared `imageStorage.ts` development adapter in ignored `.local-data/team-logos` and `.local-data/player-images`, validated PNG/JPEG/WebP bytes (2 MB maximum), and UUID filenames. It is not durable production storage. Configure a Cloudinary/object-storage implementation and cleanup of replaced images before deployment.

## Player data and privacy

Player code is unique case-insensitively. Authenticated admin APIs return optional mobile and email fields; public player serializers omit mobile, email, and date of birth and only return ACTIVE profiles. Player activity events contain no contact details.

