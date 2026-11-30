"""Isolated SQLite API tests. Never access configured PostgreSQL or media files."""
from concurrent.futures import ThreadPoolExecutor
import importlib.util
from io import StringIO
from pathlib import Path
from threading import Barrier
import unittest
from unittest.mock import patch

from sqlalchemy import func, select
from sqlalchemy.orm import Session
from sqlalchemy import event
from sqlalchemy.dialects import postgresql
from alembic.migration import MigrationContext
from alembic.operations import Operations

from models import (Lineup, LineupPlayer, Match, MatchAvailability, MatchAvailabilityStatus,
                    MatchLineup, MatchLineupPlayer, MatchStatus, PlayerProfile, PlayerPosition, User, UserRole)
from routers import lineups, players, teams
from tests.test_matches import IsolatedMatchCase


class IsolatedLineupCase(IsolatedMatchCase):
    def setUp(self):
        super().setUp()
        for router in (lineups.router, players.router, teams.router):
            self.app.include_router(router)
        with Session(self.engine) as db:
            ids = []
            for i in range(6):
                user = db.get(User, self.player) if i == 0 else User(name=f"Player {i}", email=f"p{i}@example.test", password_hash="unused", role=UserRole.PLAYER)
                db.add(user)
                db.flush()
                db.add(PlayerProfile(user_id=user.id, team_id=self.home, position=PlayerPosition.POINT_GUARD))
                ids.append(user.id)
            other = User(name="Opponent", email="opponent@example.test", password_hash="unused", role=UserRole.PLAYER)
            db.add(other)
            db.flush()
            self.opponent = other.id
            db.add(PlayerProfile(user_id=other.id, team_id=self.away))
            db.commit()
            self.roster = ids
        self.match_id = self.create()["id"]
        self.base = f"/teams/{self.home}/lineups"
        self.starters = f"/matches/{self.match_id}/teams/{self.home}/lineup"
        self.attendance = f"/players/me/matches/{self.match_id}/availability"

    def five(self, ids=None):
        return [{"player_id": p, "court_position": slot} for p, slot in zip(ids or self.roster[:5], lineups.SLOTS)]

    def saved(self):
        response = self.client.post(self.base, json={"name": "Starting five", "players": self.five()}, headers=self.headers())
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()


class LineupTests(IsolatedLineupCase):

    def test_reusable_crud_and_same_natural_position(self):
        saved = self.saved()
        self.assertTrue(saved["is_complete"])
        self.assertEqual(len({p["position"] for p in saved["players"]}), 1)
        self.assertEqual(len(self.client.get(self.base, headers=self.headers()).json()), 1)
        path = f"{self.base}/{saved['id']}"
        result = self.client.put(path, json={"name": "Defensive", "players": self.five(self.roster[1:])}, headers=self.headers())
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()["name"], "Defensive")
        self.assertEqual(self.client.get(path, headers=self.headers()).status_code, 200)
        self.assertEqual(self.client.delete(path, headers=self.headers()).status_code, 204)
        self.assertEqual(self.client.get(path, headers=self.headers()).status_code, 404)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(LineupPlayer)), 0)

    def test_size_duplicates_foreign_and_protected_fields(self):
        invalid = [self.five()[:4], self.five() + [self.five()[0]], self.five([self.player] * 5),
                   [{**p, "court_position": "PG"} for p in self.five()]]
        for payload in invalid:
            response = self.client.post(self.base, json={"name": "Invalid", "players": payload}, headers=self.headers())
            self.assertEqual(response.status_code, 422, response.text)
        for bad in (self.opponent, 999999):
            self.assertEqual(self.client.post(self.base, json={"name": "Invalid", "players": self.five([bad] + self.roster[1:5])}, headers=self.headers()).status_code, 409)
        self.assertEqual(self.client.post(self.base, json={"name": "Invalid", "players": self.five(), "created_by": self.admin}, headers=self.headers()).status_code, 422)

    def test_roles_and_opponent_cannot_manage(self):
        for user in (self.away_coach, self.player, self.fan, self.admin):
            self.assertEqual(self.client.get(self.base, headers=self.headers(user)).status_code, 403)
            self.assertEqual(self.client.put(self.starters, json={"players": self.five()}, headers=self.headers(user)).status_code, 403)
            self.assertEqual(self.client.delete(self.starters, headers=self.headers(user)).status_code, 403)
        self.assertEqual(self.client.get(self.starters, headers=self.headers(self.admin)).status_code, 200)
        for user in (self.fan, self.player, self.away_coach):
            self.assertEqual(self.client.get(self.starters, headers=self.headers(user)).status_code, 403)
        self.assertEqual(self.client.get(self.base).status_code, 401)

    def test_snapshot_copy_independence_and_customization(self):
        saved = self.saved()
        response = self.client.put(self.starters, json={"lineup_id": saved["id"]}, headers=self.headers())
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["is_complete"])
        self.client.put(f"{self.base}/{saved['id']}", json={"name": "Edited", "players": self.five(self.roster[1:])}, headers=self.headers())
        old = self.client.get(self.starters, headers=self.headers()).json()
        self.assertIn(self.player, [p["player_id"] for p in old["players"]])
        self.client.delete(f"{self.base}/{saved['id']}", headers=self.headers())
        self.assertEqual(self.client.get(self.starters, headers=self.headers()).json(), old)
        custom = self.client.put(self.starters, json={"players": self.five(self.roster[1:])}, headers=self.headers())
        self.assertEqual(custom.status_code, 200, custom.text)
        self.assertNotIn(self.player, [p["player_id"] for p in custom.json()["players"]])
        self.assertEqual(self.client.delete(self.starters, headers=self.headers()).status_code, 204)
        self.assertEqual(self.client.get(self.starters, headers=self.headers()).json()["players"], [])

    def test_official_fixture_and_non_participating_team(self):
        official = self.create(as_admin=True, match_type="OFFICIAL", season_id=self.season)["id"]
        response = self.client.put(f"/matches/{official}/teams/{self.home}/lineup", json={"players": self.five()}, headers=self.headers())
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(self.client.get(f"/matches/{official}/teams/{self.third}/lineup", headers=self.headers(self.other_coach)).status_code, 404)
        self.assertEqual(self.client.get(f"/matches/{official}/teams/{self.away}/lineup", headers=self.headers()).status_code, 403)

    def test_pending_answer_update_privacy_and_unavailable_not_blocked(self):
        own = self.client.get("/players/me/matches", headers=self.headers(self.player)).json()
        self.assertEqual(own[0]["status"], "PENDING")
        for state in ("AVAILABLE", "DOUBTFUL", "UNAVAILABLE"):
            answer = self.client.put(self.attendance, json={"status": state, "comment": "Private reason"}, headers=self.headers(self.player))
            self.assertEqual(answer.status_code, 200, answer.text)
            self.assertEqual(answer.json()["status"], state)
        summary = self.client.get(f"/matches/{self.match_id}/availability", headers=self.headers()).json()[0]
        self.assertEqual(summary["counts"], {"PENDING": 5, "AVAILABLE": 0, "UNAVAILABLE": 1, "DOUBTFUL": 0})
        self.assertEqual(summary["players"][0]["comment"], "Private reason")
        for user in (self.player, self.fan, self.admin):
            self.assertEqual(self.client.get(f"/matches/{self.match_id}/availability", headers=self.headers(user)).status_code, 403)
        opponent_summary = self.client.get(f"/matches/{self.match_id}/availability", headers=self.headers(self.away_coach)).json()
        self.assertNotIn("Private reason", str(opponent_summary))
        self.assertEqual(self.client.put(self.starters, json={"players": self.five()}, headers=self.headers()).status_code, 200)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(MatchAvailability)), 1)

    def test_only_self_can_answer_and_extra_fields_rejected(self):
        for user in (self.coach, self.admin, self.fan):
            self.assertEqual(self.client.put(self.attendance, json={"status": "AVAILABLE"}, headers=self.headers(user)).status_code, 403)
        for bad in ({"status": "UNKNOWN"}, {"status": "PENDING"}, {"status": "AVAILABLE", "comment": "x" * 1001},
                    {"status": "AVAILABLE", "player_id": self.opponent}):
            self.assertEqual(self.client.put(self.attendance, json=bad, headers=self.headers(self.player)).status_code, 422)
        with Session(self.engine) as db:
            profile = db.get(PlayerProfile, self.player)
            profile.team_id = self.third
            db.commit()
        self.assertEqual(self.client.put(self.attendance, json={"status": "AVAILABLE"}, headers=self.headers(self.player)).status_code, 403)

    def test_finished_and_cancelled_lock_but_preserve_history(self):
        self.client.put(self.starters, json={"players": self.five()}, headers=self.headers())
        self.client.put(self.attendance, json={"status": "AVAILABLE", "comment": "Original"}, headers=self.headers(self.player))
        for status in (MatchStatus.FINISHED, MatchStatus.CANCELLED):
            with Session(self.engine) as db:
                db.get(Match, self.match_id).status = status
                db.commit()
            self.assertEqual(self.client.put(self.starters, json={"players": self.five()}, headers=self.headers()).status_code, 409)
            self.assertEqual(self.client.delete(self.starters, headers=self.headers()).status_code, 409)
            self.assertEqual(self.client.put(self.attendance, json={"status": "UNAVAILABLE"}, headers=self.headers(self.player)).status_code, 409)
            self.assertEqual(len(self.client.get(self.starters, headers=self.headers(self.admin)).json()["players"]), 5)
            history = self.client.get("/players/me/matches", headers=self.headers(self.player)).json()[0]
            self.assertEqual(history["comment"], "Original")
            self.assertFalse(history["can_respond"])

    def test_response_deadline_and_foreign_saved_lineup(self):
        past = self.create(match_date="2000-01-01T12:00:00Z")["id"]
        self.assertEqual(self.client.put(f"/players/me/matches/{past}/availability", json={"status": "AVAILABLE"}, headers=self.headers(self.player)).status_code, 409)
        with Session(self.engine) as db:
            foreign = Lineup(team_id=self.away, created_by=self.away_coach, name="Other coach's lineup")
            db.add(foreign)
            db.commit()
            foreign_id = foreign.id
        self.assertEqual(self.client.put(self.starters, json={"lineup_id": foreign_id}, headers=self.headers()).status_code, 404)

    def test_departure_cleans_future_and_preserves_finished(self):
        saved = self.saved()
        finished_id = self.create(match_date="2030-05-01T18:00:00Z")["id"]
        finished_starters = f"/matches/{finished_id}/teams/{self.home}/lineup"
        for path in (self.starters, finished_starters):
            self.assertEqual(self.client.put(path, json={"players": self.five()}, headers=self.headers()).status_code, 200)
        for match_id in (self.match_id, finished_id):
            self.client.put(f"/players/me/matches/{match_id}/availability", json={"status": "DOUBTFUL", "comment": "Keep history"}, headers=self.headers(self.player))
        with Session(self.engine) as db:
            db.get(Match, finished_id).status = MatchStatus.FINISHED
            db.commit()
        removed = self.client.delete(f"/teams/{self.home}/players/{self.player}", headers=self.headers())
        self.assertEqual(removed.status_code, 204, removed.text)
        self.assertEqual(len(self.client.get(self.starters, headers=self.headers()).json()["players"]), 4)
        self.assertFalse(self.client.get(f"{self.base}/{saved['id']}", headers=self.headers()).json()["is_complete"])
        self.assertEqual(len(self.client.get(finished_starters, headers=self.headers()).json()["players"]), 5)
        history = self.client.get("/players/me/matches", headers=self.headers(self.player)).json()
        self.assertEqual([r["match"]["id"] for r in history], [finished_id])
        self.assertEqual(history[0]["comment"], "Keep history")
        historical_roster = self.client.get(f"/matches/{finished_id}/availability", headers=self.headers()).json()[0]
        former_player = next(p for p in historical_roster["players"] if p["player_id"] == self.player)
        self.assertEqual(former_player["comment"], "Keep history")
        self.assertEqual(self.client.put(self.starters, json={"lineup_id": saved["id"]}, headers=self.headers()).status_code, 409)
        with Session(self.engine) as db:
            self.assertIsNotNone(db.get(User, self.player))
            self.assertIsNone(db.get(PlayerProfile, self.player).team_id)

    def test_self_leave_and_failed_write_rollback(self):
        self.saved()
        with patch("routers.lineups._commit", side_effect=RuntimeError("Simulated failure")):
            failed = self.client.put(self.starters, json={"players": self.five()}, headers=self.headers())
            self.assertEqual(failed.status_code, 500)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(MatchLineup)), 0)
        response = self.client.delete("/players/me/team", headers=self.headers(self.player))
        self.assertEqual(response.status_code, 204, response.text)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(LineupPlayer)), 4)

    def test_postgresql_lock_order_coordinates_membership_and_match_changes(self):
        statements = []
        def capture(state):
            if getattr(state.statement, "_for_update_arg", None) is not None:
                statements.append(str(state.statement.compile(dialect=postgresql.dialect())))
        event.listen(Session, "do_orm_execute", capture)
        try:
            for path, payload, user in ((self.starters, {"players": self.five()}, self.coach),
                                         (self.attendance, {"status": "DOUBTFUL"}, self.player)):
                statements.clear()
                self.assertEqual(self.client.put(path, json=payload, headers=self.headers(user)).status_code, 200)
                self.assertIn("FOR UPDATE OF player_profiles", statements[0])
                self.assertIn("FOR UPDATE OF matches", statements[-1])
            statements.clear()
            self.assertEqual(self.client.delete("/players/me/team", headers=self.headers(self.player)).status_code, 204)
            self.assertIn("player_profiles", statements[0])
            self.assertIn("ORDER BY matches.id", statements[-1])
            self.assertIn("FOR UPDATE", statements[-1])
        finally:
            event.remove(Session, "do_orm_execute", capture)

    def test_simultaneous_answers_and_selection_are_unique(self):
        # SQLite tests the unique constraints/atomic writes; PostgreSQL row-lock
        # behavior is checked separately without touching a real database.
        for path, payload, user, model in (
            (self.attendance, {"status": "AVAILABLE"}, self.player, MatchAvailability),
            (self.starters, {"players": self.five()}, self.coach, MatchLineup),
        ):
            barrier = Barrier(2)
            def send(_):
                barrier.wait()
                return self.client.put(path, json=payload, headers=self.headers(user)).status_code
            with ThreadPoolExecutor(max_workers=2) as pool:
                statuses = list(pool.map(send, range(2)))
            self.assertTrue(all(code in (200, 409) for code in statuses), statuses)
            with Session(self.engine) as db:
                self.assertEqual(db.scalar(select(func.count()).select_from(model)), 1)


class LineupMigrationTests(unittest.TestCase):
    def test_postgresql_migration_preserves_enum_and_historical_rows_offline(self):
        path = Path(__file__).parents[1] / "alembic/versions/a3c68d0e1245_lineups_and_availability.py"
        spec = importlib.util.spec_from_file_location("lineup_migration", path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        output = StringIO()
        context = MigrationContext.configure(dialect_name="postgresql", opts={"as_sql": True, "output_buffer": output})
        with patch.object(module, "op", Operations(context)):
            module.upgrade()
        sql = output.getvalue()
        self.assertIn("RENAME VALUE 'UNKNOWN' TO 'PENDING'", sql)
        self.assertIn("ADD VALUE 'DOUBTFUL'", sql)
        self.assertIn("uq_match_team_lineup", sql)
        self.assertIn("uq_match_lineup_position", sql)
        self.assertIn("m.status = 'SCHEDULED'", sql)
        self.assertNotIn("DELETE FROM", sql)
        self.assertNotIn("DROP TABLE", sql)
