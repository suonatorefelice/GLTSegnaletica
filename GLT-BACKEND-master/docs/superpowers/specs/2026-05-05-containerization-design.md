# Containerization Design — GLT Backend

**Date:** 2026-05-05
**Scope:** Dev-only Docker setup (Dockerfile + docker-compose)
**Branch:** containerization

---

## Context

Node.js/Express backend (port 5001) backed by MySQL. Images stored as BLOBs in MySQL via multer memoryStorage — no filesystem volume needed for uploads. No existing Docker configuration.

## Files Produced

```
GLT-BACKEND-master/
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
└── docker/
    └── glt_segnaletica.sql   # copy of the DB init script
```

The existing `.env` (already in `.gitignore`) is read directly by docker-compose at runtime.

## Dockerfile

- Base image: `node:24-alpine` (matches host Node version, minimal footprint)
- Single-stage build (dev-only, no production optimization needed)
- `npm ci --omit=dev` — reproducible install, excludes Jest/Supertest from image
- `EXPOSE 5001` — matches hardcoded port in `server.js`
- Entrypoint: `node server.js`

## docker-compose.yml

Two services:

### `db` (MySQL 8)
- Credentials injected from `.env` (`DB_PASSWORD`, `DB_NAME`)
- Named volume `db_data` for persistence across restarts (`down -v` to wipe)
- Init script mounted at `/docker-entrypoint-initdb.d/init.sql` — runs automatically on first boot (empty volume)
- Healthcheck: `mysqladmin ping` every 5s, up to 10 retries

### `app` (Node.js backend)
- Built from local Dockerfile
- Port `5001:5001` exposed to host
- `env_file: .env` for all secrets
- `environment.DB_HOST: db` overrides `localhost` from `.env` with Docker service name
- `depends_on: db: condition: service_healthy` — app starts only after MySQL is healthy

## .dockerignore

Excludes: `node_modules`, `.env`, `.git`, `tests`, `*.md`, `docker`

## Decision Log

| Decision | Reason |
|---|---|
| Healthcheck over simple `depends_on` | MySQL takes ~5s to initialize; without healthcheck Node.js crashes on first connection attempt |
| `node:24-alpine` | Matches host version, Alpine reduces image size |
| `--omit=dev` | Jest/Supertest not needed at runtime |
| Named volume for MySQL | Data persists across `down/up` cycles without manual re-import |
| `DB_HOST` override in compose | `.env` has `localhost` for local dev without Docker; compose overrides it to `db` service name |
