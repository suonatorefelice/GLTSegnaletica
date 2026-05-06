# CI/CD Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Creare `.github/workflows/ci-cd.yml` con pipeline sequenziale test → SAST/SCA → docker-build → trivy → ZAP → docker-push su Docker Hub.

**Architecture:** Pipeline a catena con `needs`: il job `test` (Jest + MySQL service) sblocca quattro job paralleli di analisi (SonarCloud, Semgrep, Snyk, GitGuardian); tutti e quattro devono passare prima di `docker-build`; da lì `trivy` e `zap` girano in parallelo; solo se entrambi passano scatta `docker-push`. L'immagine Docker viene buildata una sola volta e condivisa come artifact tarball tra `trivy`, `zap` e `docker-push`.

**Tech Stack:** GitHub Actions, Jest + MySQL 8 service container, SonarCloud, Semgrep, Snyk, GitGuardian, Docker (save/load artifact), Trivy, OWASP ZAP, Docker Hub

---

## File map

| File | Azione |
|---|---|
| `GLT-BACKEND-master/.dockerignore` | Modifica — fix typo `clnode_modules` → `node_modules` |
| `.github/workflows/ci-cd.yml` | Crea — workflow completo |

---

## Task 1: Fix `.dockerignore` typo

**File:** `GLT-BACKEND-master/.dockerignore`

- [ ] **Step 1: Apri il file e correggi la riga 1**

Sostituisci `clnode_modules` con `node_modules`:

```
node_modules
.env*
.git
tests
*.md
docker
docs
.claude
*.log
npm-debug.log*
.DS_Store
```

- [ ] **Step 2: Verifica che il file sia corretto**

```bash
cat GLT-BACKEND-master/.dockerignore
```

Expected output — prima riga deve essere `node_modules`, non `clnode_modules`.

- [ ] **Step 3: Commit**

```bash
git add GLT-BACKEND-master/.dockerignore
git commit -m "fix: correggi typo clnode_modules → node_modules in .dockerignore"
```

---

## Task 2: Skeleton workflow + job `test`

**File:** `.github/workflows/ci-cd.yml` (crea)

Crea il file con l'header del workflow e il primo job (`test`). Il file a questo punto è un workflow valido e autonomo.

- [ ] **Step 1: Crea `.github/workflows/ci-cd.yml`**

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [github-actions]
  pull_request:
    branches: [analysis-tool]

env:
  FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: true
  IMAGE_NAME: glt-backend

jobs:
  test:
    name: Jest Tests
    runs-on: ubuntu-latest
    services:
      mysql:
        image: mysql:8
        env:
          MYSQL_ROOT_PASSWORD: testpassword
          MYSQL_DATABASE: glt_segnaletica
        ports:
          - 3306:3306
        options: >-
          --health-cmd="mysqladmin ping -h 127.0.0.1 -u root -ptestpassword --silent"
          --health-interval=5s
          --health-timeout=5s
          --health-retries=10
    steps:
      - uses: actions/checkout@v5

      - uses: actions/setup-node@v5
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: GLT-BACKEND-master/package-lock.json

      - name: Install dependencies
        working-directory: GLT-BACKEND-master
        run: npm ci

      - name: Load database schema
        run: |
          mysql -h 127.0.0.1 -u root -ptestpassword glt_segnaletica \
            < GLT-BACKEND-master/docker/glt_segnaletica.sql

      - name: Run tests with coverage
        working-directory: GLT-BACKEND-master
        run: npx jest --testPathPattern=tests/ --forceExit --coverage --coverageReporters=lcov
        env:
          CI: true
          DB_HOST: 127.0.0.1
          DB_USER: root
          DB_PASSWORD: testpassword
          DB_NAME: glt_segnaletica
          JWT_SECRET: test-secret-ci

      - name: Upload coverage report
        uses: actions/upload-artifact@v4
        with:
          name: coverage-lcov
          path: GLT-BACKEND-master/coverage/lcov.info
          retention-days: 1
```

- [ ] **Step 2: Valida la sintassi YAML**

```bash
pip install yamllint 2>/dev/null; yamllint .github/workflows/ci-cd.yml
```

Expected: nessun errore (solo eventuali warning su line-length).

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci-cd.yml
git commit -m "ci: aggiungi workflow ci-cd.yml con job test (Jest + MySQL)"
```

---

## Task 3: Aggiungi job di analisi paralleli

**File:** `.github/workflows/ci-cd.yml` (modifica — aggiungi dopo il job `test`)

Tutti e quattro i job dipendono da `needs: [test]` e girano in parallelo.

- [ ] **Step 1: Aggiungi i quattro job di analisi in fondo al file**

```yaml
  sonarcloud:
    name: SonarCloud
    needs: [test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0

      - name: Download coverage report
        uses: actions/download-artifact@v4
        with:
          name: coverage-lcov
          path: GLT-BACKEND-master/coverage/

      - uses: SonarSource/sonarqube-scan-action@v6
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}

  semgrep:
    name: Semgrep SAST
    needs: [test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - name: Semgrep Scan
        run: |
          pip install semgrep
          semgrep --config p/nodejs --config p/owasp-top-ten \
            --config p/jwt --config p/sql-injection \
            --sarif --output semgrep-results.sarif . || true
        env:
          SEMGREP_APP_TOKEN: ${{ secrets.SEMGREP_APP_TOKEN }}

      - name: Upload Semgrep results
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: semgrep-sarif
          path: semgrep-results.sarif
          retention-days: 7

  snyk:
    name: Snyk Dependency Check
    needs: [test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - uses: actions/setup-node@v5
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: GLT-BACKEND-master/package-lock.json

      - name: Install dependencies
        working-directory: GLT-BACKEND-master
        run: npm ci

      - name: Snyk test
        uses: snyk/actions/node@master
        with:
          args: --severity-threshold=high --file=GLT-BACKEND-master/package.json
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}

  gitguardian:
    name: GitGuardian Secret Scan
    needs: [test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0

      - name: GitGuardian Scan
        uses: GitGuardian/ggshield-action@v1
        env:
          GITHUB_PUSH_BEFORE_SHA: ${{ github.event.before }}
          GITHUB_PUSH_BASE_SHA: ${{ github.event.base }}
          GITHUB_DEFAULT_BRANCH: ${{ github.event.repository.default_branch }}
          GITGUARDIAN_API_KEY: ${{ secrets.GITGUARDIAN_API_KEY }}
```

- [ ] **Step 2: Valida YAML**

```bash
yamllint .github/workflows/ci-cd.yml
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci-cd.yml
git commit -m "ci: aggiungi job sonarcloud, semgrep, snyk, gitguardian (needs: test)"
```

---

## Task 4: Aggiungi job `docker-build`

**File:** `.github/workflows/ci-cd.yml` (modifica — aggiungi dopo i job di analisi)

Il job parte solo quando tutti e quattro i job di analisi sono verdi.

- [ ] **Step 1: Aggiungi job `docker-build` in fondo al file**

```yaml
  docker-build:
    name: Docker Build
    needs: [sonarcloud, semgrep, snyk, gitguardian]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - name: Build Docker image
        run: |
          docker build \
            -t ${{ env.IMAGE_NAME }}:${{ github.sha }} \
            ./GLT-BACKEND-master

      - name: Save Docker image as artifact
        run: |
          docker save ${{ env.IMAGE_NAME }}:${{ github.sha }} \
            | gzip > image.tar.gz

      - name: Upload Docker image
        uses: actions/upload-artifact@v4
        with:
          name: docker-image
          path: image.tar.gz
          retention-days: 1
```

- [ ] **Step 2: Valida YAML**

```bash
yamllint .github/workflows/ci-cd.yml
```

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci-cd.yml
git commit -m "ci: aggiungi job docker-build con artifact save (needs: tutti analysis)"
```

---

## Task 5: Aggiungi job `trivy`

**File:** `.github/workflows/ci-cd.yml` (modifica — aggiungi dopo `docker-build`)

Scansiona l'immagine per vulnerabilità CRITICAL e HIGH con fix disponibile.

- [ ] **Step 1: Aggiungi job `trivy` in fondo al file**

```yaml
  trivy:
    name: Trivy Container Scan
    needs: [docker-build]
    runs-on: ubuntu-latest
    steps:
      - name: Download Docker image
        uses: actions/download-artifact@v4
        with:
          name: docker-image

      - name: Load Docker image
        run: docker load < image.tar.gz

      - name: Trivy scan
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: ${{ env.IMAGE_NAME }}:${{ github.sha }}
          format: sarif
          output: trivy-results.sarif
          severity: CRITICAL,HIGH
          ignore-unfixed: true
          exit-code: '1'

      - name: Upload Trivy results
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: trivy-sarif
          path: trivy-results.sarif
          retention-days: 7
```

- [ ] **Step 2: Valida YAML**

```bash
yamllint .github/workflows/ci-cd.yml
```

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci-cd.yml
git commit -m "ci: aggiungi job trivy (CRITICAL/HIGH, ignore-unfixed)"
```

---

## Task 6: Aggiungi job `zap`

**File:** `.github/workflows/ci-cd.yml` (modifica — aggiungi dopo `trivy`)

Avvia il backend con MySQL via Docker direttamente (senza docker-compose, per usare l'immagine pre-buildata), poi lancia ZAP full scan.

- [ ] **Step 1: Aggiungi job `zap` in fondo al file**

```yaml
  zap:
    name: OWASP ZAP DAST
    needs: [docker-build]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - name: Download Docker image
        uses: actions/download-artifact@v4
        with:
          name: docker-image

      - name: Load Docker image
        run: docker load < image.tar.gz

      - name: Create Docker network
        run: docker network create ci-net

      - name: Start MySQL
        run: |
          docker run -d --name mysql-ci --network ci-net \
            -e MYSQL_ROOT_PASSWORD=testpassword \
            -e MYSQL_DATABASE=glt_segnaletica \
            mysql:8

      - name: Wait for MySQL
        run: |
          for i in $(seq 1 20); do
            if docker exec mysql-ci mysqladmin ping \
              -h 127.0.0.1 -u root -ptestpassword --silent 2>/dev/null; then
              echo "MySQL ready after $i attempts"
              break
            fi
            if [ "$i" -eq 20 ]; then echo "MySQL did not start in time" && exit 1; fi
            echo "Waiting for MySQL ($i/20)..."
            sleep 3
          done

      - name: Load database schema
        run: |
          docker exec -i mysql-ci mysql -u root -ptestpassword glt_segnaletica \
            < GLT-BACKEND-master/docker/glt_segnaletica.sql

      - name: Start backend
        run: |
          docker run -d --name glt-app --network ci-net \
            -e DB_HOST=mysql-ci \
            -e DB_USER=root \
            -e DB_PASSWORD=testpassword \
            -e DB_NAME=glt_segnaletica \
            -e JWT_SECRET=test-secret-ci \
            -p 5001:5001 \
            ${{ env.IMAGE_NAME }}:${{ github.sha }}

      - name: Wait for backend
        run: |
          for i in $(seq 1 15); do
            if curl -sf http://localhost:5001/; then
              echo "Backend ready after $i attempts"
              break
            fi
            echo "Waiting ($i/15)..."
            sleep 3
          done

      - name: OWASP ZAP Full Scan
        uses: zaproxy/action-full-scan@v0.12.0
        with:
          target: http://localhost:5001
          fail_action: false
          artifact_name: zap-report

      - name: Stop containers
        if: always()
        run: |
          docker stop glt-app mysql-ci || true
          docker rm glt-app mysql-ci || true
          docker network rm ci-net || true
```

- [ ] **Step 2: Valida YAML**

```bash
yamllint .github/workflows/ci-cd.yml
```

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci-cd.yml
git commit -m "ci: aggiungi job zap (OWASP full scan su backend + MySQL via docker run)"
```

---

## Task 7: Aggiungi job `docker-push` + validazione finale

**File:** `.github/workflows/ci-cd.yml` (modifica — aggiungi in fondo)

Push a Docker Hub solo se trivy e zap passano. Tag `latest` solo su `push` (non su PR).

- [ ] **Step 1: Aggiungi job `docker-push` in fondo al file**

```yaml
  docker-push:
    name: Docker Push to Docker Hub
    needs: [trivy, zap]
    runs-on: ubuntu-latest
    steps:
      - name: Download Docker image
        uses: actions/download-artifact@v4
        with:
          name: docker-image

      - name: Load Docker image
        run: docker load < image.tar.gz

      - name: Login to Docker Hub
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKERHUB_USERNAME }}
          password: ${{ secrets.DOCKERHUB_TOKEN }}

      - name: Push image with SHA tag
        run: |
          docker tag ${{ env.IMAGE_NAME }}:${{ github.sha }} \
            ${{ secrets.DOCKERHUB_USERNAME }}/${{ env.IMAGE_NAME }}:${{ github.sha }}
          docker push \
            ${{ secrets.DOCKERHUB_USERNAME }}/${{ env.IMAGE_NAME }}:${{ github.sha }}

      - name: Push latest tag
        if: github.event_name == 'push'
        run: |
          docker tag ${{ env.IMAGE_NAME }}:${{ github.sha }} \
            ${{ secrets.DOCKERHUB_USERNAME }}/${{ env.IMAGE_NAME }}:latest
          docker push \
            ${{ secrets.DOCKERHUB_USERNAME }}/${{ env.IMAGE_NAME }}:latest
```

- [ ] **Step 2: Valida YAML finale**

```bash
yamllint .github/workflows/ci-cd.yml
```

Expected: nessun errore.

- [ ] **Step 3: Verifica struttura jobs nel file**

```bash
grep -n "^  [a-z]" .github/workflows/ci-cd.yml
```

Expected output:

```
  test:
  sonarcloud:
  semgrep:
  snyk:
  gitguardian:
  docker-build:
  trivy:
  zap:
  docker-push:
```

- [ ] **Step 4: Verifica che tutti i `needs` siano corretti**

```bash
grep -A1 "needs:" .github/workflows/ci-cd.yml
```

Expected:
```
sonarcloud: needs: [test]
semgrep:    needs: [test]
snyk:       needs: [test]
gitguardian: needs: [test]
docker-build: needs: [sonarcloud, semgrep, snyk, gitguardian]
trivy:      needs: [docker-build]
zap:        needs: [docker-build]
docker-push: needs: [trivy, zap]
```

- [ ] **Step 5: Commit finale**

```bash
git add .github/workflows/ci-cd.yml
git commit -m "ci: aggiungi job docker-push (needs: trivy + zap) — pipeline CI/CD completa"
```

---

## Secrets da configurare su GitHub

Prima di fare push, configura questi secrets in **GitHub → repo → Settings → Secrets and variables → Actions**:

| Secret | Come ottenerlo |
|---|---|
| `SONAR_TOKEN` | SonarCloud → My Account → Security → Generate Token |
| `SEMGREP_APP_TOKEN` | semgrep.dev → Settings → Tokens |
| `SNYK_TOKEN` | app.snyk.io → Settings → General → Auth Token |
| `GITGUARDIAN_API_KEY` | dashboard.gitguardian.com → API → Create token |
| `DOCKERHUB_USERNAME` | Il tuo username Docker Hub |
| `DOCKERHUB_TOKEN` | Docker Hub → Account Settings → Security → New Access Token |

---

## Note post-implementazione

- **ZAP `fail_action: false`:** i finding ZAP vengono salvati come artifact (`zap-report`) ma non bloccano la pipeline. Controllali manualmente dopo ogni run.
- **Trivy `exit-code: 1`:** se l'immagine ha CRITICAL/HIGH con fix disponibile, la pipeline si blocca qui e `docker-push` non parte.
- **`latest` tag:** viene pushato solo su `push` a `github-actions`, non sui PR.
- **Semgrep `|| true`:** il job non fallisce per trovate SAST (i risultati sono nell'artifact SARIF). Rimuovi `|| true` se vuoi che blocchi la pipeline.
