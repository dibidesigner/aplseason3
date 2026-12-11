# APL Season 3 Design System

The public cricket experience and admin management interface share one visual system. Public pages are read-only; the admin shell is a presentation foundation and does not enforce authentication or permissions.

## Brand palette

The three primary brand colors are defined in `src/styles/design-tokens.css`:

| Token | Color | Use |
| --- | --- | --- |
| `--brand-navy` | `#10243A` | Primary headings, navigation, and dark surfaces |
| `--brand-blue` | `#1976D2` | Primary actions, links, and selected states |
| `--brand-white` | `#FFFFFF` | Text on navy/blue and primary card surfaces |

Neutral shades and lighter tints from the same palette provide page backgrounds, borders, muted text, disabled controls, and status surfaces. Components should use semantic tokens (`--color-background`, `--color-text`, `--color-border`, `--color-surface`) instead of introducing local color values.

## Typography and spacing

- Font stack: `--font-family-sans` (Arial/Helvetica system fonts).
- Type scale: `--font-size-xs` through `--font-size-2xl`, with `--font-size-display` for the public hero.
- Weights: regular, medium, semibold, bold, and extra bold tokens.
- Spacing: the `--space-1` through `--space-12` scale, plus responsive `--space-page`.
- Content width: `--content-width` keeps desktop content readable while allowing fluid mobile gutters.
- Radius and elevation: `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-pill`, `--shadow-card`, and `--shadow-popover`.

## Shared components

Components are in `src/components/ui` and are styled with shared classes in `src/app/globals.css`.

- `Button`, `IconButton`, and `ActionButton` use primary, secondary, outline, ghost, or danger variants and small, medium, or large sizing.
- `Input`, `Textarea`, `Select`, `Checkbox`, and `FormLabel` provide consistent control dimensions, labels, focus rings, hints, and errors.
- `Card`, `StatusBadge`, `PageHeader`, `DataTable`, `EmptyState`, `LoadingSkeleton`, and `LoadingSpinner` standardize content display.
- `ConfirmDialog`, `AlertDialog`, `ErrorMessage`, and the root `ToastProvider` cover feedback states.
- `SectionHeading` and `SampleDataNotice` live in `src/components/common`.

Use PascalCase for component files/exports, camelCase for functions and values, and descriptive prop names. Prefer composing shared primitives over duplicating styles. Keep data access and business rules outside UI components.

## Layout architecture

- Public routes use `src/app/(public)` with `PublicHeader`, `PublicNavigation`, `MobileNavigation`, `PublicFooter`, and `PublicPageContainer`.
- Admin sign-in uses the `(auth)` route group, separate from dashboard chrome.
- Admin pages use the `(dashboard)` route group and the `AdminDashboardShell`, `AdminSidebar`, `AdminHeader`, `AdminBreadcrumb`, `AdminNavigation`, `AdminMobileNavigation`, and `AdminPageContainer` components. The sidebar collapses on desktop and becomes a drawer on mobile.
- `src/features/tournament-management/data/developmentTournamentData.ts` contains explicitly labeled display-only sample values. Do not treat those values as production or database data.

## Responsive rules

| Viewport | Behavior |
| --- | --- |
| 360–480 px | Single-column match/team cards, compact dashboard metrics, sticky bottom public navigation |
| 481–720 px | Two-column match/team cards; dashboard panels stack |
| 721–900 px | Public cards remain fluid; admin sidebar is a mobile/tablet drawer |
| 901–1023 px | Persistent collapsible admin sidebar and desktop public navigation |
| 1024–1440 px | Centered content with capped width and multi-column cards |

At narrow widths, tables scroll inside their own container and should not widen the page. Check common widths at 360, 390, 430, 768, 1024, and 1440 pixels when reviewing layout changes.
