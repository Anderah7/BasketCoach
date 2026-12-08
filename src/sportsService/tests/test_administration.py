"""Administrator, competition and migration checks; no production databases."""
import importlib.util
import io
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path
from threading import Barrier
from unittest.mock import patch

from alembic.migration import MigrationContext
from alembic.operations import Operations
import sqlalchemy as sa
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from tests.test_matches import IsolatedMatchCase
from models import Competition, Match, Season, SeasonTeam, Standing, Team, User, UserRole
from promote_admin import promote_admin
from routers import competitions, players, teams, trainings, users


class AdministrationTests(IsolatedMatchCase):
    def setUp(self):
        super().setUp()
        for router in (competitions.router, users.router, teams.router, trainings.router, players.router):
            self.app.include_router(router)

    def admin_headers(self):
        return self.headers(self.admin)

    def new_season(self):
        response = self.client.post("/seasons", json={"competition_id": self.competition_id(), "name": "New season",
            "start_date": "2030-01-01", "end_date": "2030-12-31"}, headers=self.admin_headers())
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()["id"]

    def competition_id(self):
        with Session(self.engine) as db:
            return db.get(Season, self.season).competition_id

    def test_public_registration_excludes_admin_and_keeps_existing_roles(self):
        payload = {"name": "Public user", "email": "new@example.com", "password": "test-password", "role": "admin"}
        for role in ("admin", "ADMIN"):
            response = self.client.post("/users/register", json={**payload, "role": role})
            self.assertEqual(response.status_code, 422)
        for role in ("coach", "player", "fan"):
            response = self.client.post("/users/register", json={**payload, "email": f"{role}@example.com", "role": role})
            self.assertEqual(response.status_code, 201, response.text)
            self.assertEqual(response.json()["role"], role)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(User).where(User.role == UserRole.ADMIN)), 1)

    def test_admin_does_not_inherit_coach_or_player_permissions(self):
        for path in ("/teams/me", f"/teams/{self.home}/players", f"/trainings?team_id={self.home}", "/players/me"):
            self.assertEqual(self.client.get(path, headers=self.admin_headers()).status_code, 403)
        self.assertEqual(self.client.post("/teams", json={"name": "Admin must not coach"}, headers=self.admin_headers()).status_code, 403)

    def test_admin_only_writes_and_all_roles_can_read(self):
        for user in (self.coach, self.player, self.fan, self.admin):
            for path in ("/competitions", f"/competitions/{self.competition_id()}", "/seasons", f"/seasons/{self.season}"):
                self.assertEqual(self.client.get(path, headers=self.headers(user)).status_code, 200)
        for user in (self.coach, self.player, self.fan):
            requests = [
                ("post", "/competitions", {"name": "Forbidden"}),
                ("patch", f"/competitions/{self.competition_id()}", {"name": "Forbidden"}),
                ("delete", f"/competitions/{self.competition_id()}", None),
                ("post", "/seasons", {"competition_id": self.competition_id(), "name": "Forbidden", "start_date": "2030-01-01", "end_date": "2030-12-31"}),
                ("patch", f"/seasons/{self.season}", {"name": "Forbidden"}),
                ("post", f"/seasons/{self.season}/teams", {"team_ids": [self.third]}),
                ("delete", f"/seasons/{self.season}/teams/{self.home}", None),
            ]
            for method, path, body in requests:
                response = self.client.request(method, path, json=body, headers=self.headers(user))
                self.assertEqual(response.status_code, 403, response.text)
        self.assertEqual(self.client.get("/competitions").status_code, 401)

    def test_competition_crud_preserves_referenced_records(self):
        created = self.client.post("/competitions", json={"name": "  Cup  ", "category": "U18", "description": "Local cup"}, headers=self.admin_headers())
        self.assertEqual(created.status_code, 201, created.text)
        item_id = created.json()["id"]
        self.assertEqual(created.json()["name"], "Cup")
        edited = self.client.patch(f"/competitions/{item_id}", json={"name": "Summer cup", "description": None}, headers=self.admin_headers())
        self.assertEqual(edited.status_code, 200)
        self.assertIsNone(edited.json()["description"])
        self.assertEqual(self.client.delete(f"/competitions/{self.competition_id()}", headers=self.admin_headers()).status_code, 409)
        deleted = self.client.delete(f"/competitions/{item_id}", headers=self.admin_headers())
        self.assertEqual(deleted.status_code, 204)
        self.assertEqual(deleted.content, b"")
        self.assertEqual(self.client.get(f"/competitions/{item_id}", headers=self.headers()).status_code, 404)
        with Session(self.engine) as db:
            self.assertIsNotNone(db.get(Season, self.season))

    def test_season_crud_and_date_checks(self):
        season_id = self.new_season()
        updated = self.client.patch(f"/seasons/{season_id}", json={"name": "Updated season", "end_date": "2031-01-01"}, headers=self.admin_headers())
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["competition_id"], self.competition_id())
        self.assertEqual(updated.json()["name"], "Updated season")
        for body in ({"start_date": "2032-01-01"}, {"name": None}, {"competition_id": 999}, {}):
            self.assertEqual(self.client.patch(f"/seasons/{season_id}", json=body, headers=self.admin_headers()).status_code, 422)
        bad = self.client.post("/seasons", json={"competition_id": self.competition_id(), "name": "Bad", "start_date": "2031-01-01", "end_date": "2030-01-01"}, headers=self.admin_headers())
        self.assertEqual(bad.status_code, 422)
        self.create(as_admin=True, match_type="OFFICIAL", season_id=self.season)
        excluded = self.client.patch(f"/seasons/{self.season}", json={"end_date": "2030-02-01"}, headers=self.admin_headers())
        self.assertEqual(excluded.status_code, 409)
        with Session(self.engine) as db:
            self.assertEqual(db.get(Season, self.season).end_date, date(2030, 12, 31))

    def test_enrollment_validates_entire_batch_and_removal(self):
        season_id = self.new_season()
        url = f"/seasons/{season_id}/teams"
        for ids, code in (([self.home, self.home], 422), ([self.home, 999], 404), ([], 422)):
            response = self.client.post(url, json={"team_ids": ids}, headers=self.admin_headers())
            self.assertEqual(response.status_code, code)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(SeasonTeam).where(SeasonTeam.season_id == season_id)), 0)
        added = self.client.post(url, json={"team_ids": [self.home, self.away]}, headers=self.admin_headers())
        self.assertEqual(added.status_code, 201, added.text)
        self.assertEqual(len(added.json()["teams"]), 2)
        duplicate = self.client.post(url, json={"team_ids": [self.home, self.third]}, headers=self.admin_headers())
        self.assertEqual(duplicate.status_code, 409)
        removed = self.client.delete(f"{url}/{self.home}", headers=self.admin_headers())
        self.assertEqual(removed.status_code, 204)
        self.assertEqual(self.client.delete(f"{url}/{self.home}", headers=self.admin_headers()).status_code, 404)
        with Session(self.engine) as db:
            self.assertIsNotNone(db.get(Team, self.home))

    def test_enrollment_with_matches_or_standings_is_preserved(self):
        match = self.create(as_admin=True, match_type="OFFICIAL", season_id=self.season)
        self.client.patch(f"/matches/{match['id']}/cancel", headers=self.admin_headers())
        response = self.client.delete(f"/seasons/{self.season}/teams/{self.home}", headers=self.admin_headers())
        self.assertEqual(response.status_code, 409)
        with Session(self.engine) as db:
            link = SeasonTeam(season_id=self.season, team_id=self.third)
            db.add(link); db.flush()
            db.add(Standing(season_team_id=link.id, position=1, played=1, wins=1)); db.commit()
        self.assertEqual(self.client.delete(f"/seasons/{self.season}/teams/{self.third}", headers=self.admin_headers()).status_code, 409)
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(Standing)), 3)
            self.assertIsNotNone(db.get(Match, match["id"]))

    def test_invalid_fields_and_missing_resources(self):
        for body in ({"name": "   "}, {"name": "x" * 151}, {"name": "Cup", "created_by": self.coach}):
            self.assertEqual(self.client.post("/competitions", json=body, headers=self.admin_headers()).status_code, 422)
        for path in ("/competitions/999", "/seasons/999", "/seasons?competition_id=999"):
            self.assertEqual(self.client.get(path, headers=self.headers()).status_code, 404)

    def test_concurrent_duplicate_enrollment_creates_one_link(self):
        barrier = Barrier(2)
        original = competitions._season
        def synchronize(*args, **kwargs):
            item = original(*args, **kwargs)
            barrier.wait(timeout=10)
            return item
        with patch("routers.competitions._season", side_effect=synchronize), ThreadPoolExecutor(max_workers=2) as executor:
            futures = [executor.submit(self.client.post, f"/seasons/{self.season}/teams", json={"team_ids": [self.third]}, headers=self.admin_headers()) for _ in range(2)]
            responses = [job.result(timeout=20) for job in futures]
        self.assertEqual(sorted(item.status_code for item in responses), [201, 409], [item.text for item in responses])
        with Session(self.engine) as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(SeasonTeam).where(SeasonTeam.season_id == self.season, SeasonTeam.team_id == self.third)), 1)

    def test_promotion_is_explicit_idempotent_and_preserves_other_data(self):
        with Session(self.engine) as db:
            user = promote_admin(db, self.coach)
            self.assertEqual(user.role, UserRole.ADMIN)
            self.assertEqual(promote_admin(db, self.coach).role, UserRole.ADMIN)
            self.assertEqual(db.get(Team, self.home).coach_id, self.coach)
            with self.assertRaises(ValueError):
                promote_admin(db, 999)
            db.get(User, self.other_coach).is_active = False
            db.commit()
            with self.assertRaises(ValueError):
                promote_admin(db, self.other_coach)
        self.assertEqual(self.client.get("/teams/me", headers=self.headers(self.coach)).status_code, 403)

    def test_new_migrations_render_data_preserving_postgresql_sql(self):
        sql = io.StringIO()
        context = MigrationContext.configure(dialect_name="postgresql", opts={"as_sql": True, "output_buffer": sql, "literal_binds": True})
        directory = Path(__file__).parents[1] / "alembic" / "versions"
        for filename in ("e1a46b8c9023_admin_role.py", "f2b57c9d0134_match_type_and_creator.py"):
            spec = importlib.util.spec_from_file_location(filename[:-3], directory / filename)
            migration = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(migration)
            with Operations.context(context):
                migration.upgrade()
        rendered = sql.getvalue()
        self.assertIn("ADD VALUE IF NOT EXISTS 'ADMIN'", rendered)
        self.assertIn("CASE WHEN (matches.season_id IS NULL)", rendered)
        self.assertIn("ELSE 'OFFICIAL' END AS match_type)", rendered)
        self.assertIn("created_by INTEGER", rendered)
        self.assertIn("ck_official_match_season", rendered)
        self.assertNotIn("DELETE FROM", rendered)
        self.assertNotIn("DROP TABLE", rendered)
        self.assertNotIn("UPDATE users", rendered)

    def test_migration_backfill_preserves_old_scores_seasons_and_unknown_owners(self):
        from sqlalchemy.dialects.postgresql import ENUM
        filename = Path(__file__).parents[1] / "alembic" / "versions" / "f2b57c9d0134_match_type_and_creator.py"
        spec = importlib.util.spec_from_file_location("match_backfill", filename)
        migration = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(migration)
        engine = sa.create_engine("sqlite+pysqlite:///:memory:")
        try:
            metadata = sa.MetaData()
            table = sa.Table("matches", metadata, sa.Column("id", sa.Integer, primary_key=True),
                sa.Column("season_id", sa.Integer), sa.Column("home_score", sa.Integer),
                sa.Column("away_score", sa.Integer), sa.Column("created_by", sa.Integer),
                sa.Column("match_type", sa.String(8)))
            metadata.create_all(engine)
            with engine.begin() as connection:
                connection.execute(table.insert(), [{"id": 1, "season_id": None, "home_score": 80, "away_score": 70},
                                                     {"id": 2, "season_id": 5, "home_score": 65, "away_score": 60}])
                connection.execute(migration.backfill_statement(ENUM("OFFICIAL", "FRIENDLY", name="match_type")))
                rows = connection.execute(sa.select(table).order_by(table.c.id)).mappings().all()
                self.assertEqual([row["match_type"] for row in rows], ["FRIENDLY", "OFFICIAL"])
                self.assertEqual([row["season_id"] for row in rows], [None, 5])
                self.assertEqual([row["home_score"] for row in rows], [80, 65])
                self.assertTrue(all(row["created_by"] is None for row in rows))
        finally:
            engine.dispose()
