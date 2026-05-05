# Containerization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aggiungere Dockerfile + docker-compose per avviare il backend GLT (Node.js + MySQL) con un singolo `docker compose up`.

**Architecture:** Un Dockerfile single-stage basato su `node:24-alpine` per il backend. Un `docker-compose.yml` con due servizi (`db` MySQL 8 e `app` Node.js) dove l'app parte solo quando MySQL è healthy (healthcheck con `mysqladmin ping`). Lo schema DB viene inizializzato automaticamente al primo avvio tramite uno script SQL montato in `/docker-entrypoint-initdb.d/`.

**Tech Stack:** Docker, Docker Compose v2, Node.js 24 Alpine, MySQL 8.

---

## File Map

| File | Azione | Responsabilità |
|---|---|---|
| `.dockerignore` | Crea | Esclude file inutili dal build context |
| `Dockerfile` | Crea | Immagine Node.js per il backend |
| `docker/glt_segnaletica.sql` | Copia | Schema + seed data per MySQL |
| `docker-compose.yml` | Crea | Orchestrazione dei due servizi |

---

## Task 1: Crea `.dockerignore`

**Files:**
- Create: `.dockerignore`

- [ ] **Step 1: Crea il file**

Contenuto esatto da scrivere in `.dockerignore` nella root del progetto:

```
node_modules
.env
.git
tests
*.md
docker
```

- [ ] **Step 2: Verifica**

```bash
cat .dockerignore
```

Output atteso: le 6 righe sopra.

- [ ] **Step 3: Commit**

```bash
git add .dockerignore
git commit -m "chore: aggiungi .dockerignore per build context Docker"
```

---

## Task 2: Crea `Dockerfile`

**Files:**
- Create: `Dockerfile`

- [ ] **Step 1: Crea il file**

Contenuto esatto da scrivere in `Dockerfile` nella root del progetto:

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 5001
CMD ["node", "server.js"]
```

- [ ] **Step 2: Verifica build locale**

```bash
docker build -t glt-backend:test .
```

Output atteso: build termina con `Successfully built <id>` o `naming to docker.io/library/glt-backend:test`. Nessun errore.

- [ ] **Step 3: Verifica che node_modules non sia incluso nell'immagine**

```bash
docker run --rm glt-backend:test ls node_modules | head -5
```

Output atteso: lista di moduli installati da `npm ci` dentro il container (bcrypt, cors, dotenv, ecc.) — conferma che sono stati installati dentro il container e non copiati dall'host.

- [ ] **Step 4: Cleanup immagine di test**

```bash
docker rmi glt-backend:test
```

- [ ] **Step 5: Commit**

```bash
git add Dockerfile
git commit -m "chore: aggiungi Dockerfile single-stage node:24-alpine"
```

---

## Task 3: Copia lo script SQL

**Files:**
- Create: `docker/glt_segnaletica.sql`

- [ ] **Step 1: Crea la cartella e copia il file**

Lo script SQL si trova in `../glt_segnaletica.sql` (una cartella sopra rispetto alla root del progetto).

```bash
mkdir -p docker
cp ../glt_segnaletica.sql docker/glt_segnaletica.sql
```

- [ ] **Step 2: Verifica**

```bash
head -5 docker/glt_segnaletica.sql
```

Output atteso:
```
-- GLT Segnaletica — Schema e dati di test
-- Database: glt_segnaletica
-- Credenziali test:
--   Responsabile : mcoordinati / Password1!
--   Caposquadra  : csquadra    / Password1!
```

- [ ] **Step 3: Commit**

```bash
git add docker/glt_segnaletica.sql
git commit -m "chore: aggiungi script SQL init per container MySQL"
```

---

## Task 4: Crea `docker-compose.yml`

**Files:**
- Create: `docker-compose.yml`

- [ ] **Step 1: Verifica che il `.env` abbia le variabili necessarie**

```bash
grep -E "^(DB_PASSWORD|DB_NAME|DB_USER|JWT_SECRET)" .env
```

Output atteso: almeno queste righe presenti (valori possono variare):
```
DB_PASSWORD=...
DB_NAME=glt_segnaletica
DB_USER=root
JWT_SECRET=...
```

Se mancano, aggiungile al `.env` prima di procedere.

- [ ] **Step 2: Crea il file**

Contenuto esatto da scrivere in `docker-compose.yml` nella root del progetto:

```yaml
services:
  db:
    image: mysql:8
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_PASSWORD}
      MYSQL_DATABASE: ${DB_NAME}
    volumes:
      - db_data:/var/lib/mysql
      - ./docker/glt_segnaletica.sql:/docker-entrypoint-initdb.d/init.sql:ro
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-u", "root", "-p${DB_PASSWORD}"]
      interval: 5s
      timeout: 5s
      retries: 10

  app:
    build: .
    ports:
      - "5001:5001"
    env_file: .env
    environment:
      DB_HOST: db
    depends_on:
      db:
        condition: service_healthy

volumes:
  db_data:
```

- [ ] **Step 3: Commit**

```bash
git add docker-compose.yml
git commit -m "chore: aggiungi docker-compose.yml con healthcheck MySQL"
```

---

## Task 5: Smoke test end-to-end

**Files:** nessuno — solo verifica.

- [ ] **Step 1: Avvia lo stack**

```bash
docker compose up --build
```

Attendi che compaiano entrambi questi log (in ordine):
1. `db` → `mysqld: ready for connections`
2. `app` → `Server in ascolto sulla porta 5001`
3. `app` → `Connesso al database MySQL (pool)`

Se `app` parte prima che `db` sia healthy, docker-compose blocca automaticamente grazie al `depends_on: condition: service_healthy`.

- [ ] **Step 2: Verifica health del servizio db**

In un altro terminale:

```bash
docker compose ps
```

Output atteso: entrambi i servizi in stato `running`, `db` con `(healthy)`.

- [ ] **Step 3: Verifica risposta HTTP dell'app**

```bash
curl -s http://localhost:5001/
```

Output atteso:
```
Server è attivo e funzionante!
```

- [ ] **Step 4: Verifica connessione al DB — endpoint login**

```bash
curl -s -X POST http://localhost:5001/api/login \
  -H "Content-Type: application/json" \
  -d '{"nome_utente":"mcoordinati","password":"Password1!"}'
```

Output atteso: risposta JSON con `token` (non un errore 500 o connection refused).

- [ ] **Step 5: Ferma lo stack**

```bash
docker compose down
```

I dati MySQL persistono nel volume `db_data`. Per cancellare tutto (reset completo):

```bash
docker compose down -v
```

- [ ] **Step 6: Commit finale**

```bash
git add .
git commit -m "chore: containerizzazione completata - Dockerfile + docker-compose + SQL init"
```

---

## Riferimenti rapidi

| Comando | Descrizione |
|---|---|
| `docker compose up --build` | Avvia lo stack (rebuild immagine app) |
| `docker compose up` | Avvia lo stack (senza rebuild) |
| `docker compose down` | Ferma lo stack, mantiene i dati |
| `docker compose down -v` | Ferma lo stack e cancella il volume MySQL |
| `docker compose logs app` | Logs del backend |
| `docker compose logs db` | Logs di MySQL |
