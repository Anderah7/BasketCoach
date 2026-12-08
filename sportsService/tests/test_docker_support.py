"""Package/sanitization safety tests; temporary files and SQLite fixtures only."""
import json
from pathlib import Path
import shutil
from unittest.mock import MagicMock, patch
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

import docker_support as support
from models import User, UserRole, PlayerProfile, MatchLineupPlayer
from security import password_hash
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
