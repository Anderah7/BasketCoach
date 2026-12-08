"""Container-only installation tools. No database/file export runs on import."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import secrets
import shutil
import sys
from urllib.request import urlopen
from uuid import uuid4

STATE = Path('/installation')
COMM_MEDIA = Path('/communication-uploads')
GITHUB_FILE_LIMIT = 100 * 1024 * 1024


def fail(message):
    raise RuntimeError(message)


def digest(path):
    result = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            result.update(chunk)
    return result.hexdigest()


def inventory(root):
    result = []
    for path in sorted(root.rglob('*')):
        if path.is_symlink():
            fail('Symbolic links are not allowed in a portable package')
        if path.is_file() and path != root / 'manifest.json':
            result.append({'path': path.relative_to(root).as_posix(), 'size': path.stat().st_size, 'sha256': digest(path)})
    return result


def verify_bundle(root):
    root = Path(root).resolve()
    manifest = json.loads((root / 'manifest.json').read_text(encoding='utf-8-sig'))
    if manifest.get('format') != 1 or manifest.get('kind') not in ('backup', 'demo-candidate', 'demo'):
        fail('Unsupported or unfinished package')
    if not isinstance(manifest.get('id'), str) or len(manifest['id']) != 32:
        fail('Invalid package identifier')
    for entry in manifest.get('files', []):
        relative = entry.get('path', '')
        path = (root / relative).resolve()
        if not relative or '\\' in relative or Path(relative).is_absolute() or not path.is_relative_to(root):
            fail('Invalid package-relative path')
    if manifest.get('files') != inventory(root):
        fail('Package files, sizes or SHA-256 checksums do not match the manifest')
    for name in ('postgres.dump', 'mongo.archive.gz'):
        if not (root / name).is_file() or (root / name).stat().st_size == 0:
            fail('Missing or empty database archive: ' + name)
    database = manifest.get('mongo_database', '')
    if not database or not all(c.isascii() and (c.isalnum() or c == '_') for c in database):
        fail('Invalid source MongoDB database name')
    return manifest


def finalize(root, database, kind='backup'):
    root = Path(root)
    if (root / 'manifest.json').exists():
        fail('A finalized package will never be overwritten')
    manifest = {'format': 1, 'id': uuid4().hex, 'kind': kind,
                'created_at': datetime.now(timezone.utc).isoformat(),
                'mongo_database': database, 'files': inventory(root)}
    (root / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    verify_bundle(root)
    return manifest


def repository_demo(root, destination):
    """Prepare a reviewed public package, preserving empty media trees in Git."""
    root = Path(root).resolve()
    destination = Path(destination).resolve()
    manifest = verify_bundle(root)
    if manifest['kind'] != 'demo' or not manifest.get('reviewed_at'):
        fail('Only an explicitly reviewed demo can be included in the repository')
    if destination.exists() or destination.is_relative_to(root) or root.is_relative_to(destination):
        fail('Repository demo destination must be new and separate from the source')
    required = {'postgres.dump', 'mongo.archive.gz', 'DEMO_ACCOUNTS.md'}
    names = {entry['path'] for entry in manifest['files']}
    if not required.issubset(names):
        fail('The repository demo needs database archives and fictitious login credentials')
    for entry in manifest['files']:
        relative = Path(entry['path'])
        media_file = (len(relative.parts) == 2 and relative.parts[0] in ('sports-media', 'communication-media')
                      and (relative.name == '.gitkeep' or all(c in '0123456789abcdef.' for c in relative.stem)
                           and relative.suffix.lower() in ('', '.jpg', '.jpeg', '.png', '.webp', '.mp4', '.webm')))
        if entry['path'] not in required | {'.gitignore'} and not media_file:
            fail('Unexpected file in repository demo; no secrets or extra files are allowed')
        if entry['size'] > GITHUB_FILE_LIMIT:
            fail('A demo file exceeds GitHub regular Git limits; reduce the reviewed media/package first')
    destination.mkdir(parents=True)
    for entry in manifest['files']:
        if entry['path'] == '.gitignore':
            continue  # Private exports deliberately ignore themselves; public demo must be trackable.
        target = destination / entry['path']
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / entry['path'], target)
    for name in ('sports-media', 'communication-media'):
        directory = destination / name
        directory.mkdir(exist_ok=True)
        if not any(directory.iterdir()):
            (directory / '.gitkeep').write_bytes(b'')
    published = finalize(destination, manifest['mongo_database'], 'demo')
    published['reviewed_at'] = manifest['reviewed_at']
    (destination / 'manifest.json').write_text(json.dumps(published, indent=2) + '\n', encoding='utf-8')
    verify_bundle(destination)


def atomic_json(path, value):
    temporary = path.with_suffix('.tmp')
    with temporary.open('w', encoding='utf-8') as stream:
        json.dump(value, stream)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, path)


def check_pending():
    pending = STATE / 'pending.json'
    complete = STATE / 'complete.json'
    if pending.exists():
        # A crash after writing completion but before unlinking the pending file
        # is harmless: completion is written only after all validations succeed.
        if complete.exists() and json.loads(complete.read_text())['id'] == json.loads(pending.read_text())['id']:
            pending.unlink()
        else:
            fail('An import is unfinished. Application startup is blocked. Inspect restore logs; do not overwrite existing data. Use a new Compose project for a fresh retry.')


def check_schema(connection, config):
    from sqlalchemy import inspect, text
    from alembic.script import ScriptDirectory
    from alembic.util.exc import CommandError
    tables = set(inspect(connection).get_table_names(schema='public'))
    if not tables:
        return
    if 'alembic_version' not in tables:
        fail('Existing tables have no Alembic revision. Refusing to recreate or stamp them automatically.')
    revisions = connection.execute(text('SELECT version_num FROM alembic_version')).scalars().all()
    if len(revisions) != 1:
        fail('Expected exactly one known Alembic revision for an existing database')
    scripts = ScriptDirectory.from_config(config)
    try:
        revision = scripts.get_revision(revisions[0])
    except CommandError:
        fail('The restored Alembic revision is unknown to this code; use the matching code version before migrating')
    if revision is None:
        fail('The restored Alembic revision is unknown to this code')


def migrate(*, during_restore=False):
    from alembic import command
    from alembic.config import Config
    from database import engine
    if os.getenv('DB_HOST') != 'postgres':
        fail('Container migration tools only target the Compose postgres service')
    if not during_restore:
        check_pending()
    config = Config(str(Path(__file__).with_name('alembic.ini')))
    with engine.connect() as connection:
        check_schema(connection, config)
    command.upgrade(config, 'head')


def media_roots():
    from media_store import media_root
    return {'sports-media': media_root(), 'communication-media': COMM_MEDIA}


def begin_restore(root, allow_private=False):
    from sqlalchemy import inspect
    from database import engine
    manifest = verify_bundle(root)
    if manifest['kind'] != 'demo' and not allow_private:
        fail('Only reviewed demo packages can be installed without --allow-private')
    complete = STATE / 'complete.json'
    if complete.exists():
        if json.loads(complete.read_text())['id'] == manifest['id']:
            print('This package was already imported. Existing data is untouched.')
            return 10
        fail('This installation already imported a different package; no data will be overwritten')
    check_pending()
    if os.getenv('DB_HOST') != 'postgres':
        fail('Restore tools only target the Compose postgres service')
    with engine.connect() as connection:
        if inspect(connection).get_table_names(schema='public'):
            fail('PostgreSQL is not empty. Restore before the first full compose up, or use a new Compose project.')
    for directory in media_roots().values():
        if directory.exists() and any(directory.iterdir()):
            fail('Media volume is not empty; refusing to overwrite files')
    STATE.mkdir(parents=True, exist_ok=True)
    with (STATE / 'pending.json').open('x', encoding='utf-8') as stream:
        json.dump({'id': manifest['id'], 'started_at': datetime.now(timezone.utc).isoformat()}, stream)
    return 0


def restore_media(root):
    manifest = verify_bundle(root)
    pending = json.loads((STATE / 'pending.json').read_text())
    if pending['id'] != manifest['id']:
        fail('Different package than the pending restore')
    for name, destination in media_roots().items():
        source = Path(root) / name
        if not source.is_dir():
            fail('Missing media directory: ' + name)
        if destination.exists() and any(destination.iterdir()):
            fail('Restore media destination is not empty')
        destination.mkdir(parents=True, exist_ok=True)
        shutil.copytree(source, destination, dirs_exist_ok=True)


def validate_sports_media(db=None):
    from sqlalchemy import select
    from sqlalchemy.orm import Session
    from database import engine
    from models import MediaAsset
    from media_store import media_path
    with Session(engine) if db is None else _borrow(db) as session:
        for media in session.scalars(select(MediaAsset)):
            path = media_path(media.storage_key)
            if not path.is_file() or path.is_symlink() or path.stat().st_size != media.size_bytes:
                fail('Missing/invalid sports media for asset ' + str(media.id))


class _borrow:
    def __init__(self, value): self.value = value
    def __enter__(self): return self.value
    def __exit__(self, *_): return False


def complete_restore(root):
    manifest = verify_bundle(root)
    pending = json.loads((STATE / 'pending.json').read_text())
    if pending['id'] != manifest['id']:
        fail('Restore package changed')
    migrate(during_restore=True)
    validate_sports_media()
    atomic_json(STATE / 'complete.json', {'id': manifest['id'], 'completed_at': datetime.now(timezone.utc).isoformat()})
    (STATE / 'pending.json').unlink()


def copy_media(root):
    root = Path(root)
    for name, source in media_roots().items():
        target = root / name
        if target.exists():
            fail('Media export target already exists')
        if source.exists():
            if any(p.is_symlink() or p.suffix == '.part' or (p.is_file() and '.pending' in p.relative_to(source).parts) for p in source.rglob('*')):
                fail('Stop writers and finish pending uploads before exporting')
            shutil.copytree(source, target)
        else:
            target.mkdir(parents=True)


def assert_sanitization_copy():
    if (os.getenv('DB_HOST') != 'postgres' or os.getenv('INSTALLATION_KIND') != 'sanitization'
        or not os.getenv('COMPOSE_PROJECT_NAME', '').startswith('basketcoach-sanitize-')
        or not (STATE / 'complete.json').exists()):
        fail('Anonymization is restricted to a restored, isolated basketcoach-sanitize-* Compose copy')


def anonymize(db, *, keep_media=False, public_content=False):
    """Only called after the CLI's isolated-copy guard; injectable for unit tests."""
    from sqlalchemy import delete, select
    from models import User, UserRole, PlayerProfile, MediaAsset, ExerciseProgress, MatchAvailability
    from security import password_hash
    users = list(db.scalars(select(User).order_by(User.id)))
    # Free unique values before assigning stable demo identities.
    for user in users:
        user.username = None
        user.email = 'pending_' + uuid4().hex + '@example.com'
    db.flush()
    for user in users:
        user.name = 'Demo User ' + str(user.id)
        user.username = 'demo_' + str(user.id)
        user.email = user.username + '@example.com'
        user.password_hash = password_hash.hash(secrets.token_urlsafe(32))
    for profile in db.scalars(select(PlayerProfile)):
        profile.birth_date = None
        profile.height_cm = None
        profile.weight_kg = None
        profile.strengths = 'Demo assessment' if profile.strengths else None
        profile.weaknesses = 'Demo assessment' if profile.weaknesses else None
    from models import Team
    for team in db.scalars(select(Team).where(Team.invitation_code.is_not(None))):
        team.invitation_code = secrets.token_urlsafe(16)
    for progress in db.scalars(select(ExerciseProgress).where(ExerciseProgress.notes.is_not(None))):
        progress.notes = 'Demo training note'
    for availability in db.scalars(select(MatchAvailability).where(MatchAvailability.comment.is_not(None))):
        availability.comment = 'Demo attendance note'
    if public_content:
        if keep_media:
            fail('The public-content preset excludes private media')
        public_sporting_text(db)
    accounts = []
    for role in UserRole:
        candidates = [u for u in users if u.role == role]
        if role == UserRole.COACH:
            candidates.sort(key=lambda u: len(u.coached_teams), reverse=True)
        elif role == UserRole.PLAYER:
            candidates.sort(key=lambda u: bool(u.player_profile and u.player_profile.team_id), reverse=True)
        if candidates:
            user = candidates[0]
        else:
            user = User(name='Demo ' + role.name, email=uuid4().hex + '@example.com', role=role,
                        password_hash=password_hash.hash(secrets.token_urlsafe(32)), is_active=True)
            db.add(user); db.flush()
            user.username = 'demo_' + str(user.id)
            user.email = user.username + '@example.com'
            if role == UserRole.PLAYER:
                db.add(PlayerProfile(user_id=user.id))
        user.is_active = True
        password = secrets.token_urlsafe(15)
        user.password_hash = password_hash.hash(password)
        accounts.append({'role': role.name, 'id': user.id, 'email': user.email, 'username': user.username, 'password': password})
    if not keep_media:
        db.execute(delete(MediaAsset))
    db.commit()
    return accounts


def public_sporting_text(db):
    """Replace all free sporting text in the isolated copy intended for public Git."""
    from sqlalchemy import inspect, select
    from models import (Base, Team, Training, Exercise, Competition, Season, Match, Lineup,
                        LineupPlayer, MatchLineupPlayer, PlayerPosition)
    from notification_outbox import NotificationOutbox
    if set(inspect(db.connection()).get_table_names()) - set(Base.metadata.tables) - {'alembic_version'}:
        fail('Unknown PostgreSQL tables require review before preparing a public demo')
    teams = list(db.scalars(select(Team)))
    for team in teams:
        team.name = 'pending_' + uuid4().hex
    db.flush()
    for team in teams:
        team.name = 'Demo Team ' + str(team.id)
        team.category = 'Senior' if team.category else None
    for training in db.scalars(select(Training)):
        training.title = 'Demo training ' + str(training.id)
        training.description = 'Basketball practice with the ordered drills listed below.'
    instructions = {
        'Shooting': 'Receive a pass, square your feet and shoot. Rotate passer, shooter and rebounder after each attempt.',
        'Defense': 'Work in pairs. Mirror the ball handler with defensive slides, staying balanced and avoiding contact.',
        'Physical': 'Alternate short court sprints with controlled recovery walks. Maintain proper running technique.',
        'Ball handling': 'Dribble through cones using alternating hands. Keep your eyes up and change direction at each cone.',
        'Passing': 'Move in pairs down the court using chest and bounce passes. Catch under control before returning the pass.',
        'Rebounding': 'Box out a partner after a shot, secure the rebound with two hands and make an outlet pass.',
        'Tactics': 'Play a controlled five-player half-court sequence. Practise spacing, cuts and passing before shooting.',
    }
    for exercise in db.scalars(select(Exercise)):
        category = exercise.category.value if exercise.category else 'Basketball'
        exercise.name = category + ' drill ' + str(exercise.id)
        exercise.description = instructions.get(category, 'Practise controlled passing, movement and shooting in small groups.')
        exercise.difficulty = 'Intermediate' if exercise.difficulty else None
        exercise.equipment = 'Basketballs, cones and a hoop.' if exercise.equipment else None
    for competition in db.scalars(select(Competition)):
        competition.name = 'Demo competition ' + str(competition.id)
        competition.category = 'Senior' if competition.category else None
        competition.description = 'Fictional competition for evaluating BasketCoach.'
    for season in db.scalars(select(Season)):
        season.name = 'Demo season ' + str(season.id)
    for match in db.scalars(select(Match)):
        match.location = 'Demo sports hall' if match.location else None
    for lineup in db.scalars(select(Lineup)):
        lineup.name = 'Demo lineup ' + str(lineup.id)
        lineup.description = 'Five-player basketball lineup for demonstration.'
    for entry in db.scalars(select(LineupPlayer)):
        if entry.court_position not in {'PG', 'SG', 'SF', 'PF', 'C'}:
            entry.court_position = None
    for entry in db.scalars(select(MatchLineupPlayer)):
        entry.player_name = 'Demo User ' + str(entry.player_id)
        if entry.player_position not in {p.value for p in PlayerPosition}:
            entry.player_position = None
    for event in db.scalars(select(NotificationOutbox)):
        payload = event.payload
        kind = payload.get('type')
        request_id = payload.get('friend_request_id')
        actor_id, recipient_id = payload.get('actor_id'), payload.get('recipient_id')
        if (kind not in {'FRIEND_REQUEST', 'FRIEND_ACCEPTED'}
            or any(type(value) is not int or value <= 0 for value in (request_id, actor_id, recipient_id))
            or event.event_id != f'friend-request:{request_id}:{kind}'):
            fail('Unexpected notification outbox data requires review before public export')
        occurred = datetime.fromisoformat(payload['occurred_at'])
        event.payload = {'event_id': event.event_id, 'type': kind, 'friend_request_id': request_id,
                         'actor_id': actor_id, 'recipient_id': recipient_id, 'occurred_at': occurred.isoformat()}


def clean_sports_media(keep_media):
    from sqlalchemy import select
    from sqlalchemy.orm import Session
    from database import engine
    from models import MediaAsset, MatchLineupPlayer
    from media_store import media_root
    # Match snapshots can contain original names, independently of User.name.
    with Session(engine) as db:
        for entry in db.scalars(select(MatchLineupPlayer)):
            entry.player_name = 'Demo User ' + str(entry.player_id)
        allowed = set(db.scalars(select(MediaAsset.storage_key))) if keep_media else set()
        db.commit()
    root = media_root()
    for path in root.rglob('*'):
        if path.is_file() and path.relative_to(root).as_posix() not in allowed:
            path.unlink()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['migrate','health','verify','finalize','begin','restore-media','complete','copy-media','sanitize','validate-media','repository-demo'])
    parser.add_argument('--package', default='/bundle')
    parser.add_argument('--mongo-database')
    parser.add_argument('--kind', default='backup')
    parser.add_argument('--allow-private', action='store_true')
    parser.add_argument('--keep-media', action='store_true')
    parser.add_argument('--public-content', action='store_true')
    parser.add_argument('--output')
    args = parser.parse_args()
    if args.action == 'migrate': migrate()
    elif args.action == 'health':
        from database import engine
        from sqlalchemy import text
        with engine.connect() as connection: connection.execute(text('SELECT 1'))
        urlopen('http://127.0.0.1:8001/pruebas', timeout=4).close()
    elif args.action == 'verify': print(json.dumps(verify_bundle(args.package)))
    elif args.action == 'finalize': finalize(args.package, args.mongo_database, args.kind)
    elif args.action == 'begin': return begin_restore(args.package, args.allow_private)
    elif args.action == 'restore-media': restore_media(args.package)
    elif args.action == 'complete': complete_restore(args.package)
    elif args.action == 'copy-media': copy_media(args.package)
    elif args.action == 'validate-media': validate_sports_media()
    elif args.action == 'repository-demo':
        if not args.output: fail('Specify a new repository demo destination')
        repository_demo(args.package, args.output)
    elif args.action == 'sanitize':
        from sqlalchemy.orm import Session
        from database import engine
        assert_sanitization_copy()
        with Session(engine) as db: accounts = anonymize(db, keep_media=args.keep_media, public_content=args.public_content)
        clean_sports_media(args.keep_media)
        output = Path(args.package) / 'DEMO_ACCOUNTS.md'
        if output.exists(): fail('Refusing to overwrite demonstration credentials')
        lines = ['# BasketCoach demo accounts', '', 'Fictional application credentials only. Infrastructure secrets are separate.', '',
                 '| Role | Email | Username | Password |', '| --- | --- | --- | --- |']
        lines += ['| {role} | {email} | {username} | {password} |'.format(**account) for account in accounts]
        output.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as exc:
        # Operational errors are explicit, without printing connection passwords.
        print('Installation tool failed: ' + (str(exc) if isinstance(exc, RuntimeError) else type(exc).__name__), file=sys.stderr)
        sys.exit(1)
