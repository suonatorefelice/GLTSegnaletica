# CI/CD Pipeline Design — GLT Segnaletica

**Data:** 2026-05-06  
**Branch:** `github-actions`  
**Autore:** brainstorming session con Claude Code

---

## 1. Obiettivo

Creare un workflow GitHub Actions unificato (`ci-cd.yml`) che implementi una pipeline sequenziale con gate di qualità reali: test → analysis → container security → DAST → docker push.

Il Docker push avviene **solo** se tutta la pipeline è verde.

---

## 2. Trigger

```yaml
on:
  push:
    branches: [github-actions]
  pull_request:
    branches: [analysis-tool]
```

---

## 3. Architettura job chain

```
[test]
   └─→ [sonarcloud]
   └─→ [semgrep]     ──┐
   └─→ [snyk]        ──┼─→ [docker-build]
   └─→ [gitguardian] ──┘        └─→ [trivy]
                                 └─→ [zap]
                                       └─→ (trivy + zap) → [docker-push]
```

Tutti i job SAST/SCA (`sonarcloud`, `semgrep`, `snyk`, `gitguardian`) girano in parallelo dopo `test`. Il job `docker-build` aspetta che tutti e quattro siano verdi.

---

## 4. Secrets richiesti

| Secret | Job |
|---|---|
| `SONAR_TOKEN` | sonarcloud |
| `SEMGREP_APP_TOKEN` | semgrep |
| `SNYK_TOKEN` | snyk |
| `GITGUARDIAN_API_KEY` | gitguardian |
| `DOCKERHUB_USERNAME` | docker-push |
| `DOCKERHUB_TOKEN` | docker-push |

---

## 5. Dettaglio job

### 5.1 `test`

- Runner: `ubuntu-latest`
- Service container: `mysql:8` con healthcheck su `mysqladmin ping`
- Steps:
  1. checkout
  2. `setup-node@v5` + cache `GLT-BACKEND-master/package-lock.json`
  3. `npm ci` in `GLT-BACKEND-master/`
  4. Carica schema: `mysql -h 127.0.0.1 < docker/glt_segnaletica.sql`
  5. `npm test -- --coverage --coverageReporters=lcov`
  6. Upload artifact `coverage/lcov.info`
- Env: `DB_HOST=127.0.0.1`, `DB_USER=root`, `DB_PASSWORD=testpassword`, `DB_NAME=glt_segnaletica`, `JWT_SECRET=test-secret`
- **Gate:** pipeline bloccata se un test fallisce

### 5.2 `sonarcloud` (`needs: [test]`)

- Checkout con `fetch-depth: 0`
- Download artifact `lcov.info`
- `SonarSource/sonarqube-scan-action@v6`
- Usa `sonar-project.properties` in root

### 5.3 `semgrep` (`needs: [test]`)

- `pip install semgrep`
- Regole: `p/nodejs`, `p/owasp-top-ten`, `p/jwt`, `p/sql-injection`
- Output SARIF uploadato come artifact

### 5.4 `snyk` (`needs: [test]`)

- `npm ci` + `snyk/actions/node@master`
- `--severity-threshold=high`
- Job fail su HIGH/CRITICAL

### 5.5 `gitguardian` (`needs: [test]`)

- Checkout con `fetch-depth: 0`
- `GitGuardian/ggshield-action@v1`

### 5.6 `docker-build` (`needs: [sonarcloud, semgrep, snyk, gitguardian]`)

- Fix `.dockerignore` typo: `clnode_modules` → `node_modules`
- `docker build -t glt-backend:${{ github.sha }} ./GLT-BACKEND-master`
- `docker save | gzip > image.tar.gz`
- Upload artifact `image.tar.gz` (retention: 1 giorno)

### 5.7 `trivy` (`needs: [docker-build]`)

- Download artifact + `docker load`
- `aquasecurity/trivy-action@master`
- Severity: `CRITICAL,HIGH` con `--ignore-unfixed`
- Output SARIF uploadato come artifact
- **Gate:** job fail se trovate vuln con fix disponibile

### 5.8 `zap` (`needs: [docker-build]`)

- Download artifact + `docker load`
- Crea `.env` temporaneo con credenziali di test
- `docker-compose up -d` (backend + MySQL)
- Health wait: `curl --retry 15 --retry-delay 3 http://localhost:5001/` (endpoint `GET /` esistente in `app.js:94`)
- `zaproxy/action-full-scan@v0.12.0` — target `http://localhost:5001`
- `fail_action: false` — finding registrati ma non bloccanti (falsi positivi attesi in CI)
- Report HTML/JSON uploadato come artifact
- `docker-compose down` in `always()` post-step

### 5.9 `docker-push` (`needs: [trivy, zap]`)

- `docker/login-action@v3` con `DOCKERHUB_USERNAME` + `DOCKERHUB_TOKEN`
- Download artifact + `docker load`
- Tag:
  - `${{ secrets.DOCKERHUB_USERNAME }}/glt-backend:${{ github.sha }}` — sempre
  - `${{ secrets.DOCKERHUB_USERNAME }}/glt-backend:latest` — solo su `push` (non PR)
- `docker push` entrambi i tag

---

## 6. File prodotti

| File | Azione |
|---|---|
| `.github/workflows/ci-cd.yml` | Creato (nuovo workflow) |
| `GLT-BACKEND-master/.dockerignore` | Fix typo `clnode_modules` → `node_modules` |

Il file `security.yml` esistente **rimane invariato** — la nuova pipeline non lo sostituisce.

---

## 7. Note implementative

- L'artifact `image.tar.gz` è condiviso tra `trivy`, `zap` e `docker-push` per evitare rebuild
- ZAP usa `docker-compose.yml` esistente con override env per credenziali di test
- `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: true` applicato a tutti i job per coerenza con `security.yml`
