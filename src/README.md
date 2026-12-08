# BasketCoach - installation and execution

BasketCoach is a basketball management application for administrators, coaches, players and fans, with training, Gemini proposals, competitions, statistics, lineups, friendships and chat.

## 1. Required software

**Recommended (Windows):** Docker Desktop running Linux containers, Docker Compose, PowerShell 5.1 or newer, and a web browser. Internet access is needed for the initial build. With Docker, you do not need to install Python, Node.js, PostgreSQL or MongoDB on the host.

**Optional, without Docker:** Python 3.14, Node.js 24 LTS/npm, PostgreSQL 18 and MongoDB Community. Docker is the tested delivery method.

## 2. Services that must be started

Docker Compose starts all seven services and an initialization/migration job:

| Service | Purpose | Container / local development port |
| --- | --- | --- |
| `postgres` | Users and sporting data | 5432 |
| `mongodb` | Conversations, messages and notifications | 27017 |
| `sportsService` | FastAPI sporting API and JWT authentication | 8001 |
| `aiTrainingService` | FastAPI and Gemini generation | 8002 |
| `communicationService` | Fastify chat, media and WebSockets | 3001 |
| `apiGateway` | Fastify HTTP/WebSocket routing | 3000 |
| `frontend` | React/TypeScript client served by Nginx | 8080; Vite uses 5173 locally |

Only port **8080** is published in the normal Docker setup. Keep local microservices stopped when using Docker to avoid confusion between installations.

## 3. Dependencies to install

**With Docker:** no separate installation commands are required. Dockerfiles install Python dependencies from `requirements.lock`, Node.js dependencies from `package-lock.json`, and compile React.

**Without Docker:** run these commands in each component directory:

```powershell
# In sportsService, then in aiTrainingService:
python -m pip install -r requirements.lock

# In apiGateway, communicationService and frontend:
npm ci
```

Both Python services also provide `requirements.txt`. Each Node.js component provides `package.json` and `package-lock.json`; `npm ci` installs the locked versions. On PowerShell, use `npm.cmd` if execution policy blocks `npm`.

## 4. How to start the backend services

### Recommended: Docker with the bundled demo

Download/clone the repository, open Docker Desktop, and run these commands from the **repository root** on a fresh installation:

```powershell
cd src
powershell -NoProfile -ExecutionPolicy Bypass -File .\docker\scripts\New-Environment.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\docker\scripts\Restore-Package.ps1 -Package .\demo
docker compose up -d --build --wait
```

This generates private configuration, restores the demo, applies pending migrations and starts the backend **and web client**. Restore before the first full startup; existing databases are never overwritten. The demo contains fictitious identities/text and existing sporting records. Private media is excluded; uploads can be tested using new files.

For subsequent starts, run only `docker compose up -d --wait` from `src/`. Keep the same `.env` and Compose project name to reuse existing data.

```powershell
docker compose ps          # Check service health
docker compose logs -f     # View logs
docker compose down        # Stop; preserve data
```

Do not use `docker compose down -v`: it can delete database/media volumes. If Windows blocks a script, review it and add `-ExecutionPolicy Bypass` to that PowerShell invocation. For startup failures, inspect `docker compose logs migration` and the affected service; do not remove import markers or overwrite data.

### Optional: backend without Docker

Start PostgreSQL and MongoDB, create empty application databases, configure the service `.env` files in section 7, and install dependencies as above. From `sportsService`, initialize the empty database with `python -m alembic upgrade head`. Review/back up existing databases before applying migrations.

Run each service in its own terminal, using these directories relative to `src/`:

| Directory | Command |
| --- | --- |
| `sportsService` | `python -m uvicorn main:app --reload --host 127.0.0.1 --port 8001` |
| `aiTrainingService` | `python -m uvicorn main:app --reload --host 127.0.0.1 --port 8002` |
| `communicationService` | `npm start` |
| `apiGateway` | `npm start` |

## 5. How to access the web client

**Docker:** open **http://localhost:8080**. Log in using the ADMIN, COACH, PLAYER or FAN credentials in [`demo/DEMO_ACCOUNTS.md`](demo/DEMO_ACCOUNTS.md). No Vite command is needed.

**Without Docker:** in `src/frontend`, run `npm run dev`, then visit **http://localhost:5173**. Vite forwards `/api` and WebSockets to the Gateway on port 3000.

To test chat, use two separate browser sessions, log in with two accounts, establish a friendship and exchange messages/files. Sports features are available through the role-specific navigation.

## 6. How to access and test the APIs

| API | Docker URL | Without Docker |
| --- | --- | --- |
| Sports Swagger | http://localhost:8080/api/sports/docs | http://localhost:8001/docs |
| Sports OpenAPI | http://localhost:8080/api/sports/openapi.json | http://localhost:8001/openapi.json |
| Communication health | http://localhost:8080/api/communication/health | http://localhost:3001/health |

In Swagger:

1. Execute `POST /users/login` with a demo email/password.
2. Copy `access_token`, click **Authorize**, and paste the token without the `Bearer` prefix.
3. Execute `GET /users/me`, then test endpoints allowed for that role. Protected requests use `Authorization: Bearer <token>`.

The Gateway exposes sports routes under `/api/sports` and communication routes under `/api/communication`. communicationService has no Swagger UI; use the frontend or an HTTP/WebSocket client. A simple check is `curl.exe http://localhost:8080/api/communication/health`.

AI generation uses `POST /api/sports/ai/generate` with a coach's JWT. Direct AI generation/internal notification endpoints are not exposed through the Gateway. Local AI Swagger is at http://localhost:8002/docs; its `/generate` endpoint requires the internal service secret, not a JWT.

## 7. Environment variables and external services

**Docker:** `New-Environment.ps1` creates `src/.env` from `.env.example` with fresh passwords/secrets. Do not copy the author's `.env` or publish it. Demo login passwords are separate from infrastructure credentials.

| Variables | Purpose |
| --- | --- |
| `COMPOSE_PROJECT_NAME` | Persistent installation/volume namespace |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | PostgreSQL configuration |
| `MONGODB_DB_NAME`, `MONGO_ROOT_USER`, `MONGO_ROOT_PASSWORD`, `MONGO_APP_USER`, `MONGO_APP_PASSWORD` | MongoDB configuration |
| `JWT_SECRET_KEY` | JWT signing key used by sportsService |
| `AI_INTERNAL_SECRET` | Shared sports-to-AI secret |
| `NOTIFICATIONS_INTERNAL_SECRET` | Different sports-to-communication secret |
| `SPORTS_SERVICE_URL`, `AI_TRAINING_SERVICE_URL`, `COMMUNICATION_SERVICE_URL` | Internal URLs; keep generated Docker service names |
| `FRONTEND_BIND`, `FRONTEND_PORT`, `CORS_ORIGINS` | Browser access and origins; default localhost:8080 |
| `SPORTS_MEDIA_ROOT`, `COMMUNICATION_MEDIA_ROOT` | Keep `/app/uploads` with the supplied volume mounts |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini key/model for new AI generation |

**Gemini is the only external application service.** For this evaluation, use the model below and obtain the API key privately from the author. Set both variables in your generated `src/.env`:

```env
GEMINI_API_KEY=REPLACE_WITH_THE_KEY_PROVIDED_PRIVATELY
GEMINI_MODEL=gemini-3.5-flash-lite
```

Then apply the configuration with `docker compose up -d aiTrainingService`. The frontend never receives this key. Without a valid key/model, the rest of the application and saved exercises/trainings work; new AI generation reports a configuration error.

**API-key delivery:** the author can share the private `docker/packages/GEMINI_TEACHER.env` file directly with the evaluator. It contains only the two Gemini settings and is excluded from Git. Never publish this file or the real API key.

**Without Docker**, configure these private files before starting services:

- `sportsService/.env`: `DB_HOST=127.0.0.1`, `DB_PORT=5432`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET_KEY`, both internal secrets, `AI_TRAINING_SERVICE_URL=http://127.0.0.1:8002`, `COMMUNICATION_SERVICE_URL=http://127.0.0.1:3001`.
- `aiTrainingService/.env`: `GEMINI_API_KEY`, `GEMINI_MODEL`, and the matching `AI_INTERNAL_SECRET`.
- `communicationService/.env`: `MONGODB_URI`, `MONGODB_DB_NAME`, `SPORTS_SERVICE_URL=http://127.0.0.1:8001`, and the matching `NOTIFICATIONS_INTERNAL_SECRET`. Default port: 3001; CORS permits Vite on 5173.

## Additional checks and data tools

- `docker/scripts/Check-Installation.ps1` verifies database counts, migration revision and HTTP connectivity.
- `Export-Package.ps1`, `New-DemoPackage.ps1`, `Publish-DemoPackage.ps1` and `Restore-Package.ps1` handle backups and reviewed demo copies. Existing outputs/data are not overwritten. The included `demo/` is ready to restore; evaluators do not need to regenerate it.
- From the relevant component directory: sports tests `python -m unittest discover -s tests -t .`; AI tests `python -m unittest discover -s tests`; frontend/communication tests `npm test`; frontend build `npm run build`. Database/browser integration suites are opt-in and use isolated test environments.
