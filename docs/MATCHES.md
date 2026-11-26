# Matches and calendar

The existing `Match`, `Team`, `Season` and `SeasonTeam` models are reused. Match type and creator metadata require the migrations described in [ADMINISTRATION.md](ADMINISTRATION.md). No new dependency or environment variable is required. Existing match-related records are never deleted.

## Files added or modified

- `sportsService/routers/matches.py`: routes, authorization, season checks and atomic state transitions.
- `sportsService/schemas.py`: match request/response schemas and safe selector options.
- `sportsService/main.py`: router registration.
- `sportsService/tests/test_matches.py`: isolated API, rollback, preservation and concurrency tests.
- `frontend/src/pages/MatchesPage.tsx`: shared calendar, agenda, filters and coach action dialogs.
- `frontend/src/pages/matches.css`: responsive styles matching the existing theme.
- `frontend/src/types/matches.ts`: typed API requests and responses.
- `frontend/src/services/matches.ts`: month boundaries, day grids, labels and query construction.
- `frontend/src/App.tsx`: authenticated `/matches` route.
- `frontend/src/components/DashboardLayout.tsx`: navigation for all four roles.
- `frontend/src/pages/FanDashboard.tsx`: calendar entry point and updated welcome text.
- `frontend/src/services/api.ts`: readable match API errors.
- `frontend/tests/matches.test.mjs`: isolated calendar/query tests.
- `frontend/package.json`: include calendar tests in the existing test command.
- `docs/MATCHES.md`: implementation, limitations and manual examples.

## Authorization and state policy

All routes require the existing JWT and an active account. All authenticated roles may read fixtures and scores. The frontend scopes coaches to a selected team they coach, players to their current team, and fans to any team or all teams. Calendar read access itself is shared by all authenticated roles, rather than being a privacy boundary between teams.

`Match.created_by` records the authenticated creator for every new match. ADMIN manages official matches and friendlies. COACH may create only friendlies with one of their teams, and manage them only if they are the creator and still coach a participating team. Legacy matches with unknown creators can only be managed by ADMIN. The opposing coach does not approve the fixture in this version. Public responses expose `can_manage`, `match_type`, `created_by` and basic team information, never invitation codes, emails or player evaluations.

Only `SCHEDULED` matches permit metadata edits. Recording nonnegative, unequal integer scores sets `FINISHED`. Authorized managers may correct a finished result through the same result endpoint, or cancel a scheduled/finished fixture. Cancellation keeps any recorded scores but excludes the match from standings. `CANCELLED` is terminal (409 on subsequent writes). Equal scores are rejected with 422 for both official matches and friendlies. There is no result revision audit, undo cancellation or opponent approval workflow.

Home/away teams, creator and type are fixed after creation. PATCH permits only `match_date`, `location` and `season_id`. OFFICIAL requires a season; FRIENDLY must have no season and does not affect standings. Location is optional, up to 150 characters. Datetimes must include an offset and are stored in UTC; the calendar displays browser-local time. Both teams must be enrolled for official fixtures, and their UTC date must fall within the inclusive season dates. These rules also apply before recording an official result, so inconsistent old scheduled matches must be reviewed by an administrator. Cancellation can still preserve an inconsistent historical fixture without deleting it. See the administration guide for season/enrollment endpoints.

## Endpoints

The gateway forwards these under `/api/sports`, with no gateway changes:

| Method | Path | Behavior |
| --- | --- | --- |
| POST | `/matches` | Create a scheduled match (201). |
| GET | `/matches` | Filtered page of fixtures: `items`, `total`, `limit`, `offset`. |
| GET | `/matches/options` | Basic teams and existing seasons with participating team IDs for selectors. |
| GET | `/matches/{match_id}` | Full fixture, teams, optional season, scores, status and permission. |
| PATCH | `/matches/{match_id}` | Reschedule/change venue or optional season. |
| PATCH | `/matches/{match_id}/result` | Save scores and finish. |
| PATCH | `/matches/{match_id}/cancel` | Cancel; no request body required. |

List filters: optional `team_id`, `season_id`, `status` (`SCHEDULED`, `FINISHED`, `CANCELLED`), `match_type` (`OFFICIAL`, `FRIENDLY`), aware `date_from` (inclusive), aware `date_to` (exclusive). Sort: date, then ID. Default limit 100, maximum 200, offset 0. Missing explicit teams/seasons return 404; malformed filters 422. The frontend loads all pages for its selected month so days do not silently omit fixtures beyond the first page.

Unauthenticated: 401. Unauthorized writes: 403. Missing resources: 404. Terminal states/write conflicts: 409. Invalid fields, teams playing themselves or season enrollment/date mismatch: 422.

## Transactions and concurrency

Each write uses the request's SQLAlchemy transaction. Mutations obtain `SELECT ... FOR UPDATE OF matches`, validate authorization/current state, and condition the UPDATE on the observed state. Official changes lock affected seasons in ID order, update the match, rebuild their standings and commit once. Other season writers serialize on those locks. Aggregation reads other matches without locking them to avoid a match/season lock cycle. Concurrent edits serialize on PostgreSQL; later permitted edits take precedence. A result followed by an authorized cancellation may both succeed serially, leaving CANCELLED and excluding that result. A stale state or attempts to change a cancelled fixture return 409. No optimistic client version/ETag is available.

Creation locks both teams in ID order using PostgreSQL `FOR NO KEY UPDATE`; this permits the FK `KEY SHARE` locks acquired by season enrollment while protecting team data. Season validation locks the season and relevant enrollment rows. Enrollment writes and season-date edits use that same season lock. Exceptions before commit roll back on session close; integrity errors roll back explicitly. Neither statistics, availabilities, lineups, friendships, messages nor notifications are changed.

## Frontend

Open **Matches & calendar** in any role's sidebar, route `/matches`. Administrators see all teams and may create either type; official fixtures require a competition and enrolled season in the form. Coaches choose their teams and may create/manage their own friendlies. Players without a team receive a link to join one. Fans choose any team or all teams. All roles have month navigation, Today, Refresh, team/season/status/type filters, a calendar and agenda, type badges and centered detail/action dialogs. The fan dashboard also links to the calendar.

The page uses `AuthContext.request`, which supplies the JWT and routes HTTP through `/api/sports`. There are no direct backend URLs or credentials in this feature.

## Swagger examples

Open `http://localhost:8001/docs`, log in through `/users/login` and use **Authorize** with the returned token. Replace IDs below with real teams and, if needed, a real season. A coach must own at least one of the two teams.

POST `/matches` (friendly):

```json
{
  "home_team_id": 1,
  "away_team_id": 2,
  "match_date": "2026-12-05T18:30:00+01:00",
  "location": "Deusto Sports Hall",
  "match_type": "FRIENDLY",
  "season_id": null
}
```

PATCH `/matches/{match_id}`:

```json
{
  "match_date": "2026-12-06T12:00:00+01:00",
  "location": "Court 2"
}
```

PATCH `/matches/{match_id}/result`:

```json
{
  "home_score": 82,
  "away_score": 76
}
```

GET `/matches?team_id=1&status=SCHEDULED` filters fixtures. PATCH `/matches/{match_id}/cancel` takes no body. It can also cancel an already finished match, retaining its scores and removing its contribution to the standings. Correct a finished result by calling the result endpoint again.

## Automatic standings

No additional model changes, migration, dependency or environment variables are required for standings. `Standing` is the existing per-enrollment persisted cache; results are the source of truth.

- GET `/seasons/{season_id}/standings`: every authenticated role can read the ordered table. It computes from source results under a shared season lock and performs no writes. This also handles historical seasons that never had persisted Standing rows.
- POST `/seasons/{season_id}/standings/recalculate`: ADMIN only. No body. Rebuilds persisted rows and returns the table, in one transaction.

The response contains `season_id`, `season_name`, `competition_id`, `ordering`, `items` and `excluded_matches`. Each item has team information, `season_team_id`, `position`, `played`, `wins`, `losses`, `points_for`, `points_against`, and `point_difference` (derived as PF minus PA, so no extra database column is needed).

Only valid `OFFICIAL` + `FINISHED` results in the selected season count. Every enrolled team appears, including teams with no games. Friendlies, scheduled and cancelled fixtures never contribute. Both home and away teams must be enrolled. New results cannot be tied. Invalid old official finished records (ties, missing/negative scores, identical/unregistered teams) are excluded and explicitly returned with match IDs/reasons; React warns that the table is incomplete. Nothing is silently corrected or deleted. Managers can repair records individually without unrelated invalid old fixtures blocking each correction.

Provisional ordering is **wins descending, point difference descending, points for descending**. Exact ties use team ID ascending for stable sequential positions; this last fallback has no competition-specific sporting meaning. Head-to-head, federation tie-breaks and configurable ranking points are not implemented. Existing `ranking_points` values are preserved and unused; new cache rows initialize them to zero.

`sportsService/standings.py` provides reusable `recalculate_standings(db, season_id)` without committing. It replaces totals from all eligible results, updating existing rows in place and preserving their IDs/uniqueness. Match result recording/correction, cancellation, allowed official season moves, and enrollment changes reuse it. Standings and the triggering change commit/roll back together. Enrollment removal may delete a purely zero derived cache row when there are no matches or ranking history; teams, results and nonzero history are preserved. Season row locks coordinate manual rebuilds, result writes and enrollment changes; public GET takes a shared lock for a consistent read.

React route `/standings` is available to all roles through the sidebar and season/match links. Choose a competition and season, read GP/W/L/PF/PA/+/- and select a team to open its official fixtures for the **entire** season (with pagination, not just the current month). ADMIN has a manual recalculate button. Existing match dialogs now expose result correction and cancellation for finished fixtures, preserving the existing owner/role rules. Updates are retrieved on page load or Refresh; no chat/notification/WebSocket behavior was added.

To test in Swagger, authorize as ADMIN, enroll two teams, create an official fixture and record `{"home_score": 82, "away_score": 76}`. GET the season standings: the local team has GP=1, W=1, PF=82, PA=76 and difference +6. Correct the same fixture to `{"home_score": 70, "away_score": 80}`: GP stays 1 and the winner changes. Cancel the finished fixture: both teams return to zero while the match retains its scores. POST the recalculate endpoint repeatedly: totals and row IDs remain stable. A draw returns 422; a COACH/PLAYER/FAN attempting manual recalculation receives 403. Repeat with a friendly to confirm no standings change, and a second season to confirm isolation.

Standings files added: `sportsService/standings.py`, `sportsService/routers/standings.py`, `sportsService/tests/test_standings.py`, `frontend/src/pages/StandingsPage.tsx`, `frontend/src/pages/standings.css`, `frontend/src/types/standings.ts`, `frontend/src/services/standings.ts`. Integration changes: `sportsService/main.py`, `schemas.py`, `routers/matches.py`, `routers/competitions.py`, existing match/administration tests; frontend `App.tsx`, `DashboardLayout.tsx`, match/competition pages, `services/api.ts`, `tests/matches.test.mjs`; this guide, the administration guide and frontend README.

## Isolated automated checks

```powershell
cd sportsService
python -m unittest tests.test_matches -v
```

Uses UUID-named temporary SQLite files in the test directory, foreign keys enabled, and a small FastAPI test app with `get_db` overridden. Does not connect to local PostgreSQL or run the notification worker. Tests cover JWT/role/creator permissions, legacy records, public reads, invalid inputs, season membership/date rules, pagination, terminal states, rollback, router registration and simultaneous result/cancel requests. PostgreSQL lock SQL is checked by compilation; real PostgreSQL locking behavior is not exercised by SQLite. Additional administration/migration tests are described in the administration guide.

```powershell
cd frontend
npm.cmd run build
npm.cmd test
```

Calendar unit tests check Monday-based month grids, leap years, local-time/DST boundaries and filtered API queries. The existing chat unit tests remain included. Functional acceptance can be done manually with a coach, a player and a fan; no real test fixtures are inserted automatically.

For standings and related regressions, run `python -m unittest tests.test_standings tests.test_matches tests.test_administration -v` from sportsService. The isolated tests cover zero rows, eligibility, ordering, ties, idempotent corrections/manual rebuilds, legacy warnings, enrollment, multiple seasons, rollback and simultaneous results/rebuilds. SQLite checks conditional writes and uniqueness; PostgreSQL lock SQL is compiled and inspected, but real PostgreSQL row locking is not exercised by these tests. No production database migration or data modification is performed. Frontend tests also verify signed differences and whole-season fixture queries.
