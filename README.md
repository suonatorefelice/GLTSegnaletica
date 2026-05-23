# GLT Segnaletica

> Gestione cantieri stradali e interventi di segnaletica temporanea — progetto universitario per il corso **Software Engineering for Secure Cloud Systems**.

---

## Badges

[![CI/CD Pipeline](https://github.com/suonatorefelice/GLTSegnaletica/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/suonatorefelice/GLTSegnaletica/actions/workflows/ci-cd.yml)
[![Quality Gate](https://img.shields.io/badge/Quality%20Gate-Passed-4c9e47?logo=sonarcloud&logoColor=white)](https://sonarcloud.io/project/overview?id=suonatorefelice_CodeDump)
[![Coverage](https://img.shields.io/badge/Coverage-86.7%25-4c9e47?logo=jest&logoColor=white)](https://sonarcloud.io/project/overview?id=suonatorefelice_CodeDump)
[![Security Rating](https://img.shields.io/badge/Security%20Rating-A-4c9e47?logo=sonarcloud&logoColor=white)](https://sonarcloud.io/project/overview?id=suonatorefelice_CodeDump)
[![Vulnerabilities](https://img.shields.io/badge/Vulnerabilities-0-4c9e47?logo=sonarcloud&logoColor=white)](https://sonarcloud.io/project/overview?id=suonatorefelice_CodeDump)
[![Docker Image](https://img.shields.io/docker/v/suonatorefelice/glt-backend/latest?label=DockerHub&logo=docker&color=2496ED)](https://hub.docker.com/r/suonatorefelice/glt-backend)
[![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Tests](https://img.shields.io/badge/Security%20Tests-163%20%E2%9C%93-4c9e47?logo=jest&logoColor=white)](GLT-BACKEND-master/tests/security)
[![OWASP](https://img.shields.io/badge/OWASP%20Top%2010-2025-blue?logo=owasp&logoColor=white)](https://owasp.org/Top10/)

---

## Descrizione

**GLT Segnaletica** è una web application full-stack per la gestione del ciclo di vita dei **cantieri stradali** e degli **interventi di segnaletica temporanea**.

Il progetto è stato sviluppato seguendo un approccio di **Secure Software Development Life Cycle (SSDLC)**: partendo da un'applicazione volutamente vulnerabile, sono state identificate, analizzate e rimediate **20 vulnerabilità** (V-01..V-20), coperte da **163 test case di sicurezza** automatizzati, e integrata una **pipeline CI/CD con 9 security gate** automatizzati.

### Ruoli utente

| Ruolo | Accesso |
|---|---|
| **Responsabile** | CRUD completo sui propri cantieri e interventi |
| **Caposquadra** | Lettura e aggiornamento degli interventi assegnati |
| **Operaio** | Nessun accesso alle API |

---

## Architettura

```
┌─────────────────┐     REST API      ┌──────────────────────┐     ┌───────────┐
│  React SPA      │ ──────────────▶   │  Express (Node.js)   │ ──▶ │  MySQL 8  │
│  GLT-master/    │    porta 5173     │  GLT-BACKEND-master/ │     │  porta    │
│                 │ ◀──────────────   │  porta 5001          │     │  3306     │
└─────────────────┘                   └──────────────────────┘     └───────────┘
```

```
GLT-master/              → Frontend React (SPA, Vite)
GLT-BACKEND-master/      → Backend Node.js + Express (REST API)
├── routes/              → Endpoint API (cantieri, interventi, foto, badge, operai)
├── middleware/          → JWT auth + RBAC
├── db/                  → MySQL connection pool
└── tests/security/      → 163 test case Jest + Supertest
docker/glt_segnaletica.sql → Schema e seed database
```

---

## Security Pipeline (CI/CD)

La pipeline GitHub Actions esegue **9 job automatizzati** ad ogni push su `master`:

```
[1] test (Jest 163 TC + coverage)
      │
      ├──▶ [2a] sonarcloud   — SAST + Quality Gate        (BLOCCA)
      ├──▶ [2b] semgrep      — SAST OWASP patterns        (report-only)
      ├──▶ [2c] snyk         — Dependency vulnerability   (BLOCCA HIGH+)
      └──▶ [2d] gitguardian  — Secret scanning            (BLOCCA)
                │
                ▼
         [3] docker-build
                │
                ├──▶ [4a] trivy  — Container CVE scan     (BLOCCA CRITICAL/HIGH)
                └──▶ [4b] zap    — DAST scan              (report-only)
                              │
                              ▼
                     [5] docker-push → DockerHub
```

| Job | Tool | Esito |
|---|---|---|
| Jest Tests | 163 TC di sicurezza | ✅ Pass |
| SonarCloud | Quality Gate + SAST | ✅ Pass |
| Semgrep | OWASP pattern scan | ✅ Pass |
| Snyk | 0 CVE HIGH/CRITICAL | ✅ Pass |
| GitGuardian | 0 segreti reali | ✅ Pass |
| Docker Build | Image build | ✅ Pass |
| Trivy | 0 CVE CRITICAL/HIGH | ✅ Pass |
| OWASP ZAP | DAST report | ✅ Pass |
| Docker Push | `glt-backend:latest` | ✅ Published |

---

## Stack Tecnologico

### Librerie e Framework

| Libreria | Versione | Ruolo |
|---|---|---|
| Node.js / Express | 24.x / 4.22.0 | Backend REST API |
| `jsonwebtoken` | 9.0.2 | Autenticazione stateless HS256 |
| `bcryptjs` | 2.4.3 | Hashing password |
| `helmet` | 8.1.0 | Security headers HTTP |
| `express-rate-limit` | 7.0.0 | Brute force protection (5 req/15 min) |
| `mysql2` | 3.12.0 | Driver MySQL con prepared statements |
| `multer` | 2.1.1 | Upload file con validazione MIME |

### Strumenti di Sicurezza

| Strumento | Scopo |
|---|---|
| GitHub Actions | Orchestrazione pipeline |
| Snyk | Analisi dipendenze vulnerabili |
| Semgrep | Analisi statica (SAST) |
| SonarCloud | Code quality + SAST |
| OWASP ZAP | Dynamic analysis (DAST) |
| Trivy | Container image scanning |
| GitGuardian | Secret scanning |

---

## Avvio in locale

### Con Docker Compose (consigliato)

```bash
git clone https://github.com/suonatorefelice/GLTSegnaletica.git
cd GLTSegnaletica/GLT-BACKEND-master
cp .env.example .env          # inserisci le credenziali
cd ..
docker compose up --build
```

- Backend: `http://localhost:5001`
- Database: `localhost:3306`

### Manuale

#### Prerequisiti
- Node.js 24.x
- MySQL 8

```bash
# 1. Database
mysql -u root -p < docker/glt_segnaletica.sql

# 2. Backend
cd GLT-BACKEND-master
cp .env.example .env
npm ci
npm start                     # porta 5001

# 3. Frontend
cd ../GLT-master
npm ci
npm run dev                   # porta 5173
```

---

## Test di Sicurezza

```bash
cd GLT-BACKEND-master
npm test                      # tutti i 163 test case
npm run test:security         # solo i test di sicurezza (verbose)
```

I test coprono 15 categorie: SQLi, IDOR, JWT attacks, RBAC, brute force, mass assignment, file upload, data exposure, CORS, e regressioni post-fix.

---

## Documentazione

📄 [Security Report v9.1](SECURITY_REPORT_v2.md) — analisi completa: 20 vulnerabilità identificate e risolte, SAST/DAST/SCA, rischi residui accettati.

---

## Autori

**Pasquale Tucci · Gaetana Cennamo · Armando Imbimbo**  
Corso: Software Engineering for Secure Cloud Systems — Università degli Studi di Salerno
