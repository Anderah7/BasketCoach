# Individual player statistics

Statistics reuse `PlayerStats`, its unique `(match_id, player_id)` constraint and its relationships to `PlayerProfile` and `Match`. No new statistics entity or aggregate cache is introduced. The existing match/season/team relationships drive all filters.

## Model and migration

Migration `b4d79e1f2356_player_stats_affiliation.py` follows the lineup migration `a3c68d0e1245` and adds:

- `PlayerStats.team_id`: historical team FK, indexed, independent of current player membership.
- `PlayerStats.fouls`: personal fouls. Existing shooting/free-throw fields remain intact and are not overwritten by these endpoints.

Both new columns are nullable for legacy data. Existing records are preserved without guessing their old team from current membership or inventing a foul count. New API writes always require a valid participating team and every requested statistic. Legacy rows with unknown affiliation remain readable by their owner and ADMIN; ADMIN's match response lists them separately in `unattributed_players`. Coaches cannot overwrite/reassign them until their historical team has been verified outside this feature. A destructive downgrade is deliberately refused.

**No migration was applied to your real PostgreSQL database.** Apply the generated migrations yourself before restarting the updated service:

```cmd
cd sportsService
python -m alembic upgrade head
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8001
```

`upgrade head` also applies the previous lineup migration if it is still pending. No new environment variable, dependency or Gateway route is needed.

## Endpoints

All routes require the existing JWT and active-account verification.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| PUT | `/matches/{match_id}/players/{player_id}/stats` | Create/correct one player's full statistics; `team_id` in body |
| PUT | `/matches/{match_id}/teams/{team_id}/stats` | Atomic batch upsert of explicitly selected players |
| GET | `/matches/{match_id}/stats` | Authorized roster, starters, existing rows, editing flags and score warnings |
| GET | `/players/me/stats` | PLAYER's own career totals, averages and paginated history |
| GET | `/players/{player_id}/stats` | Authorized player's totals, averages and history |
| GET | `/teams/{team_id}/stats` | Current roster plus former players with matching historical records, for comparison |

Player/team aggregate routes support `season_id`, `competition_id`, `match_type` and `team_id` where applicable (team routes take their team from the path). Player history additionally accepts `limit` (1–100, default 20) and `offset`. Pagination changes history only, never aggregate totals.

## Access policy

- **COACH:** writes only for teams they currently coach, independently of who created/manages the official/friendly fixture. Reads only that team's recorded statistics, including former players' records for that team. A new coach does not automatically gain access to a recruit's statistics from other teams. A player's current coach can see an empty summary before any records exist.
- **PLAYER:** reads their own complete career across teams, including after departure; no writes and no other players' statistics.
- **ADMIN:** reads team, player and match statistics, including legacy records with unknown team; no sports-statistics writes.
- **FAN:** no access to private individual statistics. Existing public calendars, standings and public-profile policy are unchanged.

Coaches can correct a former player's existing record for their historical team. Initial registration requires current membership in the chosen participating team. `team_id` cannot be changed on an existing record, even if a coach manages both teams. No profile/user account is deleted or recreated.

## Validation and transactions

Writes require a FINISHED match, a participating team, a responsible COACH and a valid player. Points, rebounds, assists, steals, blocks, turnovers and fouls are non-negative whole numbers within PostgreSQL integer storage. Minutes reuse the existing integer model and accept 0–120 as a prototype guard, allowing overtime without assuming a 40/48-minute fixture. Fractional minutes and competition-specific duration/foul rules are not implemented.

Every field is required in PUT, so omitted fields cannot silently reset an existing record. Unknown/protected fields are forbidden. Batch writes accept 1–100 distinct player IDs; unchecked/unsubmitted records are kept. A player with explicit zero statistics still has one registered game; merely being a starter or available never creates a row.

Profile rows lock by ascending player ID, followed by the match and existing statistics rows. This follows membership/starter lock order and coordinates initial recording with departure and fixture cancellation. All players validate before any mutation. Upserts commit once and unique conflicts return 409 with rollback. Concurrent accepted corrections are serialized; the last complete accepted write replaces the submitted metrics. Existing shooting fields remain untouched.

Statistics writes never call result or standings code and never update the match score. If at least one record is present and recorded points differ from the team's official score, a non-blocking warning explains that statistics may be incomplete. There is no inferred full roster/participation requirement.

## Totals and history

SQL `COUNT`/`SUM` queries derive totals from `PlayerStats` joined to FINISHED matches. Each metric's average is its sum divided by its number of non-null recorded values, rounded to two decimals. Unknown legacy minutes/fouls are excluded from their denominator; `recorded` exposes per-metric counts. With no games, averages are `null`; the UI displays an explanatory empty state, not fictional performance.

Lifetime queries can include official and friendly fixtures. Season/competition queries include OFFICIAL only; combining either filter with FRIENDLY is rejected (422). Competition filters use `Match.season_id → Season.competition_id`; inconsistent season/competition IDs are rejected. `team_id` uses the recorded historical affiliation, not `PlayerProfile.team_id`.

Correcting a row changes subsequent totals without duplication. Cancelling a match preserves its rows but excludes them from performance totals/history; authorized users can still inspect the saved rows through that match's statistics endpoint and calendar entry. The selected starters are read from `MatchLineupPlayer` as informative labels, never inferred participation. Reusable lineups, the court interface, availability answers and departure cleanup are unchanged.

## Swagger examples

Open `http://localhost:8001/docs`, authenticate through `/users/login`, then authorize with the appropriate user's JWT. Use real team/player IDs and a finished fixture.

As the team's coach, `PUT /matches/1/players/11/stats`:

```json
{
  "team_id": 1,
  "points": 20,
  "rebounds": 8,
  "assists": 4,
  "steals": 2,
  "blocks": 1,
  "turnovers": 3,
  "fouls": 2,
  "minutes": 30
}
```

Repeat with changed values to correct the same record. The response is the authorized match statistics view, including existing rows and any non-blocking score warning.

For a batch, `PUT /matches/1/teams/1/stats`:

```json
{
  "players": [
    {"player_id": 11, "points": 20, "rebounds": 8, "assists": 4, "steals": 2, "blocks": 1, "turnovers": 3, "fouls": 2, "minutes": 30},
    {"player_id": 12, "points": 12, "rebounds": 6, "assists": 2, "steals": 1, "blocks": 0, "turnovers": 1, "fouls": 3, "minutes": 22}
  ]
}
```

If either player is invalid, neither row is created/modified.

Useful reads:

```text
GET /matches/1/stats
GET /players/me/stats
GET /players/me/stats?season_id=1&match_type=OFFICIAL
GET /players/me/stats?match_type=FRIENDLY
GET /players/me/stats?team_id=1&limit=20&offset=0
GET /players/11/stats?competition_id=1
GET /teams/1/stats?season_id=1
```

Use PLAYER's JWT for `/players/me/stats`, coach/ADMIN for match/team consultation. Confirm that PLAYER, ADMIN and FAN cannot PUT; FAN cannot read private statistics; another coach cannot edit or inspect foreign-team records.

## React

- **COACH → Team statistics** (`/statistics`): select a team and season/competition/type; compare current and former players using totals or averages. Open a finished match to enter/correct rows in one batch.
- Match forms identify saved starters and also list other current roster members and historical participants. Check only actual participants; all selected fields are required. Existing unselected records survive. Saving does not change the official result.
- The existing match-detail dialog links directly to its statistics view, including read-only cancelled records. A player's private team profile links to their statistics.
- **PLAYER → Sporting statistics** (`/player/stats`) and the existing private **Player profile** (`/player/profile`): the same reusable panel displays recorded games, averages, totals, paginated match history and an SVG trend chart switching between points, assists and rebounds.
- Click a history date for the full personal box score. Charts use actual records on the current history page in chronological order, without invented missing games.
- **ADMIN → Team statistics:** consultation only; match forms display values without inputs or save buttons.
- No statistics are added to public profiles or FAN navigation. New labels/errors support Spanish, Basque and English; user content remains unchanged.

## Files

- Backend: `sportsService/models.py`, `schemas.py`, `main.py`, new `routers/stats.py`, migration `alembic/versions/b4d79e1f2356_player_stats_affiliation.py`, and `tests/test_stats.py`.
- Frontend components: `PlayerStatsPanel.tsx`, `StatsTrendChart.tsx`, `StatisticsFilters.tsx`, `MatchStatsEditor.tsx`, `statistics.css`.
- Frontend pages: new `StatisticsPage.tsx`, `PlayerStatisticsPage.tsx`; integration in `PlayerProfilePage.tsx`, `CoachTeamsPage.tsx`, `MatchesPage.tsx`.
- Frontend infrastructure: `types/stats.ts`, `services/stats.ts`, `services/api.ts`, `App.tsx`, `components/DashboardLayout.tsx`, `i18n/messages.ts`, `package.json`.
- Tests: `frontend/tests/stats.test.mjs`, `stats-browser.test.mjs`, `helpers/mockBrowser.mjs`. Documentation: this file and `frontend/README.md`.

## Isolated checks

```cmd
cd sportsService
python -m unittest tests.test_stats
```

Temporary SQLite fixtures enable foreign keys; PostgreSQL locking and migration SQL are compiled offline. Tests cover creation/correction, strict values, every role, batch rollback, uniqueness/concurrent upserts, filters/averages, transfers and coach scope, legacy preservation, starters versus participation, preservation of existing shooting fields, unchanged results/standings, and exclusion of cancelled fixtures. They never access the application's PostgreSQL database.

```cmd
cd frontend
npm.cmd test
npm.cmd run build
```

Optional UI check, using only mocked HTTP and a temporary Chrome profile:

```powershell
$env:BASKETCOACH_BROWSER_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm.cmd run test:stats:browser
```

This verifies explicit row selection, batch requests, warnings, profile/history/chart integration, empty official results when only friendly data exists, responsive layout and ADMIN read-only controls. Real PostgreSQL row-lock contention is not exercised by SQLite; functional verification against your own database remains manual after applying migrations.
