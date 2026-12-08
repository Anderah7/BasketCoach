"""Package/sanitization safety tests; temporary files and SQLite fixtures only."""
import json
from pathlib import Path
import shutil
from unittest.mock import MagicMock, patch
from uuid import uuid4
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

import docker_support as support
from models import User, UserRole, PlayerProfile, MatchLineupPlayer
from security import password_hash
from notification_outbox import NotificationOutbox
from schemas import UserLogin, UserResponse
from tests.test_lineups import IsolatedLineupCase


class DockerSupportTests(IsolatedLineupCase):
    def setUp(self):
        super().setUp()
        self.root = Path(__file__).parent / ('package-' + uuid4().hex)
        self.root.mkdir()
        (self.root / 'postgres.dump').write_bytes(b'isolated PostgreSQL fixture')
        (self.root / 'mongo.archive.gz').write_bytes(b'isolated MongoDB fixture')
        (self.root / 'sports-media').mkdir()
        (self.root / 'communication-media').mkdir()

    def tearDown(self):
        # This exact newly-created directory is inside the tests workspace.
        if self.root.parent != Path(__file__).parent or not self.root.name.startswith('package-'):
            raise RuntimeError('Unexpected test cleanup path')
        shutil.rmtree(self.root)
        super().tearDown()

    def test_hash_inventory_and_no_overwrite(self):
        manifest = support.finalize(self.root, 'basketCoach_communication')
        self.assertEqual(support.verify_bundle(self.root), manifest)
        with self.assertRaises(RuntimeError): support.finalize(self.root, 'other')
        (self.root / 'postgres.dump').write_bytes(b'changed')
        with self.assertRaisesRegex(RuntimeError, 'checksums'): support.verify_bundle(self.root)

    def test_package_rejects_traversal_and_extra_files(self):
        manifest = support.finalize(self.root, 'communication')
        manifest['files'][0]['path'] = '../other.dump'
        (self.root / 'manifest.json').write_text(json.dumps(manifest), encoding='utf-8')
        with self.assertRaises(RuntimeError): support.verify_bundle(self.root)
        (self.root / 'manifest.json').unlink()
        support.finalize(self.root, 'communication')
        (self.root / 'private.txt').write_text('must not be silently included')
        with self.assertRaises(RuntimeError): support.verify_bundle(self.root)

    def test_incomplete_restore_blocks_startup_and_completed_marker_recovers(self):
        state = self.root / 'state'; state.mkdir()
        (state / 'pending.json').write_text('{"id":"first"}')
        with patch.object(support, 'STATE', state):
            with self.assertRaisesRegex(RuntimeError, 'unfinished'): support.check_pending()
            (state / 'complete.json').write_text('{"id":"different"}')
            with self.assertRaises(RuntimeError): support.check_pending()
            (state / 'complete.json').write_text('{"id":"first"}')
            support.check_pending()
            self.assertFalse((state / 'pending.json').exists())

    def test_anonymization_guard_rejects_local_database_and_regular_installations(self):
        for values in ({'DB_HOST':'127.0.0.1'}, {'DB_HOST':'postgres','INSTALLATION_KIND':'installation'},
                       {'DB_HOST':'postgres','INSTALLATION_KIND':'sanitization','COMPOSE_PROJECT_NAME':'basketcoach'}):
            with patch.dict('os.environ', values):
                with self.assertRaises(RuntimeError): support.assert_sanitization_copy()

    def test_existing_schema_requires_one_known_alembic_revision(self):
        from alembic.util.exc import CommandError
        connection = MagicMock()
        with patch('sqlalchemy.inspect') as inspect, patch('alembic.script.ScriptDirectory.from_config') as scripts:
            inspect.return_value.get_table_names.return_value = ['users']
            with self.assertRaisesRegex(RuntimeError, 'no Alembic revision'):
                support.check_schema(connection, MagicMock())
            inspect.return_value.get_table_names.return_value = ['users', 'alembic_version']
            connection.execute.return_value.scalars.return_value.all.return_value = []
            with self.assertRaisesRegex(RuntimeError, 'exactly one'):
                support.check_schema(connection, MagicMock())
            connection.execute.return_value.scalars.return_value.all.return_value = ['unknown']
            scripts.return_value.get_revision.side_effect = CommandError('Unknown revision')
            with self.assertRaisesRegex(RuntimeError, 'unknown to this code'):
                support.check_schema(connection, MagicMock())
            scripts.return_value.get_revision.side_effect = None
            support.check_schema(connection, MagicMock())

    def test_anonymization_preserves_ids_roles_relations_and_hashes_demo_passwords(self):
        with Session(self.engine) as db:
            before = {user.id: user.role for user in db.scalars(select(User))}
            profiles = [(p.user_id,p.team_id) for p in db.scalars(select(PlayerProfile))]
            credentials = support.anonymize(db)
            after = {user.id: user.role for user in db.scalars(select(User))}
            self.assertEqual(before, after)
            self.assertEqual(profiles, [(p.user_id,p.team_id) for p in db.scalars(select(PlayerProfile))])
            self.assertEqual({a['role'] for a in credentials}, {r.name for r in UserRole})
            for account in credentials:
                user = db.get(User, account['id'])
                self.assertEqual(user.email, account['email'])
                self.assertNotEqual(user.password_hash, account['password'])
                self.assertTrue(password_hash.verify(account['password'], user.password_hash))
                UserLogin(email=account['email'], password=account['password'])
                UserResponse.model_validate(user)
            for user in db.scalars(select(User)):
                self.assertTrue(user.email.endswith('@example.com'))
                self.assertTrue(user.name.startswith('Demo '))

    def public_fixture(self, kind='demo'):
        source = self.root / 'source'
        source.mkdir()
        (source / 'postgres.dump').write_bytes(b'isolated archive')
        (source / 'mongo.archive.gz').write_bytes(b'isolated archive')
        (source / 'DEMO_ACCOUNTS.md').write_text('Fictitious accounts only', encoding='utf-8')
        (source / '.gitignore').write_text('*\n', encoding='utf-8')
        (source / 'sports-media').mkdir()
        (source / 'communication-media').mkdir()
        manifest = support.finalize(source, 'communication', kind)
        manifest['reviewed_at'] = '2026-01-01T00:00:00Z'
        (source / 'manifest.json').write_text(json.dumps(manifest), encoding='utf-8')
        return source

    def test_repository_demo_is_trackable_preserves_empty_trees_and_never_overwrites(self):
        source = self.public_fixture()
        before = (source / 'manifest.json').read_bytes()
        destination = self.root / 'public'
        support.repository_demo(source, destination)
        self.assertFalse((destination / '.gitignore').exists())
        self.assertTrue((destination / 'sports-media/.gitkeep').exists())
        self.assertTrue((destination / 'communication-media/.gitkeep').exists())
        self.assertEqual(support.verify_bundle(destination)['kind'], 'demo')
        self.assertEqual(before, (source / 'manifest.json').read_bytes())
        with self.assertRaisesRegex(RuntimeError, 'new and separate'):
            support.repository_demo(source, destination)

    def test_repository_demo_rejects_private_backups_extra_files_and_large_files(self):
        source = self.public_fixture('backup')
        destination = self.root / 'public'
        with self.assertRaisesRegex(RuntimeError, 'reviewed demo'):
            support.repository_demo(source, destination)
        manifest = json.loads((source / 'manifest.json').read_text())
        manifest['kind'] = 'demo'
        (source / 'manifest.json').write_text(json.dumps(manifest))
        with patch.object(support, 'GITHUB_FILE_LIMIT', 1):
            with self.assertRaisesRegex(RuntimeError, 'GitHub'):
                support.repository_demo(source, destination)
        (source / '.env').write_text('PRIVATE=value')
        manifest['files'] = support.inventory(source)
        (source / 'manifest.json').write_text(json.dumps(manifest))
        with self.assertRaisesRegex(RuntimeError, 'Unexpected file'):
            support.repository_demo(source, destination)
        self.assertFalse(destination.exists())

    def test_public_preset_replaces_free_text_and_preserves_sporting_relationships(self):
        from models import (Team, Match, Training, Exercise, ExerciseCategory, MatchAvailability,
                            MatchAvailabilityStatus, Competition)
        with Session(self.engine) as db:
            exercise = Exercise(name='Private name', description='Private notes', category=ExerciseCategory.SHOOTING,
                                difficulty='Private value', equipment='Private location', created_by=self.coach)
            training = Training(team_id=self.home, created_by=self.coach, title='Private title',
                                description='Private notes', date=datetime.now(timezone.utc), duration=45)
            attendance = MatchAvailability(match_id=self.match_id, team_id=self.home, player_id=self.player,
                                           status=MatchAvailabilityStatus.AVAILABLE, comment='Private medical information')
            db.add_all([exercise, training, attendance]); db.commit()
            ids = (exercise.id, training.id, training.team_id)
            support.anonymize(db, public_content=True)
            self.assertEqual(ids, (exercise.id, training.id, training.team_id))
            self.assertEqual(training.duration, 45)
            self.assertTrue(training.title.startswith('Demo training'))
            self.assertTrue(exercise.name.startswith('Shooting drill'))
            self.assertIn('Receive a pass', exercise.description)
            self.assertEqual(attendance.comment, 'Demo attendance note')
            self.assertEqual(attendance.status, MatchAvailabilityStatus.AVAILABLE)
            self.assertEqual(db.get(Team, self.home).name, 'Demo Team ' + str(self.home))
            self.assertTrue(all(c.name.startswith('Demo competition') for c in db.scalars(select(Competition))))
            self.assertEqual(db.get(Match, self.match_id).home_team_id, self.home)
