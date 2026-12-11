# API documentation

Tournament responses use the shared JSON envelope:

```json
{ "success": true, "data": {} }
```

Errors use `{ "success": false, "error": { "code": "...", "message": "...", "details": {} } }`. Responses do not include internal store errors.

## Admin routes

An active admin session is required for reads. SUPER_ADMIN is required for all writes. ADMIN can view but cannot create or change records because no more granular permissions are configured.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/tournaments` | Paginated admin list with search, status, season, visibility, sorting, and counts |
| GET | `/api/tournaments/:tournamentId` | Read a tournament, including private drafts |
| POST | `/api/tournaments` | Create a private DRAFT |
| PUT | `/api/tournaments/:tournamentId` | Update configuration; lifecycle status and visibility are controlled by dedicated actions |
| DELETE | `/api/tournaments/:tournamentId` | Soft-delete an eligible record with no dependent teams or matches |
| PATCH | `/api/tournaments/:tournamentId/status` | Apply an allowed status transition using `{ "tournamentStatus": "ACTIVE" }` |
| POST | `/api/tournaments/:tournamentId/publish` | Publish an eligible DRAFT as public UPCOMING |
| POST | `/api/tournaments/:tournamentId/unpublish` | Return an eligible UPCOMING tournament to a private DRAFT |
| POST | `/api/tournaments/:tournamentId/archive` | Archive a COMPLETED tournament without deleting history |

List query parameters: `search`, `status`, `season`, `visibility`, `page`, `pageSize`, `sortBy`, and `sortOrder`. Valid status filters are `DRAFT`, `UPCOMING`, `ACTIVE`, `COMPLETED`, `CANCELLED`, and `ALL`; visibility values are `PRIVATE`, `PUBLIC`, and `ALL`.

## Public routes

No session is required. These routes return only PUBLIC tournaments in UPCOMING, ACTIVE, or COMPLETED status; private and draft records are not disclosed.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/public/tournaments` | Paginated published tournament list |
| GET | `/api/public/tournaments/:tournamentId` | Public tournament details; private or unpublished IDs return 404 |

## Team routes

An active ADMIN session can read administrative team data. SUPER_ADMIN is required for team writes, status changes, leadership, squad changes, and logo uploads.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/teams` | Paginated list with search, tournament/status filters, sorting, and statistics |
| POST | `/api/teams` | Create a team in an eligible tournament |
| GET | `/api/teams/:teamId` | Read administrative team details |
| PUT | `/api/teams/:teamId` | Update team information |
| DELETE | `/api/teams/:teamId` | Soft-delete only if no membership history or matches exist |
| PATCH | `/api/teams/:teamId/status` | Activate or deactivate a team |
| GET | `/api/teams/:teamId/squad` | Read persisted membership records and player-directory availability |
| POST | `/api/teams/:teamId/squad` | Assign existing player; may include an explicit transfer source |
| PUT/DELETE | `/api/teams/:teamId/squad/:membershipId` | Update or release membership while preserving history |
| PATCH | `/api/teams/:teamId/leadership` | Set captain and vice-captain from active squad membership |
| GET | `/api/teams/available-players` | Search actual active profiles and show current team in the tournament |
| GET | `/api/teams/:teamId/matches` | Explicitly unavailable until Match Management exists |
| GET | `/api/teams/:teamId/statistics` | Explicitly unavailable until match statistics exist |
| POST | `/api/teams/logo` | SUPER_ADMIN multipart upload (PNG/JPEG/WebP, max 2 MB) |
| GET | `/api/teams/logo/:filename` | Read a UUID-named local logo |
| GET | `/api/public/teams` | Public approved active teams in public tournaments |
| GET | `/api/public/teams/:teamId` | Public approved team detail; hidden teams return 404 |

Team names and codes are unique within a tournament, not across seasons. Memberships carry their tournament ID and preserve history independently. Team and membership data currently use the development JSON store, not MongoDB. Before production, replace the adapter with a Mongoose repository and compound unique indexes. Match dependency counts remain unavailable until Match Management exists.

## Player routes

An active ADMIN session can read player profiles and memberships. SUPER_ADMIN is required for profile writes, images, assignment, transfer, release, jersey, role, and availability changes.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/players` | Paginated list with search, role, status, tournament, team, and sort filters |
| POST | `/api/players` | Create a global player profile |
| GET | `/api/players/:playerId` | Read authenticated admin details, including contact fields |
| PUT | `/api/players/:playerId` | Update player profile details |
| DELETE | `/api/players/:playerId` | Soft-delete only if no memberships or match dependencies exist |
| PATCH | `/api/players/:playerId/status` | Activate or deactivate a profile |
| GET | `/api/players/:playerId/memberships` | Read all tournament/team membership history |
| POST | `/api/players/:playerId/memberships` | Assign a player or transfer with `transferFromTeamId` |
| PUT/DELETE | `/api/players/:playerId/memberships/:membershipId` | Update jersey/role/availability or release and preserve history |
| GET | `/api/players/:playerId/statistics` | Zero-valued metrics marked unavailable until match records exist |
| GET | `/api/players/available` | Search active profiles for a tournament and identify current team |
| POST | `/api/players/images` | SUPER_ADMIN multipart upload (JPEG/PNG/WebP, max 2 MB) |
| GET | `/api/players/images/:filename` | Read a validated UUID-named local profile image |
| GET | `/api/public/players` | List approved fields for active player profiles |
| GET | `/api/public/players/:playerId` | Read approved public profile fields only |

Player codes are unique case-insensitively. Email and mobile are returned only by authenticated admin APIs. The public serializer omits email, mobile number, and date of birth. One active team membership per player and tournament is allowed; a transfer requires the explicit source team and SUPER_ADMIN authorization. Released and transferred membership history is retained.

## Tournament data

Tournament fields include identity (`tournamentName`, unique `tournamentCode`, `seasonNumber`), logo URL/path and description, tournament and registration dates, venue and location, planned team count, match format and overs, XI/substitute limits, lifecycle status, visibility, points configuration, creator, timestamps, and archive timestamp. `pointsConfiguration` contains `winPoints`, `tiePoints`, `noResultPoints`, `lossPoints`, `nrrEnabled`, and `superOverEnabled`.

Supported formats are T10 (10 overs), T20 (20 overs), and CUSTOM (1–50 overs with a matching `customOvers`). Dates use `YYYY-MM-DD`; registration must close on or before the tournament start. See `src/features/tournament-management/validations/tournament.validation.ts` for complete constraints.

## Storage and migration

The current adapter persists tournaments, teams, memberships, and player profiles in the same ignored JSON store used by development user management. Tournament and player codes are unique; team names and codes are unique within a tournament. Deletes are soft; archive preserves completed history. Activity entries contain action, entity IDs/names, actor, and timestamp, without contact details.

MongoDB Atlas integration is not used by these endpoints. Future Mongoose adapters should implement the repository contracts, use normalized unique indexes for tournament/player codes and compound tournament/team indexes, and use transactions for membership transfer plus audit events. No Mongoose tournament, team, or player model was added in this phase.

