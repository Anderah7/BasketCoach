"""Statistics API tests: isolated SQLite only, never the configured PostgreSQL."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from io import StringIO
import importlib.util
from pathlib import Path
from threading import Barrier
from unittest.mock import patch
import unittest

from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import event, func, select
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from models import (Competition, Match, MatchStatus, MatchType, PlayerProfile, PlayerStats, Season, SeasonTeam, Standing)
from routers import stats
from tests.test_lineups import IsolatedLineupCase


class StatsTests(IsolatedLineupCase):
    def setUp(self):
        super().setUp()
        self.app.include_router(stats.router)
        self.path = f"/matches/{self.match_id}/players/{self.player}/stats"
        self.batch_path = f"/matches/{self.match_id}/teams/{self.home}/stats"
        self.client.patch(f"/matches/{self.match_id}/result", json={"home_score": 80, "away_score": 70}, headers=self.headers())

    def values(self, **changes):
        return {"points": 20, "rebounds": 8, "assists": 4, "steals": 2, "blocks": 1, "turnovers": 3, "fouls": 2, "minutes": 30, **changes}

    def save(self, **changes):
        response = self.client.put(self.path, json={"team_id": self.home, **self.values(**changes)}, headers=self.headers())
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_create_correct_unique_and_do_not_touch_score(self):
        first = self.save()
        record_id = first["teams"][0]["players"][0]["stats"]["id"]
        self.assertTrue(first["teams"][0]["score_warning"])
        second = self.save(points=22)
        self.assertEqual(second["teams"][0]["players"][0]["stats"]["id"], record_id)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(PlayerStats)), 1)
            self.assertEqual(db.get(Match, self.match_id).home_score, 80)
            self.assertEqual(db.scalar(select(PlayerStats.team_id)), self.home)
        own = self.client.get("/players/me/stats", headers=self.headers(self.player))
        self.assertEqual(own.status_code, 200, own.text)
        self.assertEqual(own.json()["totals"]["points"], 22)
        self.assertEqual(own.json()["averages"]["points"], 22)

    def test_invalid_values_and_extra_fields(self):
        for changes in ({"points": -1}, {"minutes": 121}, {"minutes": 1.5}, {"fouls": -1},
                        {"rebounds": True}, {"assists": "4"}, {"points": 2147483648}, {"created_by": self.coach}):
            response = self.client.put(self.path, json={"team_id": self.home, **self.values(**changes)}, headers=self.headers())
            self.assertEqual(response.status_code, 422, response.text)
        missing = {"team_id": self.home, **self.values()}
        del missing["assists"]
        self.assertEqual(self.client.put(self.path, json=missing, headers=self.headers()).status_code, 422)

    def test_existing_shooting_fields_are_preserved(self):
        self.save()
        with Session(self.engine) as db:
            row = db.scalar(select(PlayerStats))
            row.three_pt_made = 2
            row.free_throws_made = 4
            db.commit()
        self.save(points=24)
        with Session(self.engine) as db:
            row = db.scalar(select(PlayerStats))
            self.assertEqual((row.three_pt_made, row.free_throws_made), (2, 4))

    def test_roles_and_private_read_scope(self):
        self.save()
        for user in (self.player, self.fan, self.admin, self.away_coach):
            self.assertEqual(self.client.put(self.path, json={"team_id": self.home, **self.values()}, headers=self.headers(user)).status_code, 403)
        self.assertEqual(self.client.get(self.path).status_code, 405)
        self.assertEqual(self.client.get("/players/me/stats").status_code, 401)
        for user in (self.fan, self.opponent):
            self.assertEqual(self.client.get(f"/players/{self.player}/stats", headers=self.headers(user)).status_code, 403)
        self.assertEqual(self.client.get(f"/players/{self.player}/stats", headers=self.headers(self.away_coach)).status_code, 403)
        for user in (self.coach, self.admin):
            self.assertEqual(self.client.get(f"/players/{self.player}/stats", headers=self.headers(user)).status_code, 200)
        for user in (self.fan, self.player, self.away_coach):
            self.assertEqual(self.client.get(f"/teams/{self.home}/stats", headers=self.headers(user)).status_code, 403)
        match = self.client.get(f"/matches/{self.match_id}/stats", headers=self.headers(self.admin)).json()
        self.assertEqual(len(match["teams"]), 2)
        self.assertFalse(match["teams"][0]["players"][0]["can_edit"])
        self.assertEqual(len(self.client.get(f"/matches/{self.match_id}/stats", headers=self.headers(self.away_coach)).json()["teams"]), 1)

    def test_status_membership_and_participation_validation(self):
        for status in (MatchStatus.SCHEDULED, MatchStatus.CANCELLED):
            with Session(self.engine) as db:
                db.get(Match, self.match_id).status = status
                db.commit()
            self.assertEqual(self.client.put(self.path, json={"team_id": self.home, **self.values()}, headers=self.headers()).status_code, 409)
        with Session(self.engine) as db:
            db.get(Match, self.match_id).status = MatchStatus.FINISHED
            db.commit()
        self.assertEqual(self.client.put(f"/matches/{self.match_id}/players/{self.opponent}/stats", json={"team_id": self.home, **self.values()}, headers=self.headers()).status_code, 409)
        self.assertEqual(self.client.put(self.path, json={"team_id": self.third, **self.values()}, headers=self.headers(self.other_coach)).status_code, 404)

    def test_batch_atomic_update_rollback_and_duplicate_ids(self):
        entries = [{"player_id": p, **self.values(points=i)} for i, p in enumerate(self.roster[:3])]
        response = self.client.put(self.batch_path, json={"players": entries}, headers=self.headers())
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(self.client.put(self.batch_path, json={"players": entries + [entries[0]]}, headers=self.headers()).status_code, 422)
        bad = [{"player_id": self.player, **self.values(points=99)}, {"player_id": self.opponent, **self.values()}]
        self.assertEqual(self.client.put(self.batch_path, json={"players": bad}, headers=self.headers()).status_code, 409)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(PlayerStats.points).where(PlayerStats.player_id == self.player)), 0)
            self.assertEqual(db.scalar(select(func.count()).select_from(PlayerStats)), 3)
        def fail_commit(db):
            db.flush()
            raise RuntimeError("Simulated commit failure")
        with patch.object(Session, "commit", fail_commit):
            failed = self.client.put(self.path, json={"team_id": self.home, **self.values(points=99)}, headers=self.headers())
            self.assertEqual(failed.status_code, 500)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(PlayerStats.points).where(PlayerStats.player_id == self.player)), 0)

    def test_totals_seasons_competitions_types_and_pagination(self):
        self.save()
        with Session(self.engine) as db:
            season = db.get(Season, self.season)
            competition = season.competition_id
            second = Season(name="2031", competition_id=competition, start_date=date(2031,1,1), end_date=date(2031,12,31))
            db.add(second); db.flush()
            for s, points in ((season, 10), (second, 30)):
                m = Match(home_team_id=self.home, away_team_id=self.away, season_id=s.id, match_type=MatchType.OFFICIAL,
                    status=MatchStatus.FINISHED, match_date=self.payload()["match_date"])
                from datetime import datetime
                m.match_date = datetime(s.start_date.year, 6, 1)
                db.add(m); db.flush()
                db.add(PlayerStats(match_id=m.id, player_id=self.player, team_id=self.home, **self.values(points=points)))
            db.commit()
        for query, games, points in (("",3,60), (f"?season_id={self.season}",1,10), (f"?competition_id={competition}",2,40),
                                    ("?match_type=FRIENDLY",1,20), ("?match_type=OFFICIAL",2,40)):
            result = self.client.get("/players/me/stats" + query, headers=self.headers(self.player))
            self.assertEqual(result.status_code, 200, result.text)
            self.assertEqual(result.json()["games"], games)
            self.assertEqual(result.json()["totals"]["points"], points)
            self.assertEqual(result.json()["averages"]["points"], round(points/games,2))
        page = self.client.get("/players/me/stats?limit=1&offset=1", headers=self.headers(self.player)).json()
        self.assertEqual(page["games"],3); self.assertEqual(len(page["history"]),1)
        self.assertEqual(self.client.get(f"/players/me/stats?competition_id={competition}&match_type=FRIENDLY", headers=self.headers(self.player)).status_code,422)

    def test_empty_profile_and_nullable_legacy_values(self):
        empty = self.client.get("/players/me/stats", headers=self.headers(self.player)).json()
        self.assertEqual(empty["games"],0); self.assertIsNone(empty["averages"]["points"])
        with Session(self.engine) as db:
            db.add(PlayerStats(match_id=self.match_id, player_id=self.player, points=8))
            db.commit()
        own = self.client.get("/players/me/stats", headers=self.headers(self.player)).json()
        self.assertIsNone(own["totals"]["minutes"])
        self.assertIsNone(own["averages"]["fouls"])
        self.assertIsNone(own["history"][0]["team"])
        admin_match = self.client.get(f"/matches/{self.match_id}/stats", headers=self.headers(self.admin)).json()
        self.assertEqual(admin_match["unattributed_players"][0]["stats"]["points"], 8)
        self.assertEqual(self.client.get(f"/players/{self.player}/stats", headers=self.headers()).json()["games"],0)
        self.assertEqual(self.client.put(self.path, json={"team_id":self.home, **self.values()}, headers=self.headers()).status_code,409)

    def test_transfer_preserves_affiliation_and_old_coach_correction(self):
        self.save()
        self.assertEqual(self.client.delete("/players/me/team", headers=self.headers(self.player)).status_code,204)
        with Session(self.engine) as db:
            db.get(PlayerProfile,self.player).team_id = self.away
            db.commit()
        self.save(points=25)
        own = self.client.get("/players/me/stats", headers=self.headers(self.player)).json()
        self.assertEqual(own["history"][0]["team"]["id"],self.home)
        new_coach = self.client.get(f"/players/{self.player}/stats", headers=self.headers(self.away_coach)).json()
        self.assertEqual(new_coach["games"],0)
        roster = self.client.get(f"/teams/{self.home}/stats", headers=self.headers()).json()["players"]
        former = next(p for p in roster if p["player_id"]==self.player)
        self.assertFalse(former["is_current_member"])
        self.assertEqual(former["totals"]["points"],25)
        self.assertEqual(self.client.put(self.path,json={"team_id":self.away,**self.values()},headers=self.headers(self.away_coach)).status_code,409)
        new_match = self.client.post("/matches", json=self.payload(home_team_id=self.away, away_team_id=self.third), headers=self.headers(self.away_coach)).json()["id"]
        self.client.patch(f"/matches/{new_match}/result", json={"home_score": 70, "away_score": 60}, headers=self.headers(self.away_coach))
        response = self.client.put(f"/matches/{new_match}/players/{self.player}/stats", json={"team_id": self.away, **self.values(points=15)}, headers=self.headers(self.away_coach))
        self.assertEqual(response.status_code,200,response.text)
        own = self.client.get("/players/me/stats",headers=self.headers(self.player)).json()
        self.assertEqual(own["games"],2); self.assertEqual(own["totals"]["points"],40)
        filtered = self.client.get(f"/players/me/stats?team_id={self.away}",headers=self.headers(self.player)).json()
        self.assertEqual(filtered["totals"]["points"],15)
        old_coach = self.client.get(f"/players/{self.player}/stats",headers=self.headers()).json()
        self.assertEqual(old_coach["totals"]["points"],25)

    def test_starters_are_labels_not_automatic_participation(self):
        with Session(self.engine) as db:
            db.get(Match,self.match_id).status=MatchStatus.SCHEDULED
            db.commit()
        self.client.put(self.starters,json={"players":self.five()},headers=self.headers())
        self.client.patch(f"/matches/{self.match_id}/result",json={"home_score":80,"away_score":70},headers=self.headers())
        detail=self.client.get(f"/matches/{self.match_id}/stats",headers=self.headers()).json()
        self.assertEqual(sum(p["is_starter"] for p in detail["teams"][0]["players"]),5)
        self.assertTrue(all(p["stats"] is None for p in detail["teams"][0]["players"]))
        substitute=self.roster[-1]
        saved=self.client.put(f"/matches/{self.match_id}/players/{substitute}/stats",json={"team_id":self.home,**self.values()},headers=self.headers())
        self.assertEqual(saved.status_code,200,saved.text)

    def test_official_result_and_standings_unchanged_and_cancel_excluded(self):
        official=self.create(as_admin=True,match_type="OFFICIAL",season_id=self.season)["id"]
        self.client.patch(f"/matches/{official}/result",json={"home_score":80,"away_score":70},headers=self.headers(self.admin))
        with Session(self.engine) as db:
            before=[(s.played,s.wins,s.points_for,s.points_against) for s in db.scalars(select(Standing).order_by(Standing.id))]
        self.assertEqual(self.client.put(f"/matches/{official}/players/{self.player}/stats",json={"team_id":self.home,**self.values()},headers=self.headers()).status_code,200)
        with Session(self.engine) as db:
            after=[(s.played,s.wins,s.points_for,s.points_against) for s in db.scalars(select(Standing).order_by(Standing.id))]
            self.assertEqual(before,after)
            self.assertEqual(db.get(Match,official).home_score,80)
        self.client.patch(f"/matches/{official}/cancel",headers=self.headers(self.admin))
        self.assertEqual(self.client.get("/players/me/stats",headers=self.headers(self.player)).json()["games"],0)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(PlayerStats)),1)

    def test_simultaneous_upserts_unique_and_lock_order(self):
        barrier=Barrier(2)
        def send(_):
            barrier.wait()
            return self.client.put(self.path,json={"team_id":self.home,**self.values()},headers=self.headers()).status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            codes=list(pool.map(send,range(2)))
        self.assertTrue(all(c in (200,409) for c in codes),codes)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(PlayerStats)),1)
        statements=[]
        def capture(state):
            if getattr(state.statement,"_for_update_arg",None) is not None:
                statements.append(str(state.statement.compile(dialect=postgresql.dialect())))
        event.listen(Session,"do_orm_execute",capture)
        try:
            self.save()
        finally:
            event.remove(Session,"do_orm_execute",capture)
        self.assertIn("FOR UPDATE OF player_profiles",statements[0])
        self.assertIn("FOR UPDATE OF matches",statements[1])


class StatsMigrationTests(unittest.TestCase):
    def test_non_destructive_migration_offline(self):
        spec=importlib.util.spec_from_file_location("stats_migration",Path(__file__).parents[1]/"alembic/versions/b4d79e1f2356_player_stats_affiliation.py")
        module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        output=StringIO()
        context=MigrationContext.configure(dialect_name="postgresql",opts={"as_sql":True,"output_buffer":output})
        with patch.object(module,"op",Operations(context)):
            module.upgrade()
        sql=output.getvalue()
        self.assertIn("ADD COLUMN team_id",sql); self.assertIn("ADD COLUMN fouls",sql)
        self.assertNotIn("DELETE",sql); self.assertNotIn("UPDATE",sql); self.assertNotIn("DROP",sql)
