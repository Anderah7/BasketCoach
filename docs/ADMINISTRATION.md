# Administration, competitions and fixture ownership

## Setup: no automatic production migration

Two revisions were generated after `d4b29c7e8301`:

- `e1a46b8c9023_admin_role.py`: adds the PostgreSQL `user_role` label `ADMIN`. SQLAlchemy persists enum member names (`COACH`, `PLAYER`, `FAN`, `ADMIN`); the API continues returning lowercase values.
- `f2b57c9d0134_match_type_and_creator.py`: adds the `match_type` enum/column, nullable `created_by` foreign key, and an official-season check constraint. Existing matches with a season become `OFFICIAL`; those without become `FRIENDLY`. Existing dates, scores, states, seasons and related records are retained. Historical creators remain NULL; the migration never guesses ownership from the current coach.

Neither migration has been executed against the real PostgreSQL database. Stop sportsService and apply them explicitly when ready:

```powershell
cd sportsService
python -m alembic upgrade head
```

No new configuration variables or dependencies are required. Upgrade before starting the changed backend, otherwise queries reference columns/enum labels that are not yet installed. The migrations intentionally refuse downgrade: silently stripping administrator roles or match ownership would need an explicit data preservation plan.

Existing official fixtures with incomplete enrollment or invalid season dates are preserved for review. They remain readable; an administrator must correct season/enrollment data before rescheduling or recording their results. Cancellation remains available for scheduled legacy fixtures. Already finished historical fixtures stay unchanged.

## First administrator

Register an ordinary account through the existing registration form/API and note its returned numeric user ID. Public registration exposes only `coach`, `player`, `fan`; submitting `admin` or `ADMIN` is rejected with 422 before insertion. There is no public role-changing endpoint.

After migration, run this administrative CLI explicitly from `sportsService`:

```powershell
python promote_admin.py --user-id 1
```

Replace 1 with the correct existing account ID. The script rejects absent/inactive users, locks the selected user, changes only the role in a transaction and is idempotent. It does not delete coaching teams, player profiles or any other history. ADMIN does not inherit COACH/PLAYER access, so promoting a coach does not let the resulting administrator continue managing that team's training/roster. Use a dedicated administrative account if those duties should remain separate.

Log in again or refresh the existing session so `/users/me` supplies `admin`. The JWT stays unchanged in design: it identifies the user, and permissions come from their current database role. The frontend redirects to `/admin/dashboard`. It also supports `/admin/account`, `/competitions` and `/matches`. Role guards keep ADMIN out of coach/player-only pages.

## Permission policy

| Action | ADMIN | COACH | PLAYER / FAN |
| --- | --- | --- | --- |
| Read competitions, seasons, enrollments and matches | Yes | Yes | Yes |
| Manage competitions, season dates and enrollments | Yes | No | No |
| Create official fixtures | Yes, between existing enrolled teams | No | No |
| Create friendlies | Any existing different teams | A participating team must be theirs | No |
| Manage a scheduled fixture | Any type/creator | Only own-created friendlies while still coaching one participating team | No |
| Manage a legacy match with NULL creator | Yes | No | No |
| Access coach-only training/player operations | No | Existing rules | Existing rules |

Creator, match type and both teams are immutable through PATCH. New creators always come from JWT authentication, never the body. Official fixtures require a season, enrollment of both teams and a match UTC date within its dates. Friendlies have no season and never affect standings. Official standings now update automatically; see [MATCHES.md](MATCHES.md#automatic-standings). Scores must be nonnegative, unequal 32-bit integers. Metadata edits remain limited to SCHEDULED fixtures, but authorized managers can correct a FINISHED result or cancel it. CANCELLED is terminal (409). Cancellation retains scores as history; no result revision audit or undo cancellation is implemented.

Opponent approval for a coach-created friendly is a possible later improvement. The current implementation does not request that approval or notify users about new fixtures.

## Endpoints

All routes require an active authenticated user. Write routes below require ADMIN, except match writes which follow the permission matrix. They are available through `/api/sports` without changes to the gateway.

| Method | Path | Purpose |
| --- | --- | --- |
| GET / POST | `/competitions` | List / create competitions. |
| GET / PATCH / DELETE | `/competitions/{id}` | Detail / edit / delete an empty competition. |
| GET / POST | `/seasons` | List / create seasons. GET accepts `competition_id`. |
| GET / PATCH | `/seasons/{id}` | Detail including enrolled teams / edit name and dates. |
| POST | `/seasons/{id}/teams` | Atomically enroll a list of existing teams. |
| DELETE | `/seasons/{id}/teams/{team_id}` | Remove an unused enrollment; never deletes the team. |
| POST / GET | `/matches` | Create / filter fixtures. |
| GET / PATCH | `/matches/{id}` | Detail / edit allowed scheduled fields. |
| PATCH | `/matches/{id}/result` | Record result and finish. |
| PATCH | `/matches/{id}/cancel` | Cancel a scheduled or finished fixture, no body. |
| GET | `/seasons/{id}/standings` | Read standings (all authenticated roles). |
| POST | `/seasons/{id}/standings/recalculate` | Rebuild standings (ADMIN only, no body). |
| GET | `/matches/options` | Safe team and season selector metadata. |

Match filters include `team_id`, `season_id`, `status`, `match_type`, date boundaries and pagination, as described in [MATCHES.md](MATCHES.md).

Competitions with any seasons cannot be deleted (409). Seasons cannot move between competitions, and there is intentionally no season deletion endpoint. Updating season dates cannot exclude existing matches, including historical ones. Enrollments used by any match (including cancelled fixtures) or nonzero standing/ranking history cannot be removed (409). A zero derived Standing cache row can be removed together with an otherwise unused enrollment; remaining positions are recalculated. Duplicate enrollment and partial invalid batches are rejected atomically; existing unique constraints also protect concurrent duplicates. Competition/season names are not globally unique in the existing models; IDs identify them.

Competition and season row locks coordinate deletion, enrollment and match creation/date validation. Match mutations retain row locks plus conditional state updates. Ordered team `NO KEY UPDATE` locks avoid conflicting with the FK key-share locks acquired during enrollment. Scheduled overlapping edits serialize with later values taking precedence; optimistic versions/audit history are not part of this prototype.

## Swagger examples

Open `http://localhost:8001/docs`, log in and authorize with the returned JWT. IDs are examples; replace them with real existing IDs.

POST `/competitions` as ADMIN:

```json
{"name": "BasketCoach League", "category": "Senior", "description": "Local competition"}
```

POST `/seasons` as ADMIN:

```json
{"competition_id": 1, "name": "2026/27", "start_date": "2026-09-01", "end_date": "2027-06-30"}
```

POST `/seasons/1/teams` as ADMIN:

```json
{"team_ids": [1, 2]}
```

POST `/matches` as ADMIN, after enrolling both teams:

```json
{
  "home_team_id": 1,
  "away_team_id": 2,
  "match_date": "2026-12-05T18:30:00+01:00",
  "location": "Main court",
  "season_id": 1,
  "match_type": "OFFICIAL"
}
```

POST `/matches` as a COACH of team 1 (or ADMIN):

```json
{
  "home_team_id": 1,
  "away_team_id": 2,
  "match_date": "2026-12-12T18:30:00+01:00",
  "location": "Practice court",
  "season_id": null,
  "match_type": "FRIENDLY"
}
```

PATCH `/matches/{id}/result` with `{"home_score": 82, "away_score": 76}`. For cancellation, use a separate scheduled fixture and PATCH `/matches/{id}/cancel` without a body. Confirm coach restrictions by using the opposing coach's account and trying the same write; it must return 403.

## Files

Backend: `models.py`, `schemas.py`, `security.py`, `main.py`, `routers/users.py`, `routers/matches.py`, new `routers/competitions.py`, new `promote_admin.py`, the two Alembic revisions, `tests/test_matches.py`, new `tests/test_administration.py`.

Frontend: `src/types/auth.ts`, `src/types/matches.ts`, new `src/types/competitions.ts`, `src/services/matches.ts`, `src/services/api.ts`, `src/services/social.ts`, `src/services/notifications.ts`, `src/pages/RegisterPage.tsx`, `src/pages/MatchesPage.tsx`, `src/pages/matches.css`, new `src/pages/AdminDashboard.tsx`, new `src/pages/CompetitionsPage.tsx`, new `src/pages/competitions.css`, `src/components/DashboardLayout.tsx`, `src/App.tsx`, `tests/chat.test.mjs`, `tests/matches.test.mjs`.

Compatibility only in communicationService: `lib/sports-client.js`, `routes/account.js`, `tests/authentication.test.js`. These now accept the trusted `admin` role returned by sportsService; no chat/friendship/notification behavior changes. `docs/MATCHES.md` and this guide document the final policy.

## Isolated checks

```powershell
cd sportsService
python -m unittest tests.test_matches tests.test_administration tests.test_ai_accept tests.test_team_profiles_and_exercise_visibility tests.test_social -q
```

The API tests use unique disposable SQLite files, override `get_db` and do not run the notification worker or connect to the configured PostgreSQL database. Concurrent enrollment/result/cancellation tests exercise atomic conflicts. Migration SQL is rendered for PostgreSQL; the migration's actual backfill expression is also executed against disposable legacy SQLite records to verify classification and preservation. PostgreSQL DDL/row locking has not been executed against a real server during these tests.

```powershell
cd frontend
npm.cmd run build
npm.cmd test
```

```powershell
cd communicationService
node --test --test-isolation=none tests/authentication.test.js tests/tickets.test.js
```

Functional acceptance remains manual. No production data was inserted, deleted or migrated by these checks.
