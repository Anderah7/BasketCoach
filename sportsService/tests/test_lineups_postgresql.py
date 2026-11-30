"""Optional real row-lock tests, exclusively against an explicit local *_test DB."""
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier
import unittest

from dotenv import dotenv_values
from sqlalchemy import create_engine, func, select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from models import Base, LineupPlayer, MatchAvailability, MatchLineupPlayer, PlayerProfile
from tests import test_lineups

TEST_URL = os.getenv("BASKETCOACH_TEST_DATABASE_URL")


@unittest.skipUnless(TEST_URL, "Set BASKETCOACH_TEST_DATABASE_URL to a separate local basketcoach_*_test database")
class PostgreSQLLineupConcurrencyTests(test_lineups.IsolatedLineupCase):
    def make_engine(self):
        url = make_url(TEST_URL)
        real_name = dotenv_values(Path(__file__).parents[1] / ".env").get("DB_NAME")
        if (url.get_backend_name() != "postgresql" or url.host not in {"localhost", "127.0.0.1"}
            or not url.database or not url.database.startswith("basketcoach_")
            or not url.database.endswith("_test") or url.database in {real_name, os.getenv("DB_NAME")}):
            raise RuntimeError("Refusing to modify anything except an explicitly isolated local basketcoach_*_test database")
        engine = create_engine(url, connect_args={"connect_timeout": 3})
        Base.metadata.drop_all(engine)
        return engine

    def tearDown(self):
        try:
            Base.metadata.drop_all(self.engine)
        finally:
            super().tearDown()

    def race(self, first, second):
        start = Barrier(2)
        def run(action):
            start.wait(timeout=10)
            return action()
        with ThreadPoolExecutor(max_workers=2) as pool:
            return list(pool.map(run, (first, second)))

    def assert_detached(self):
        with Session(self.engine) as db:
            self.assertIsNone(db.get(PlayerProfile, self.player).team_id)
            self.assertEqual(db.scalar(select(func.count()).select_from(MatchAvailability).where(MatchAvailability.player_id == self.player)), 0)
            self.assertEqual(db.scalar(select(func.count()).select_from(MatchLineupPlayer).where(MatchLineupPlayer.player_id == self.player)), 0)
            self.assertEqual(db.scalar(select(func.count()).select_from(LineupPlayer).where(LineupPlayer.player_id == self.player)), 0)

    def test_availability_racing_with_departure(self):
        results = self.race(
            lambda: self.client.put(self.attendance, json={"status": "DOUBTFUL", "comment": "Private"}, headers=self.headers(self.player)),
            lambda: self.client.delete("/players/me/team", headers=self.headers(self.player)),
        )
        self.assertIn(results[0].status_code, (200, 403))
        self.assertEqual(results[1].status_code, 204, results[1].text)
        self.assert_detached()

    def test_match_starters_racing_with_expulsion(self):
        results = self.race(
            lambda: self.client.put(self.starters, json={"players": self.five()}, headers=self.headers()),
            lambda: self.client.delete(f"/teams/{self.home}/players/{self.player}", headers=self.headers()),
        )
        self.assertIn(results[0].status_code, (200, 409))
        self.assertEqual(results[1].status_code, 204, results[1].text)
        self.assert_detached()

    def test_reusable_edit_racing_with_departure(self):
        saved = self.saved()
        results = self.race(
            lambda: self.client.put(f"{self.base}/{saved['id']}", json={"name": "Updated", "players": self.five()}, headers=self.headers()),
            lambda: self.client.delete("/players/me/team", headers=self.headers(self.player)),
        )
        self.assertIn(results[0].status_code, (200, 409))
        self.assertEqual(results[1].status_code, 204, results[1].text)
        self.assert_detached()
