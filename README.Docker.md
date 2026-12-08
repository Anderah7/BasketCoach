# BasketCoach with Docker — evaluator and delivery guide

Each installation has its own PostgreSQL, MongoDB and uploaded files. There is no shared server or cloud database. Only the frontend is published, at **http://localhost:8080** by default. Local development commands outside Docker still work unchanged.

## 1. Requirements

- Docker Desktop, running **Linux containers**, with Docker Compose available (`docker compose version`).
- Windows PowerShell 5.1 or newer for the provided preparation/backup scripts.
- Internet access for the first image/dependency download. Gemini additionally requires the evaluator's own enabled API key/model.
- Allow several GB of disk space for images, databases and backups. Test on a machine capable of running PostgreSQL 18 and MongoDB 9.

Run all commands below from the repository root. Paths containing spaces must be quoted. If Windows blocks downloaded scripts, review them first and use `powershell -NoProfile -ExecutionPolicy Bypass -File <script> ...` for that invocation; no permanent execution-policy change is required.

## 2. First launch with the delivered demonstration package

The author supplies a **reviewed demo folder** containing `manifest.json`, `postgres.dump`, `mongo.archive.gz`, `sports-media`, `communication-media`, and `DEMO_ACCOUNTS.md`. Do not substitute the author's raw private backup.

```powershell
powershell -NoProfile -File .\docker\scripts\New-Environment.ps1
powershell -NoProfile -File .\docker\scripts\Restore-Package.ps1 -Package .\docker\packages\demo
docker compose up -d --build
docker compose ps
```

Open:

- Application: **http://localhost:8080**.
- Sports Swagger: **http://localhost:8080/api/sports/docs**.
- Sports OpenAPI: **http://localhost:8080/api/sports/openapi.json**.
- Communication health: **http://localhost:8080/api/communication/health**.

Use the fictitious ADMIN, COACH, PLAYER and FAN credentials in the package's **DEMO_ACCOUNTS.md**. For Swagger, log in through `/users/login`, copy `access_token`, and paste only the token into Authorize.

**Restore before the first full `compose up`.** Import is an explicit, one-command first-installation operation. This intentionally uses the safe explicit-initialization option: PostgreSQL, MongoDB and two filesystem volumes cannot share one atomic transaction. There is no hidden import every time the application starts.

The restore script starts the databases itself. It checks package hashes, empty database/media destinations, restores data and MongoDB indexes, validates referenced media, checks the restored Alembic revision, applies only pending migrations and finally marks completion. On success you can run the standard `docker compose up -d --build` command.

If the exact package was already imported, rerunning the script is a no-op, preserving the evaluator's later edits. Importing another package over existing data is rejected.

## 3. Empty installation without a demo

```powershell
powershell -NoProfile -File .\docker\scripts\New-Environment.ps1
docker compose up -d --build
```

The migration container initializes a genuinely empty PostgreSQL database. No fake sports data or accounts are inserted automatically. Register accounts through the UI. To create an administrator, register a normal account, find its ID through `/users/me`, and explicitly run:

```powershell
docker compose exec sportsService python promote_admin.py --user-id 123
```

Public registration still cannot create ADMIN directly. Infrastructure setup does not change application permissions.

## 4. Environment configuration

`.env.example` contains only Docker settings/placeholders. `New-Environment.ps1` creates an ignored root `.env` with fresh, independent random infrastructure secrets. It refuses to overwrite an existing file. **Do not copy the existing per-service development `.env` files into it.** They remain available for local development and are excluded from images.

| Variables | Meaning |
| --- | --- |
| `COMPOSE_PROJECT_NAME` | Installation/volume namespace; keep stable for an existing installation |
| `FRONTEND_BIND`, `FRONTEND_PORT` | Default `127.0.0.1:8080`, the only published endpoint |
| `CORS_ORIGINS` | Browser origins for HTTP/WebSockets; update when changing the frontend port/hostname |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | New Docker PostgreSQL database/credentials |
| `MONGODB_DB_NAME` | Application database; may differ from the exported source name |
| `MONGO_ROOT_USER`, `MONGO_ROOT_PASSWORD` | MongoDB initialization/backup administration |
| `MONGO_APP_USER`, `MONGO_APP_PASSWORD` | Dedicated read/write application user, scoped to the communication database |
| `JWT_SECRET_KEY` | New JWT signing key, never a user's token |
| `AI_INTERNAL_SECRET` | sportsService → aiTrainingService secret |
| `NOTIFICATIONS_INTERNAL_SECRET` | Separate sportsService → communicationService secret |
| `SPORTS_SERVICE_URL` | `http://sportsService:8001` |
| `AI_TRAINING_SERVICE_URL` | `http://aiTrainingService:8002` |
| `COMMUNICATION_SERVICE_URL` | `http://communicationService:3001` |
| `SPORTS_MEDIA_ROOT`, `COMMUNICATION_MEDIA_ROOT` | Container media roots, normally `/app/uploads`; keep defaults for initialized volumes |
| `MAX_IMAGE_SIZE_MB`, `MAX_VIDEO_SIZE_MB` | Communication upload limits, initially 10 / 50 MB |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional Gemini settings for this installation |
| `INSTALLATION_KIND` | Normally `installation`; special isolated demo-copy projects use `sanitization` |

The generator's MongoDB passwords are URL-safe. If replacing them manually, the application URI requires URL-safe values. Keep the two internal secrets different and at least 32 characters. Do not regenerate `.env` for existing volumes: changing environment credentials does not change passwords already stored in the database.

To select another port while keeping CORS consistent:

```powershell
powershell -NoProfile -File .\docker\scripts\New-Environment.ps1 -Port 8085
```

For Gemini, set the evaluator's own `GEMINI_API_KEY` and a model identifier enabled in their project. See the [official Gemini API-key instructions](https://ai.google.dev/gemini-api/docs/api-key). Then recreate the AI service:

```powershell
docker compose up -d aiTrainingService
```

Without a key/model, the AI container remains healthy; generation returns an explicit configuration error. Other application features remain usable. The frontend calls `/api/sports/ai/generate` with the coach's JWT; it never receives Gemini or internal secrets. The Gateway does not expose `/generate` directly.

## 5. Architecture and persistence

```text
Browser → localhost:8080 → frontend/Nginx
                              ↓ /api (HTTP, multipart, Range, WebSocket)
                           apiGateway:3000
                         /                  \
               sportsService:8001     communicationService:3001
                  ↓       ↔ HTTP auth/events        ↓
              postgres:5432                    mongodb:27017
                  ↓ internal HTTP
             aiTrainingService:8002 → Gemini (optional)
```

The private `backend` network contains databases and services. Nginx/Gateway also share `edge`; only the AI service additionally receives outbound access through `egress`. Databases and microservices have no published ports in the default configuration.

Healthchecks verify database readiness and service health. The sports application waits for the migration job; communication waits for MongoDB and sports; Gateway/Nginx wait for their upstreams. Notification outbox retries retain their existing behavior.

| Volume | Persisted content |
| --- | --- |
| `postgres_data` | PostgreSQL data; mounted at `/var/lib/postgresql` with PostgreSQL 18's versioned `PGDATA` |
| `mongodb_data`, `mongodb_config` | MongoDB storage/configuration |
| `sports_uploads` | Profile photos and exercise/training files |
| `communication_uploads` | Chat attachments and upload-recovery staging |
| `installation_state` | Durable pending/completed import markers |

Volumes are prefixed with the Compose project name. Data and uploads survive restarts, `down`, image rebuilding and code updates. Uploaded files are **not** bundled into application images or served publicly as a static uploads directory. Existing authenticated media endpoints remain in charge.

Application processes run as non-root (Python/Node UID 1000, Nginx's nginx user). Media volume directories are initialized with compatible ownership. Standard official database entrypoints manage their own database-process users.

Nginx forwards `/api` without an IP baked into React. It supports WebSocket upgrades, preserves authentication/Range headers, streams multipart uploads and allows the existing sports multi-file upload sizes. Swagger uses Uvicorn's `/api/sports` root path. Nginx access logs omit query strings; existing ticket authentication stays in the first WebSocket frame.

Official images are pinned by version **and digest**: Python 3.14.10, Node 24.23.0, Nginx 1.30.8, PostgreSQL 18.7 and MongoDB 9.0.8. Versions/tags are drawn from the [official image definitions](https://github.com/docker-library/official-images/tree/master/library). Python Docker locks include transitive dependencies; `pip check` runs during the build. Node uses the existing package locks with `npm ci`; React uses a multi-stage build and Nginx serves only `dist`.

## 6. Author: export the current Windows data

**This is an explicit manual operation. No script is invoked automatically against Windows databases.**

1. Stop the local application writers: sportsService, communicationService and any other process changing their data/files. Leave Windows PostgreSQL/MongoDB running. Wait for in-flight uploads to finish.
2. Generate the separate root Docker `.env` if not already present.
3. Export to a new directory:

```powershell
powershell -NoProfile -File .\docker\scripts\Export-Package.ps1 `
  -OutputDirectory .\docker\packages\private-source `
  -WritersStopped
```

The script reads connection settings from `sportsService/.env` and `communicationService/.env`, supports their configured media roots and connects to the explicitly local databases using `host.docker.internal`. It runs `pg_dump` and `mongodump` in official tool containers; neither utility needs to be on Windows PATH. Originals are only read. Existing backup folders are never overwritten.

The PostgreSQL custom archive includes every table, sequence, enum and `alembic_version`, including all sports/auth/social/outbox data. MongoDB exports the whole application database, preserving BSON data and index metadata. Both uploads trees are copied without changing original files. No infrastructure credentials or absolute source paths are written to the manifest. Binary archives are written directly to bind-mounted files, not piped through PowerShell text redirection.

Each package has SHA-256/size inventory checks. An export that fails is not finalized and cannot be restored as a valid package. Package folders contain their own ignore file; normal output paths are also ignored by Git. **A private raw backup contains original user data and password hashes: do not hand it to the professor.**

MongoDB/Windows firewalls must allow the tool container to reach the local service. If localhost-only binding prevents that, review Docker Desktop host connectivity; do not make a database publicly accessible or disable authentication. Actual export from this machine's private databases is intentionally left for the author to perform.

## 7. Author: prepare the separate demonstration copy

```powershell
powershell -NoProfile -File .\docker\scripts\New-DemoPackage.ps1 `
  -SourcePackage .\docker\packages\private-source `
  -OutputDirectory .\docker\packages\demo-candidate
```

This creates an isolated `basketcoach-sanitize-<random>` Compose installation with fresh infrastructure secrets and volumes, imports the raw backup into it, runs pending migrations, anonymizes **that copy only**, and exports a new logical package. It does not change original Windows databases, original files or another Docker installation.

Default privacy behavior:

- Existing user IDs, roles and relationships are kept. Names, emails and usernames become fictitious.
- All copied password hashes are replaced. Four representative accounts receive newly generated known passwords, written to `DEMO_ACCOUNTS.md`. Hashing reuses sportsService's existing Argon2 helper; plaintext passwords are never stored in PostgreSQL.
- Original birth dates/height/weight and evaluations/training notes are cleared/replaced. Team invitation codes are regenerated. Match-lineup cached names are anonymized too.
- Conversation/message/notification IDs, participants, timestamps and references are preserved. Private message text/captions become demo placeholders; cached personal fields are removed.
- Original media are omitted by default: sports media metadata is removed in the copy; chat attachments become TEXT placeholder messages with the same IDs. Files are removed only from the copy's volumes.
- Unexpected MongoDB collections cause a stop for manual review, rather than silently exporting unknown private content.

To retain only files that you have already reviewed, explicitly add `-IncludeReviewedMedia`. To omit all chats add `-OmitChat`; to exclude selected conversations add `-ExcludeConversationIds id1,id2`. Referenced retained media keep their keys and correspondence; unreferenced copied files are discarded. No original file is modified.

The copy's generated `.env` path is printed and remains under ignored `docker/.tmp`. Its volumes are retained after the script stops its containers. You can reopen that isolated copy for inspection using its environment/project name and the chosen preview port (18090 by default).

**Manual review is still required:** exercise/training descriptions, team/competition names, match locations and other free-form sports text can contain personal details. Explicitly retained photos/videos must be reviewed. Make any required edits in the isolated copy and re-export to a new candidate directory. The script does not claim semantic anonymization of arbitrary prose.

Once reviewed:

```powershell
powershell -NoProfile -File .\docker\scripts\Publish-DemoPackage.ps1 `
  -Package .\docker\packages\demo-candidate -Reviewed
```

Only an anonymized candidate with intact hashes and demo credentials can be marked `demo`. Deliver that finalized folder (or a ZIP containing it), the repository and this guide. Do not deliver root/per-service `.env`, private-source backups, sanitization volumes or `docker/.tmp`.

## 8. Backup an installed Docker instance

Stop its application writers, keeping the databases running:

```powershell
docker compose stop frontend apiGateway sportsService communicationService
powershell -NoProfile -File .\docker\scripts\Export-Package.ps1 `
  -FromDocker -WritersStopped -OutputDirectory .\docker\packages\backup-001
docker compose up -d
```

This is a portable logical backup of both database volumes and the media contents, not a version-dependent copy of raw database storage. MongoDB uses a short-lived protected configuration file for sensitive tool options, following its [database-tools guidance](https://www.mongodb.com/docs/database-tools/mongodump/#std-option-mongodump.--config). Temporary credentials are not included in the package.

To restore a private backup onto a **new empty Docker installation**, use `Restore-Package.ps1 -Package <folder> -AllowPrivateBackup`. Do not pass that option for the professor's reviewed demo.

## 9. Restore on another PC / recover safely

Copy the repository and completed package, generate a fresh `.env`, run the restore command before the first full start, then `docker compose up -d --build`. IDs and file keys remain coherent; MongoDB namespaces are remapped if the new database name differs. No pgAdmin/Compass is needed.

PostgreSQL restore uses `--single-transaction --exit-on-error --no-owner --no-acl`; it never drops existing objects. MongoDB restore uses `--stopOnError`, restores indexes and never uses `--drop`. Existing tables without a recognized Alembic revision are rejected instead of stamped/recreated. A recognized older revision upgrades forward; an up-to-date restored schema is not recreated.

If a restore fails, the durable pending marker blocks the migration/application dependency chain. It is not marked complete. Inspect the error and retain the failed volumes for diagnosis. **Do not remove the marker and start a partially restored app.** The safe fresh retry is another project/environment, preserving the failed installation:

```powershell
powershell -NoProfile -File .\docker\scripts\New-Environment.ps1 `
  -EnvFile .env.retry -ProjectName basketcoach-retry -Port 8081
powershell -NoProfile -File .\docker\scripts\Restore-Package.ps1 `
  -EnvFile .env.retry -ProjectName basketcoach-retry -Package .\docker\packages\demo
docker compose --env-file .env.retry -p basketcoach-retry up -d --build
```

The same approach applies if you accidentally started an empty installation before importing. New project names mean new volumes; do not rename a project expecting it to reuse old volumes. Keep the original `.env` and a verified package when moving an existing installation.

## 10. Normal commands

```powershell
docker compose up -d --build             # Start/build
docker compose down                     # Stop; KEEP all named volumes
docker compose ps                       # Status/health
docker compose logs -f                  # Logs
docker compose logs -f migration        # Initialization/migration diagnosis
docker compose run --rm migration        # Safely check/apply pending Docker migrations
docker compose up -d --build frontend    # Rebuild one service
docker compose up -d --build sportsService
powershell -NoProfile -File .\docker\scripts\Check-Installation.ps1
```

After updating code, take a backup, keep `.env` and the project name, then run `docker compose up -d --build`. The migration job runs against the existing Docker database; volumes are not recreated. Review migrations before updating data you need to preserve.

**`docker compose down -v` can delete database, media and installation-state volumes and their data. It is not the normal stop/update command.** The provided preparation scripts never use it automatically.

`Check-Installation.ps1` prints Alembic revision, PostgreSQL user/match counts, MongoDB collection counts and HTTP checks. It does not print passwords, JWTs or individual private records. Avoid publishing unrestricted `docker compose config` output because interpolation includes secrets; use `docker compose config --quiet` to validate configuration.

Optional localhost diagnostics:

```powershell
docker compose -f compose.yaml -f compose.dev.yaml up -d --build
```

This publishes sports Swagger at `http://localhost:18001/docs`, AI Swagger at `http://localhost:18002/docs`, communication on 13001 and Gateway on 13000, bound only to localhost. The override uses direct sports Swagger/root path instead of the default proxied Swagger path. Database ports remain unpublished; AI `/generate` still requires its internal secret. Use the default Compose for the evaluator's normal single-entry installation.

## 11. Troubleshooting

- **Cannot connect to Docker:** open Docker Desktop, select Linux containers and wait for its engine.
- **Missing environment variables:** run `New-Environment.ps1`; inspect `.env.example` for names. Never use your JWT as an internal secret.
- **Port occupied:** generate a configuration with `-Port <free-port>` or update both `FRONTEND_PORT` and `CORS_ORIGINS` before recreating services.
- **Migration/import service failed:** inspect its logs. Unknown/missing Alembic metadata is intentionally not guessed. Keep the original backup; use a new empty project for recovery.
- **MongoDB authentication fails after changing `.env`:** stored database users retain their original passwords. Restore the matching environment or move a verified backup to a new installation; restarting with different credentials does not rotate them.
- **WebSocket rejected:** use the frontend URL matching `CORS_ORIGINS`; do not put JWT/tickets in the WebSocket URL. Nginx and Gateway already forward upgrades.
- **Images/videos unavailable:** keep the database and corresponding media volumes together; do not restore only the database. Import checks reject missing/changed referenced files.
- **Gemini unavailable:** set a valid key and model for this installation; check AI logs. Independent sports/chat functionality remains available.
- **Local Windows export cannot connect:** confirm the local DBs remain running and reachable from Docker Desktop. Do not change their bind/auth settings blindly. No real-data export was run automatically.
- **Private candidate is rejected on the evaluator's PC:** review and publish it first; do not bypass the restriction with an original private backup.

## 12. Files and executed checks

Created: five service Dockerfiles and `.dockerignore` files; Python `requirements.lock` files; `compose.yaml`, `compose.dev.yaml`, `.env.example`, `.gitattributes`; `frontend/nginx.conf`; `docker/mongo-init.js`; `docker/tools/mongo.sh`, `mongo-config.js`; PowerShell scripts under `docker/scripts`; container-only `sportsService/docker_support.py`, `communicationService/docker_support.js`; their isolated unit tests; `docker/tests/smoke.py`, `verify_restore.py`; this guide. Updated `.gitignore`, root README and the communication test command. Domain models, API permissions and local connection configuration files are unchanged.

Actually executed with **fictitious data only**, in distinct `basketcoach-docker-test*` / `basketcoach-sanitize-*` installations:

- All five image builds, TypeScript/Vite build inside Docker, dependency checks and seven-service healthy startup.
- Nginx frontend, proxied Swagger, JWT login for all four roles and representative permission checks.
- Teams, exercises, manual training/assignments/progress, official competition/season/match/results, standings, saved/match lineups, attendance and individual statistics.
- Internal friendship notifications, MongoDB conversations/messages, ticket-authenticated WebSockets through Nginx/Gateway, real-time text delivery, multipart images/video transport and authenticated downloads with HTTP Range.
- Portable export/restore of the fictitious PostgreSQL, MongoDB/indexes and media; same-package reimport preserving a later edit; preservation after `down`/`up` without removing volumes.
- Separate anonymized demo preparation, four valid login credentials, retained reviewed fixture files and database-name remapping on a fresh evaluator-style installation.
- Failure of a deliberately invalid archive and blocked application migration/startup with an unfinished-import marker.
- Known older Alembic revision `f2b57c9d0134` upgrading to the current head in an isolated PostgreSQL.
- Six Python operational-tool tests; 26 Node checks passed (three pre-existing local-mongod integration cases were skipped; real chat/media/notification integration was exercised by the Docker smoke test); PowerShell parsing.
- Default demo preparation omitting copied media and preserving chat references with placeholder content.

**Not executed:** exporting/restoring the author's real Windows data, preparing the definitive delivery package, a paid/quota-consuming Gemini generation, exhaustive UI testing in every browser, actual video decoding (the automated video fixture checks transport/Range), ARM-host execution or a physical second computer. Those final checks and private-content review remain with the author/evaluator. Automated test artifacts and generated infrastructure environments are ignored under `docker/.tmp` and must not be delivered.
