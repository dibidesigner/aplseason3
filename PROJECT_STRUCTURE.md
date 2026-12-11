# Project Structure

The application uses feature-based UI and domain code with shared server services, repositories, and RTK Query infrastructure.

```text
src/
  app/
    (public)/               Public pages, including public tournament list/details
    admin/
      (auth)/                Admin login
      (dashboard)/           Authenticated admin workspace
        tournaments/         Tournament list, create, detail, and edit pages
        teams/                Team list, create, detail, squad and edit pages
        players/              Player list, create, profile, membership and edit pages
        users/                SUPER_ADMIN user management pages
    api/
      auth/                   Admin login, logout, and session endpoints
      health/database/        MongoDB ping health endpoint
      public/tournaments/      Published public tournament reads
      public/teams/            Approved active team reads
      public/players/          Approved active player profiles
      teams/                   Protected team CRUD, squad, logo, status and leadership endpoints
      players/                 Protected player CRUD, images, memberships and statistics endpoints
      tournaments/             Protected tournament CRUD and lifecycle routes
      users/                   SUPER_ADMIN user CRUD routes
  components/
    common/                   Shared headings and development data notices
    layout/                   Public/admin headers, navigation, breadcrumbs, page shells
    ui/                       Shared controls, cards, tables, and toast provider
  features/
    tournament-management/
      components/             Admin/public tournament cards, lists, forms, details, filters
      services/                RTK Query endpoints and API error formatting
      types/                   Tournament, filter, statistics, and activity types
      validations/             Zod create/update/list validation
      data/                    Existing presentation-only match/team fixtures
    user-management/          Admin user UI, API client, types, and validation
    match-management/          Match presentation components only
    team-management/           Admin team list, card, form, details and squad UI; RTK API, types and schemas
    player-management/         Player list, forms, profiles, image upload, memberships, stats, API, types and schemas
  database/connection/        Cached server-only Mongoose connection to MongoDB Atlas
  server/
    auth/                      Session authentication and role authorization
    errors/                    Typed API/domain errors
    http/                      Shared sanitized response handling
    repositories/              Shared development store plus user/tournament/team/player and membership repositories
    services/                  User, tournament, team/player rules and shared temporary image storage
    validators/                Server-side request validation
  store/
    api/baseApi.ts             Shared RTK Query API configuration
    StoreProvider.tsx           Single application Redux provider
    store.ts                    Redux Toolkit store
    hooks.ts                    Typed Redux hooks
  styles/                      Design tokens and global styling source
  types/                       Existing tournament presentation types
```

Team and player APIs live under `src/app/api/teams` and `src/app/api/players`; approved public reads live under `src/app/api/public`. Player profiles and team memberships share the version 1 development JSON store, with empty defaults for existing files. `teamMembershipRepository.ts` is the single source of truth for membership transfers and history; `playerDirectoryRepository.ts` reads active player records. Match dependency/statistic adapters remain unavailable until Match Management exists. The single `src/store/api/baseApi.ts` provides tournament, team, and player RTK Query endpoints.

## Tournament responsibilities

`src/app` composes routes; `src/features/tournament-management` owns feature UI, types, schemas, and RTK Query calls. Server request handlers authorize, validate, call `src/server/services/tournamentService.ts`, and return the shared API envelope. The service applies lifecycle rules. `src/server/repositories/tournamentRepository.ts` provides the data boundary and writes to the same serialized local store used by admin users, so browser and API state are not separate.

The local JSON adapter is development-only and fails closed in production. Tournament, team, membership, player and activity arrays default empty so existing version 1 user-store files remain readable. A future Mongoose adapter can replace these repositories without changing UI/API contracts. Tournament deletion counts stored teams; match counts remain zero until Match Management exists. Player deletion checks membership history and the match dependency seam.

`src/store/api/baseApi.ts` defines the single RTK Query API and tournament/team cache tags. The root `StoreProvider` installs it once. Mutations invalidate list, detail, squad, and public-list tags as appropriate.

The MongoDB connection helper remains separate from this temporary tournament persistence. Step 06 does not connect to Atlas and does not create database models. See [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md), [API_DOCUMENTATION.md](./API_DOCUMENTATION.md), and [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) for implementation conventions.

