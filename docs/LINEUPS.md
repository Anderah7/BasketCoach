# Lineups and match availability

Reusable team lineups, independent match starters and private player attendance are implemented in sportsService and React. All HTTP requests use the existing JWT; React calls `/api/sports` through the Gateway. No other microservice, PostgreSQL user data, chat or notification logic is changed.

## Storage and migration

Existing `Lineup` / `LineupPlayer`, `PlayerProfile`, `Match`, `Team` and `MatchAvailability` are reused. `Lineup` has no creation timestamp, so the API does not invent one.

`MatchLineup` and `MatchLineupPlayer` are necessary independent snapshot tables: unique `(match_id, team_id)`, unique player and court position per selection, fixed PG/SG/SF/PF/C slots. There is deliberately no FK to a reusable lineup. Each entry keeps its selected player's ID, name and natural position. Editing/deleting a reusable lineup or changing a player's name/position does not rewrite saved match selections. Photos use the existing protected current avatar, falling back to initials.

Migration `a3c68d0e1245_lineups_and_availability.py`, after `f2b57c9d0134`:

- Renames the existing PostgreSQL enum label `UNKNOWN` to `PENDING`, preserving rows, and adds `DOUBTFUL`. SQLAlchemy stores enum member names in PostgreSQL.
- Adds nullable private `comment` (1,000 characters) and historical `team_id` to existing availability rows.
- Backfills team affiliation only for scheduled fixtures where the player's current team participates. Old finished/cancelled responses without reliable affiliation retain `team_id = NULL`; their owner still sees them, but their comments are not exposed to a coach through a guessed historical team.
- Creates the two snapshot tables and their constraints. Existing availability uniqueness `(match_id, player_id)` remains intact.
- Refuses a destructive downgrade: a rollback requires an explicit export/data-preservation plan.

**The migration has been generated, not applied to your PostgreSQL.** Apply it yourself before starting the updated service:

```cmd
cd sportsService
python -m alembic upgrade head
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8001
```

No new environment variable or dependency is required.

## Endpoints and access

| Method | Path | Access |
| --- | --- | --- |
| POST / GET | `/teams/{team_id}/lineups` | Team's coach |
| GET / PUT / DELETE | `/teams/{team_id}/lineups/{lineup_id}` | Team's coach |
| GET | `/matches/{match_id}/teams/{team_id}/lineup` | Team's coach or ADMIN |
| PUT / DELETE | `/matches/{match_id}/teams/{team_id}/lineup` | Team's coach; SCHEDULED only |
| GET | `/players/me/matches?limit=100&offset=0` | PLAYER; own upcoming fixtures and previous responses |
| PUT | `/players/me/matches/{match_id}/availability` | PLAYER; own response before scheduled tip-off |
| GET | `/matches/{match_id}/availability` | Coach of a participating team; only that coach's teams |

Official/friendly fixtures share starter and availability rules. Starter authorization depends on coaching the selected participating team, independently of who created/manages the fixture. ADMIN has read-only starter access and no access to private availability. PLAYER and FAN cannot read other teams' private preparation details. Existing public calendar/results access is preserved.

`GET` of an unset match lineup returns an empty selection with `is_complete: false`. Deleting an unset scheduled selection is idempotent (204). Closed selections are read-only. Historical availability summaries use known responders/starters rather than today's potentially changed roster. A coach managing both participating teams receives two separate availability summaries.

## Validation, membership and concurrency

Every saved selection requires exactly five distinct current team players and all five distinct tactical slots. Natural playing positions may repeat. Writes reject unknown fields, foreign saved lineups and foreign players. Loading a saved lineup copies its selection; `players`, when also supplied, is the final edited selection. IDs and current membership are always revalidated server-side.

Availability defaults to implicit `PENDING` without creating a row. Players answer `AVAILABLE`, `UNAVAILABLE` or `DOUBTFUL`, optionally replacing/clearing their comment. No user/player ID is accepted in the request. Responses cannot change after tip-off or once FINISHED/CANCELLED. Unavailable/doubtful players remain selectable; availability never rewrites a lineup.

Profile rows lock in ascending player-ID order before match/lineup writes. Match rows coordinate starters/availability with fixture transitions and membership departure. Parent match/lineup locks serialize simultaneous replacements; database unique constraints catch duplicate insert conflicts (409). Every mutation, including association replacement, commits once; failures roll back all partial changes.

The existing shared departure/expulsion transaction also locks scheduled matches by ID before cleaning operative associations. It removes the departing player's slot from reusable lineups and SCHEDULED starter snapshots and removes that player's SCHEDULED availability. Remaining lineups are retained but become incomplete (`is_complete: false`) and need coach review; no replacement player is silently chosen. FINISHED/CANCELLED snapshots and responses survive. Existing training cancellation/history behavior is unchanged.

## Swagger examples

Open `http://localhost:8001/docs`, log in via `/users/login`, then authorize with that user's JWT. Replace example IDs with actual players from `/teams/{team_id}/players`.

Create a reusable lineup with `POST /teams/1/lineups` (same body for PUT):

```json
{
  "name": "Defensive five",
  "players": [
    {"player_id": 11, "court_position": "PG"},
    {"player_id": 12, "court_position": "SG"},
    {"player_id": 13, "court_position": "SF"},
    {"player_id": 14, "court_position": "PF"},
    {"player_id": 15, "court_position": "C"}
  ]
}
```

Copy it with `PUT /matches/1/teams/1/lineup`:

```json
{"lineup_id": 1}
```

To customize or choose directly, PUT a `players` array in the same five-slot format (without `name`). You may supply `lineup_id` plus the final `players`; the source must still belong to the authenticated coach's team. The match selection is independent after saving.

With the player's JWT, `PUT /players/me/matches/1/availability`:

```json
{"status": "DOUBTFUL", "comment": "I may arrive late because of an exam."}
```

Change status to AVAILABLE/UNAVAILABLE to update the same row; use `"comment": null` to clear it. The coach can inspect counts, states and private comments through `GET /matches/1/availability`.

## React flow

- **COACH → Team lineups** (`/coach/lineups`): choose a team, create a named lineup, click five court slots, save; click a saved lineup to edit/delete. A team roster dialog also links directly to that team's lineup screen.
- **Matches & calendar → match details → team's Starters & availability** (`/matches/:matchId/teams/:teamId/lineup`): load a saved lineup or choose directly, change/clear individual positions, save or cancel unsaved changes. A sidebar shows attendance counts, roster and comments. Reusable edits do not alter a previously saved match selection.
- **PLAYER → Match availability** (`/player/matches`): upcoming fixtures with a response form and a separate history view. The calendar links here too.
- **ADMIN → match details → View starters**: read-only court for either participating team, with no private comments or mutation controls.
- **FAN**: existing public calendar and results only.

The court is original SVG/CSS with wood flooring, white lines and the basket at the bottom. PG is outside-center, SG outside-right, SF outside-left, PF inside-left and C inside-right near the basket. Relative positioning keeps five compact photo/name/natural-position cards separate on mobile/tablet/desktop. Availability uses green/yellow/red/gray dots plus text labels in the selector and sidebar. Unavailable players trigger a warning; doubtful ones a softer notice. Duplicate selections are disabled. Save requires five players; dirty state and cancel/reset are explicit. Reloading with unsaved changes triggers the browser confirmation.

New interface labels and notices are available in English, Spanish and Basque. User names/comments/lineup names are never translated.

## Files

- Backend: `sportsService/models.py`, `schemas.py`, `main.py`, `team_membership.py`, `routers/lineups.py`, and the migration above.
- Backend tests: `tests/test_lineups.py`, `tests/test_lineups_postgresql.py`; `tests/test_matches.py` exposes its isolated engine factory for reuse.
- Frontend: `types/lineups.ts`, `services/lineups.ts`, `components/LineupCourt.tsx`, `components/lineups.css`, `components/useUnsavedChanges.ts`, `pages/CoachLineupsPage.tsx`, `pages/MatchLineupPage.tsx`, `pages/PlayerMatchesPage.tsx`.
- Integration: `App.tsx`, `components/DashboardLayout.tsx`, `pages/CoachTeamsPage.tsx`, `pages/MatchesPage.tsx`, `services/api.ts`, `i18n/messages.ts`, `package.json`.
- Frontend tests: `tests/lineups.test.mjs`, `tests/lineups-browser.test.mjs`; documentation: this file and `frontend/README.md`.

## Isolated checks and limitations

```cmd
cd sportsService
python -m unittest tests.test_lineups tests.test_matches tests.test_standings tests.test_administration
```

These tests use temporary SQLite files with foreign keys enabled, cover rollback, permissions, snapshot independence/history, membership cleanup, duplicate concurrent requests and compile PostgreSQL locking/migration SQL offline. They never use your configured PostgreSQL database.

Actual PostgreSQL row-lock races (availability/starter edits versus departure/expulsion) are additionally provided in `tests.test_lineups_postgresql`. They are skipped unless `BASKETCOACH_TEST_DATABASE_URL` explicitly names a **separate local `basketcoach_*_test` database**, different from the application's `.env` database. That test database is recreated/cleared; never point this variable at application data. No such database was created or used automatically.

```cmd
cd frontend
npm.cmd test
npm.cmd run build
```

Optional browser check uses a temporary Chrome profile and mocked HTTP exclusively, checks replacement/duplicate protection/save/admin privacy and non-overlapping cards at 390/768/1440px:

```powershell
$env:BASKETCOACH_BROWSER_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm.cmd run test:lineups:browser
```

Legacy closed availability rows with unknown historical affiliation remain owner-readable but cannot safely be attributed to a coach. Reusable lineups made incomplete by departure require repair before copying. The closed roster summary includes known responses/starters, not an invented historical bench roster. Photos remain current rather than copied media files. Public visibility of finished starting fives remains restricted until an explicit policy is defined.
