"""Isolated season standings and result/standings transaction checks."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from threading import Barrier
from unittest.mock import patch

from sqlalchemy import func, select
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from models import Match, MatchStatus, MatchType, Season, SeasonTeam, Standing, Team
from routers import competitions, matches, standings as standings_router
from standings import read_standings, recalculate_standings
from tests.test_matches import IsolatedMatchCase


class StandingsTests(IsolatedMatchCase):
    def setUp(self):
        super().setUp()
        self.app.include_router(competitions.router)
        self.app.include_router(standings_router.router)

    def official(self, **changes):
        return self.create(as_admin=True, match_type="OFFICIAL", season_id=changes.pop("season_id", self.season), **changes)["id"]

    def finish(self, match_id, home=80, away=70):
        result = self.client.patch(f"/matches/{match_id}/result", json={"home_score": home, "away_score": away}, headers=self.headers(self.admin))
        self.assertEqual(result.status_code, 200, result.text)
        return result.json()

    def table(self, season_id=None, user=None):
        result = self.client.get(f"/seasons/{season_id or self.season}/standings", headers=self.headers(user or self.fan))
        self.assertEqual(result.status_code, 200, result.text)
        return result.json()

    def persisted(self, season_id=None):
        with Session(self.engine) as db:
            return {link.team_id: {"id": row.id, "position": row.position, "played": row.played,
                "wins": row.wins, "losses": row.losses, "points_for": row.points_for,
                "points_against": row.points_against, "ranking_points": row.ranking_points}
                for row, link in db.execute(select(Standing, SeasonTeam).join(SeasonTeam)
                    .where(SeasonTeam.season_id == (season_id or self.season)))}

    def rebuild(self, season_id=None):
        response = self.client.post(f"/seasons/{season_id or self.season}/standings/recalculate", headers=self.headers(self.admin))
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def enroll_third(self):
        response = self.client.post(f"/seasons/{self.season}/teams", json={"team_ids": [self.third]}, headers=self.headers(self.admin))
        self.assertEqual(response.status_code, 201, response.text)

    def test_empty_season_shows_every_enrolled_team_without_get_writes(self):
        result = self.table()
        self.assertEqual(len(result["items"]), 2)
        for row in result["items"]:
            self.assertTrue(all(row[field] == 0 for field in ("played", "wins", "losses", "points_for", "points_against", "point_difference")))
        self.assertEqual(self.persisted(), {})
        self.rebuild()
        self.assertEqual(len(self.persisted()), 2)
        self.assertEqual([row["position"] for row in result["items"]], [1, 2])

    def test_authenticated_reads_admin_only_rebuild_and_missing_season(self):
        url = f"/seasons/{self.season}/standings"
        self.assertEqual(self.client.get(url).status_code, 401)
        self.assertEqual(self.client.post(url + "/recalculate").status_code, 401)
        for user in (self.coach, self.player, self.fan, self.admin):
            self.table(user=user)
        for user in (self.coach, self.player, self.fan):
            self.assertEqual(self.client.post(url + "/recalculate", headers=self.headers(user)).status_code, 403)
        self.assertEqual(self.client.get("/seasons/999/standings", headers=self.headers()).status_code, 404)
        self.assertEqual(self.client.post("/seasons/999/standings/recalculate", headers=self.headers(self.admin)).status_code, 404)
        self.assertEqual(self.client.get("/seasons/0/standings", headers=self.headers()).status_code, 422)

    def test_official_result_persists_complete_statistics_automatically(self):
        self.finish(self.official(), 81, 70)
        rows = {row["team"]["id"]: row for row in self.table()["items"]}
        self.assertEqual((rows[self.home]["played"], rows[self.home]["wins"], rows[self.home]["losses"]), (1, 1, 0))
        self.assertEqual((rows[self.home]["points_for"], rows[self.home]["points_against"], rows[self.home]["point_difference"]), (81, 70, 11))
        self.assertEqual((rows[self.away]["played"], rows[self.away]["wins"], rows[self.away]["losses"]), (1, 0, 1))
        self.assertEqual(rows[self.away]["point_difference"], -11)
        self.assertEqual(self.persisted()[self.home]["points_for"], 81)

    def test_only_finished_official_results_in_this_season_count(self):
        self.finish(self.official())
        before = self.persisted()
        self.official()  # SCHEDULED
        cancelled = self.official()
        self.client.patch(f"/matches/{cancelled}/cancel", headers=self.headers(self.admin))
        friendly = self.create()["id"]
        self.finish(friendly, 200, 100)
        # Also protect the type filter if a legacy friendly has a season link.
        with Session(self.engine) as db:
            db.add(Match(home_team_id=self.home, away_team_id=self.away, season_id=self.season,
                match_type=MatchType.FRIENDLY, status=MatchStatus.FINISHED,
                match_date=datetime(2030, 6, 1, tzinfo=timezone.utc), home_score=500, away_score=100))
            db.commit()
        self.rebuild()
        self.assertEqual(self.persisted(), before)
        self.assertEqual(sum(row["played"] for row in self.table()["items"]), 2)

    def test_correction_replaces_totals_and_rebuild_is_idempotent(self):
        match_id = self.official()
        self.finish(match_id)
        before = self.persisted()
        with Session(self.engine) as db:
            db.get(Standing, before[self.home]["id"]).ranking_points = 123
            db.commit()
        self.finish(match_id, 60, 85)
        corrected = self.persisted()
        self.assertEqual(corrected[self.home]["played"], 1)
        self.assertEqual(corrected[self.home]["wins"], 0)
        self.assertEqual(corrected[self.home]["points_for"], 60)
        self.assertEqual(corrected[self.away]["wins"], 1)
        self.assertEqual(corrected[self.home]["id"], before[self.home]["id"])
        self.assertEqual(corrected[self.home]["ranking_points"], 123)
        self.finish(match_id, 60, 85)
        self.rebuild(); self.rebuild()
        self.assertEqual(self.persisted(), corrected)

    def test_cancelling_counted_match_excludes_it_but_keeps_scores(self):
        match_id = self.official()
        self.finish(match_id)
        previous = self.persisted()
        response = self.client.patch(f"/matches/{match_id}/cancel", headers=self.headers(self.admin))
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["home_score"], 80)
        for team_id, row in self.persisted().items():
            self.assertEqual(row["played"], 0)
            self.assertEqual(row["points_for"], 0)
            self.assertEqual(row["id"], previous[team_id]["id"])
        self.assertEqual(self.client.patch(f"/matches/{match_id}/result", json={"home_score": 40, "away_score": 30}, headers=self.headers(self.admin)).status_code, 409)

    def test_zero_cache_row_does_not_block_unused_enrollment_removal(self):
        self.enroll_third()
        self.finish(self.official())
        self.assertEqual(self.persisted()[self.third]["played"], 0)
        response = self.client.delete(f"/seasons/{self.season}/teams/{self.third}", headers=self.headers(self.admin))
        self.assertEqual(response.status_code, 204, response.text)
        self.assertNotIn(self.third, self.persisted())
        with Session(self.engine) as db:
            self.assertIsNotNone(db.get(Team, self.third))

    def test_seasons_of_one_competition_are_independent(self):
        with Session(self.engine) as db:
            old = db.get(Season, self.season)
            new = Season(competition_id=old.competition_id, name="Another season", start_date=old.start_date, end_date=old.end_date)
            db.add(new); db.flush()
            season_id = new.id
            db.add_all([SeasonTeam(season_id=season_id, team_id=team_id) for team_id in (self.home, self.away)])
            db.commit()
        self.finish(self.official(), 80, 70)
        self.finish(self.official(season_id=season_id), 60, 90)
        self.assertEqual(self.table()["items"][0]["team"]["id"], self.home)
        self.assertEqual(self.table(season_id)["items"][0]["team"]["id"], self.away)
        self.assertEqual(self.persisted()[self.home]["points_for"], 80)
        self.assertEqual(self.persisted(season_id)[self.home]["points_for"], 60)

    def test_ordering_wins_then_difference_then_points_for(self):
        self.enroll_third()
        games = [self.official(), self.official(home_team_id=self.away, away_team_id=self.third),
                 self.official(home_team_id=self.third, away_team_id=self.home)]
        for match_id, score in zip(games, ((80, 70), (90, 60), (100, 90))):
            self.finish(match_id, *score)
        self.assertEqual([row["team"]["id"] for row in self.table()["items"]], [self.away, self.home, self.third])
        # Equal wins and difference; points for decides the order.
        self.finish(games[1], 100, 90)
        self.finish(games[2], 110, 100)
        self.assertEqual([row["team"]["id"] for row in self.table()["items"]], [self.third, self.home, self.away])
        self.finish(self.official(), 1, 0)
        self.assertEqual(self.table()["items"][0]["team"]["id"], self.home)

    def test_exact_tie_has_stable_team_id_order(self):
        self.finish(self.official(), 80, 70)
        self.finish(self.official(home_team_id=self.away, away_team_id=self.home), 80, 70)
        self.assertEqual([row["team"]["id"] for row in self.table()["items"]], sorted([self.home, self.away]))

    def test_draws_are_rejected_for_official_and_friendly_results(self):
        for match_id in (self.official(), self.create()["id"]):
            response = self.client.patch(f"/matches/{match_id}/result", json={"home_score": 70, "away_score": 70}, headers=self.headers(self.admin))
            self.assertEqual(response.status_code, 422)
            with Session(self.engine) as db:
                self.assertEqual(db.get(Match, match_id).status, MatchStatus.SCHEDULED)
        self.assertEqual(self.persisted(), {})

    def test_legacy_invalid_results_are_reported_and_can_be_repaired_individually(self):
        with Session(self.engine) as db:
            tied = Match(home_team_id=self.home, away_team_id=self.away, season_id=self.season,
                match_type=MatchType.OFFICIAL, status=MatchStatus.FINISHED, match_date=datetime(2030, 6, 1), home_score=80, away_score=80)
            unregistered = Match(home_team_id=self.home, away_team_id=self.third, season_id=self.season,
                match_type=MatchType.OFFICIAL, status=MatchStatus.FINISHED, match_date=datetime(2030, 6, 1), home_score=70, away_score=50)
            db.add_all([tied, unregistered]); db.commit(); tied_id = tied.id
        self.assertEqual(len(self.table()["excluded_matches"]), 2)
        self.finish(tied_id, 90, 80)
        self.assertEqual(len(self.table()["excluded_matches"]), 1)
        self.enroll_third()
        self.assertEqual(self.table()["excluded_matches"], [])
        self.assertEqual(self.persisted()[self.home]["played"], 2)

    def test_failure_after_rebuild_rolls_back_both_result_and_standings(self):
        match_id = self.official()
        self.rebuild()
        previous = self.persisted()
        def fail_after_rebuild(db, season_id):
            recalculate_standings(db, season_id)
            raise RuntimeError("isolated transaction failure")
        with patch("routers.matches.recalculate_standings", side_effect=fail_after_rebuild):
            response = self.client.patch(f"/matches/{match_id}/result", json={"home_score": 80, "away_score": 70}, headers=self.headers(self.admin))
        self.assertEqual(response.status_code, 500)
        self.assertEqual(self.persisted(), previous)
        with Session(self.engine) as db:
            self.assertEqual(db.get(Match, match_id).status, MatchStatus.SCHEDULED)
            self.assertIsNone(db.get(Match, match_id).home_score)

    def test_simultaneous_different_results_leave_complete_totals(self):
        ids = [self.official(), self.official(home_team_id=self.away, away_team_id=self.home)]
        barrier = Barrier(2)
        original = matches._editable_match
        def synchronize(*args, **kwargs):
            match = original(*args, **kwargs)
            barrier.wait(timeout=10)
            return match
        with patch("routers.matches._editable_match", side_effect=synchronize), ThreadPoolExecutor(max_workers=2) as executor:
            jobs = [executor.submit(self.client.patch, f"/matches/{match_id}/result", json={"home_score": 80, "away_score": 70}, headers=self.headers(self.admin)) for match_id in ids]
            responses = [job.result(timeout=20) for job in jobs]
        self.assertEqual([item.status_code for item in responses], [200, 200], [item.text for item in responses])
        self.assertEqual(self.persisted()[self.home]["played"], 2)
        self.assertEqual(self.persisted()[self.home]["wins"], 1)
        self.assertEqual(self.persisted()[self.home]["points_for"], 150)

    def test_manual_rebuilds_do_not_duplicate_rows(self):
        self.finish(self.official())
        with ThreadPoolExecutor(max_workers=2) as executor:
            jobs = [executor.submit(self.client.post, f"/seasons/{self.season}/standings/recalculate", headers=self.headers(self.admin)) for _ in range(2)]
            responses = [job.result(timeout=20) for job in jobs]
        self.assertTrue(all(item.status_code in (200, 409) for item in responses), [item.text for item in responses])
        self.assertEqual(len(self.persisted()), 2)
        self.assertEqual(self.persisted()[self.home]["played"], 1)

    def test_totals_outside_existing_integer_capacity_do_not_commit_a_partial_result(self):
        self.finish(self.official(), 2147483647, 0)
        second = self.official()
        response = self.client.patch(f"/matches/{second}/result", json={"home_score": 1, "away_score": 0}, headers=self.headers(self.admin))
        self.assertEqual(response.status_code, 409)
        self.assertEqual(self.persisted()[self.home]["points_for"], 2147483647)
        with Session(self.engine) as db:
            self.assertEqual(db.get(Match, second).status, MatchStatus.SCHEDULED)

    def test_production_lock_sql_uses_season_locks_and_no_match_lock_during_aggregation(self):
        with Session(self.engine) as db:
            captured = []
            original = db.scalar
            def capture(statement, *args, **kwargs):
                captured.append(str(statement.compile(dialect=postgresql.dialect())))
                return original(statement, *args, **kwargs)
            with patch.object(db, "scalar", side_effect=capture):
                read_standings(db, self.season)
                recalculate_standings(db, self.season)
            self.assertIn("FOR SHARE", captured[0])
            self.assertIn("FOR UPDATE", captured[1])
