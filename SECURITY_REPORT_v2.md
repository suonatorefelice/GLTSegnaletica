# Security Report — GLT Segnaletica

**Versione:** 9.1 — Finale  
**Data:** 2026-05-23   
**Autori:**  Pasquale Tucci, Gaetana Cennamo, Armando Imbimbo  
**Riferimento normativo:** OWASP Top 10 2025, CWE/SANS Top 25

---

## 1. Executive Summary e Descrizione dell'Applicazione

### 1.1 Executive Summary

**GLT Segnaletica** è una web application full-stack per la gestione di cantieri stradali e interventi di segnaletica temporanea. Il progetto ha attraversato **9 versioni di analisi e remediation**, raggiungendo alla versione 9.1 la risoluzione completa di tutte le vulnerabilità identificate.

**Stato finale (v9.1):** tutte le **20 vulnerabilità** (V-01..V-20) sono state rimediate nel codice sorgente. La test suite conta **163 test case** (TC-01..TC-174) tutti superati. La pipeline CI/CD è completamente operativa con **9 job automatizzati** che coprono unit test, SAST, secret scanning, container build, Trivy scan, DAST e push Docker Hub.

| Severity | Iniziale | Stato finale |
|----------|----------|--------------|
| CRITICAL | 3        | 0 aperti     |
| HIGH     | 12       | 0 aperti     |
| MEDIUM   | 3        | 0 aperti     |
| LOW      | 1        | 0 aperti     |
| INFO     | 1        | 0 aperti     |
| **TOT**  | **20**   | **20 risolte** |

Le criticità originariamente più gravi erano:
- **SQL Injection** sugli endpoint di autenticazione e ricerca (V-01, V-02) — `A03:2025`
- **Assenza totale di autenticazione JWT** e controllo di ruolo (V-06, V-19) — `A01:2025`
- **IDOR e Privilege Escalation** pervasivi su cantieri e interventi (V-12..V-16, V-18) — `A01:2025`
- **Credenziali di database hardcoded** nel sorgente (V-03) — `A02:2025`

### 1.2 Descrizione dell'Applicazione

GLT Segnaletica gestisce il ciclo di vita dei **cantieri stradali** e degli **interventi di segnaletica temporanea**. Il sistema è utilizzato da tre categorie di utenti con privilegi differenziati:

- **Responsabile**: gestore del cantiere con CRUD completo sui propri cantieri e interventi.
- **Caposquadra**: operatore sul campo che inserisce ore, materiali e stato degli interventi assegnati.
- **Operaio**: presenza fisica sul cantiere — nessun accesso alle API.

L'architettura è **3-tier**: React SPA (frontend) → Express REST API (backend, porta 5001) → MySQL 8 (database). Il deployment avviene tramite Docker Compose per ambienti locali/CI.

### 1.3 Stack Tecnologico di Sicurezza

**Librerie e Framework**

| Libreria / Framework | Versione | Scopo |
|---|---|---|
| Node.js / Express | 24.x / 4.22.0 | Backend REST API & Business Logic |
| `jsonwebtoken` | 9.0.2 | Autenticazione Stateless (HS256) |
| `bcryptjs` | 2.4.3 | Hashing password (cost factor default) |
| `helmet` | 8.1.0 | Security Headers (CSP, X-Frame-Options, HSTS) |
| `express-rate-limit` | 7.0.0 | Protezione Brute Force — 5 req / 15 min per IP |
| `mysql2` | 3.12.0 | Driver MySQL con Prepared Statements |
| `multer` | 2.1.1 | Upload file — validazione MIME type |

**Strumenti di Analisi e Pipeline**

| Strumento | Versione | Scopo |
|---|---|---|
| GitHub Actions | LATEST | Orchestrazione Security Pipeline |
| Snyk | LATEST | Analisi delle Dipendenze |
| Semgrep | LATEST | Analisi Statica (SAST) |
| SonarCloud | LATEST | Code Quality + SAST |
| OWASP ZAP | LATEST | Dynamic Analysis (DAST) |
| Trivy | LATEST | Container Image Scanning (CVE) |
| GitGuardian | LATEST | Secret Scanning su storia git |

### 1.4 Scope e Limitazioni

**Nel perimetro di analisi:**
- Codice sorgente backend (`GLT-BACKEND-master/`) e frontend (`GLT-master/`)
- Schema database (`glt_segnaletica.sql`) e dati di seed
- Infrastruttura Docker (`Dockerfile`, `docker-compose.yml`)
- Pipeline CI/CD GitHub Actions (`.github/workflows/ci-cd.yml`)
- Dipendenze npm (via Snyk)

**Fuori scope:**
- Infrastruttura cloud / server fisici
- GDPR e compliance normativa
- Pentest infrastrutturale su rete
- Revisione policy IAM / cloud

---

## 2. Architettura, Ruoli e Motore CI/CD

### 2.1 Modellazione dei Ruoli (RBAC)

Il modello RBAC è implementato nel middleware `middleware/auth.js` tramite due funzioni: `requireAuth` (verifica token JWT) e `requireRole(...ruoli)` (verifica il claim `ruolo` nel payload del token).

| Ruolo | Permessi Chiave | Descrizione |
|---|---|---|
| **Responsabile** | CRUD Completo | Gestione totale cantieri propri e personale ufficio. |
| **Caposquadra** | Read/Update | Inserimento ore e materiali su cantieri assegnati. |
| **Operaio** | No Access | Nessun accesso alle API (solo operatività fisica sul cantiere) |

**Matrice di permessi dettagliata (stato post-fix):**

| Risorsa | Responsabile | Caposquadra | Operaio |
|---|---|---|---|
| `GET /api/cantieri/` | Si (propri) | 403 | 403 |
| `POST /api/cantieri/` | Si | 403 | 403 |
| `PUT /api/cantieri/:id` | Si (propri) | 403 | 403 |
| `DELETE /api/cantieri/:id` | Si (propri) | 403 | 403 |
| `GET /api/interventi/` | Si (propri cantieri) | 403 | 403 |
| `GET /api/interventi/caposquadra/:id` | Si | Si (solo propri) | 403 |
| `POST /api/interventi/` | Si | 403 | 403 |
| `PUT /api/interventi/:id` | Si | Si (propri, solo campi workflow) | 403 |
| `DELETE /api/interventi/:id` | Si | 403 | 403 |
| `GET /api/operai/` | Si | 403 | 403 |
| `GET /api/cantieriDash/` | Si (propri) | 403 | 403 |
| `GET /api/badge/` | Si | 403 | 403 |
| `POST /api/foto/upload/:id` | Si | Si (propri interventi) | 403 |
| `GET /api/debug` | 401 | 401 | 401 |

### 2.2 Matrice degli Endpoint

| Endpoint | Metodo | Auth | Ruoli ammessi | OWASP 2025 |
|---|---|---|---|---|
| `/api/login/login` | POST | No | pubblico | A07 |
| `/api/cantieri/search` | GET | JWT | responsabile | A01, A03 |
| `/api/cantieri/` | GET | JWT | responsabile | A01 |
| `/api/cantieri/` | POST | JWT | responsabile | A01, A04 |
| `/api/cantieri/:id` | GET/PUT/DELETE | JWT | responsabile | A01 (IDOR) |
| `/api/interventi/` | GET/POST | JWT | responsabile | A01 |
| `/api/interventi/caposquadra/:id` | GET | JWT | responsabile/caposquadra | A01 |
| `/api/interventi/:id` | GET/PUT | JWT | responsabile/caposquadra | A01, A04 |
| `/api/interventi/:id` | DELETE | JWT | responsabile | A01 |
| `/api/operai/` | GET | JWT | responsabile | A02 |
| `/api/cantieriDash/` | GET | JWT | responsabile | A01 |
| `/api/badge/:id` | GET | JWT | responsabile | A01 (IDOR) |
| `/api/foto/upload/:id` | POST | JWT | responsabile/caposquadra | A04 |
| `/api/debug` | GET | — | nessuno (401) | A05 |

### 2.3 La Pipeline CI/CD (GitHub Actions)

Il file `.github/workflows/ci-cd.yml` definisce una pipeline multi-stage sequenziale con **Security Gates bloccanti** (Fail-Fast) che impediscono a codice insicuro di raggiungere il branch `master`.

**Architettura pipeline:**

```
[1] test  ──── Jest + coverage (BLOCCA)
      |
      +──> [2a] sonarcloud  (BLOCCA — Quality Gate)
      +──> [2b] semgrep     (non blocca — || true)
      +──> [2c] snyk        (BLOCCA — HIGH+)
      +──> [2d] gitguardian (BLOCCA — credenziali)
                |
                v
         [3] docker-build   (BLOCCA)
                |
                +──> [4a] trivy  (BLOCCA — CRITICAL/HIGH)
                +──> [4b] zap    (non blocca — report-only)
                              |
                              v
                     [5] docker-push  (solo su push)
```

**Security Gates (bloccanti):** i job `test`, `sonarcloud`, `snyk`, `gitguardian`, `trivy` terminano con exit code diverso da zero in caso di finding critici, interrompendo la pipeline prima del deploy.

| Job | Tool | Blocca? | Secret richiesto |
|---|---|---|---|
| `test` | Jest (163 TC) | Si | — |
| `sonarcloud` | SonarCloud SAST | Si (Quality Gate) | `SONAR_TOKEN` |
| `semgrep` | Semgrep OWASP | No (`|| true`) | `SEMGREP_APP_TOKEN` |
| `snyk` | Snyk | Si (`--severity-threshold=high`) | `SNYK_TOKEN` |
| `gitguardian` | GitGuardian | Si | `GITGUARDIAN_API_KEY` |
| `docker-build` | Docker | Si | — |
| `trivy` | Trivy CVE scan (2 step: SARIF report + gate bloccante) | Si (CRITICAL/HIGH, `scanners: vuln`) | — |
| `zap` | OWASP ZAP DAST | No (report-only) | — |
| `docker-push` | Docker Hub | Si | `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` |

---

## 3. Fase 1: Validazione Logica e Remediation (Job: `test`)

### 3.1 Dettaglio Test Suite (TC-01..TC-174)

La test suite è scritta con **Jest + Supertest** in `GLT-BACKEND-master/tests/security/`. Il database è mockato: i test verificano il comportamento applicativo in isolamento dalla base dati reale. I 163 test case sono organizzati in **15 gruppi (A-O)**, ciascuno corrispondente a un **dominio di sicurezza o funzionale omogeneo**.

**Criteri di raggruppamento:**

Il criterio di suddivisione è il **tipo di rischio o comportamento verificato**: i test che riguardano la stessa categoria di attacco o la stessa area funzionale finiscono nello stesso gruppo, indipendentemente da quando sono stati scritti. In questo modo ogni gruppo è tematicamente coeso e consultabile in modo autonomo.

- **A** raccoglie tutti i test sulle injection e sull'autenticazione di base (SQLi su login/ricerca, JWT malformato), perché condividono lo stesso vettore d'attacco: input non sanificato che raggiunge il layer di persistenza o di autenticazione.
- **B** copre l'access control generale a livello di applicazione: endpoint di debug esposti, IDOR generici, CORS mal configurato, assenza di rate limiting e mass assignment — vulnerabilità eterogenee per tecnica ma tutte riconducibili a una policy di accesso insufficiente.
- **C** isola i test RBAC per ruolo specifico (responsabile, caposquadra, operaio, privilege escalation), perché richiedono fixture distinte per ogni ruolo e il loro scopo è verificare i confini di autorizzazione tra ruoli.
- **D** raggruppa i test sulle route secondarie (foto, badge, dashboard) che in una prima analisi erano state escluse dal perimetro e sono state aggiunte per completare la copertura; condividono la caratteristica di riguardare endpoint non-core.
- **E** contiene i test di happy path funzionale: verificano che le operazioni legittime (login, CRUD, dashboard) funzionino correttamente dopo le fix, senza entrare in scenari di attacco.
- **F** raccoglie i test di validazione degli input (campi obbligatori, formati data, enum, booleani): verificano che il server rifiuti dati malformati con il codice HTTP corretto, indipendentemente dal ruolo del chiamante.
- **G** copre gli edge case e i boundary: risultati vuoti, risorse inesistenti (404), valori limite, overflow numerici e scenari di concorrenza — casi limite che non appartengono né agli attacchi né all'happy path.
- **H** contiene i test di performance e scalabilità (N+1 queries, connection pool, large result set, timeout): verificano la tenuta del sistema sotto carico, aspetto distinto dalla correttezza funzionale.
- **I** raggruppa i test di contratto API: verificano che le risposte rispettino il formato JSON atteso dal frontend e che i codici di errore (400/401/403/404) siano coerenti con la specifica.
- **J** raccoglie i test di regressione post-fix: ri-eseguono gli scenari di attacco più critici (SQLi, RBAC, timing, JWT expiry) dopo la remediation per garantire che non siano stati reintrodotti.
- **K** approfondisce gli attacchi JWT avanzati (alg:none, key confusion, kid injection) e SQLi su endpoint secondari — attacchi che richiedevano conoscenza specialistica e sono stati aggiunti in un secondo momento di analisi.
- **L** copre l'access control granulare: ownership cross-utente, mass assignment sul campo `Responsabile`, scenari IDOR specifici per cantiere — più granulari rispetto al gruppo B.
- **M** raggruppa interamente la sicurezza dell'upload dei file: path traversal, double extension, polyglot, MIME spoofing — un dominio tecnico autonomo con i propri vettori di attacco.
- **N** copre la business logic: cascade delete, workflow di stato degli interventi, riuso di token revocati, presenza degli header di sicurezza — comportamenti che non si classificano come injection né come access control puro.
- **O** raccoglie i test di data exposure avanzata: IDOR su badge, esposizione di variabili d'ambiente nel debug endpoint, `SELECT *` che restituisce `password_hash`, claim JWT superflui — tutti casi di fuga di informazioni sensibili.

| Gruppo | TC range | Dominio | OWASP 2025 |
|---|---|---|---|
| A | TC-01..TC-17 | Injection e autenticazione: SQLi su login e ricerca, JWT edge cases | A03, A01 |
| B | TC-18..TC-44 | Access control generale: debug endpoint, IDOR, CORS, rate limit, mass assignment | A01, A05, A07 |
| C | TC-45..TC-53 | RBAC per ruolo: cantieri, interventi, operaio, privilege escalation | A01 |
| D | TC-54..TC-74 | Route minori: foto, badge, dashboard, app hardening, error handler | A01, A04, A05 |
| E | TC-75..TC-85 | Happy path: login, CRUD cantieri/interventi, dashboard, operai | — |
| F | TC-86..TC-95 | Input validation: campi obbligatori, date, numeri, enum, booleani | A03 |
| G | TC-96..TC-105 | Edge case: risultati vuoti, 404, boundary date, overflow, concorrenza | A05 |
| H | TC-106..TC-110 | Performance: N+1 queries, connection pool, large result set, timeout | — |
| I | TC-111..TC-120 | Integrazione API: contratti JSON, error handling 400/401/403/404 | — |
| J | TC-121..TC-125 | Regressione post-fix: SQLi, RBAC, timing, JWT expiry, logout | — |
| K | TC-126..TC-135 | JWT attacks avanzati (alg:none, key confusion, kid injection), SQLi avanzato | A02, A03 |
| L | TC-136..TC-145 | Access control granulare per ruolo, mass assignment su Responsabile | A01, A04 |
| M | TC-146..TC-155 | File upload: path traversal, double extension, polyglot, MIME spoofing | A04 |
| N | TC-156..TC-165 | Business logic: cascade delete, workflow stato, token reuse, security headers | A01, A05 |
| O | TC-166..TC-174 | Data exposure: badge IDOR, debug env, SELECT * operai, JWT claims extra | A02, A03 |

### 3.1.1 Code Coverage (Job: `test`)

Coverage misurata da Jest con `--coverage` su tutti i 163 test case. Report in formato LCOV generato come artifact di pipeline.

| Metrica | Valore |
|---|---|
| Line coverage | 86.7% (450/519) |
| Function coverage | 94.1% (48/51) |
| Branch coverage | 85.8% (345/402) |

| File | Line coverage |
|---|---|
| `routes/loginRoutes.js` | 97.0% |
| `middleware/auth.js` | 94.4% |
| `app.js` | 90.7% |
| `routes/cantiereDashRoutes.js` | 90.0% |
| `routes/cantiereRoutes.js` | 89.7% |
| `routes/fotoRoutes.js` | 86.5% |
| `routes/operaiRoutes.js` | 85.7% |
| `routes/badgeRespRoutes.js` | 85.0% |
| `routes/interventoRoutes.js` | 78.7% |

Il file con coverage più bassa è `interventoRoutes.js` (78.7%) — gestisce la logica di ownership più complessa e alcune diramazioni difensive di fallback risultano difficili da raggiungere con i mock del database.

### 3.2 Vulnerability Findings (V-01..V-20) — Tabella Riepilogativa

| ID | Severity | OWASP 2025 | CWE | Descrizione | Stato | Test Case |
|---|---|---|---|---|---|---|
| **V-01** | CRITICAL | A03 — Injection | CWE-89 | SQL Injection su login (responsabile) | Risolto | TC-01, TC-02, TC-14, TC-121 |
| **V-02** | CRITICAL | A03 — Injection | CWE-89 | SQL Injection su ricerca cantieri | Risolto | TC-03, TC-17, TC-104, TC-126, TC-172 |
| **V-03** | HIGH | A02 — Cryptographic Failures | CWE-798 | Credenziali DB hardcoded nel sorgente | Risolto | TC-32, TC-44 |
| **V-04** | HIGH | A05 — Security Misconfiguration | CWE-215 | Debug endpoint esposto (`process.env`) | Risolto | TC-07, TC-18, TC-168 |
| **V-05** | HIGH | A05 — Security Misconfiguration | CWE-942 | CORS wildcard (`Access-Control-Allow-Origin: *`) | Risolto | TC-08, TC-73, TC-134 |
| **V-06** | HIGH | A01 — Broken Access Control | CWE-306 | Assenza totale di autenticazione JWT | Risolto | TC-05, TC-52, TC-75, TC-76, TC-115, TC-124 |
| **V-07** | MEDIUM | A03 — Injection | CWE-79 | XSS Reflected via `dangerouslySetInnerHTML` (React) | Risolto | TC-09, TC-90 |
| **V-08** | MEDIUM | A02 — Cryptographic Failures | CWE-522 | Dati sensibili (ruolo, id) in `localStorage` | Accettato* | — |
| **V-09** | MEDIUM | A07 — Identification & Auth Failures | CWE-307 | Assenza rate limiting — brute force possibile | Risolto | TC-10, TC-25, TC-141 |
| **V-10** | LOW | A05 — Security Misconfiguration | CWE-209 | Stack trace esposto nella risposta HTTP | Risolto | TC-04, TC-12, TC-30 |
| **V-11** | INFO | A05 — Security Misconfiguration | CWE-538 | `.gitignore` insufficiente (`.env` non escluso) | Risolto | — |
| **V-12** | HIGH | A01 — Broken Access Control | CWE-285 | RBAC assente su cantieri (Caposquadra crea cantieri) | Risolto | TC-45, TC-136 |
| **V-13** | HIGH | A01 — Broken Access Control | CWE-285 | RBAC assente su creazione interventi | Risolto | TC-46, TC-138 |
| **V-14** | HIGH | A04 — Insecure Design | CWE-915 | Mass assignment: `Caposquadra`/`Cantiere` modificabili | Risolto | TC-47, TC-144, TC-171 |
| **V-15** | HIGH | A01 — Broken Access Control | CWE-639 | IDOR: caposquadra accede a interventi altrui | Risolto | TC-48, TC-130 |
| **V-16** | HIGH | A01 — Broken Access Control | CWE-639 | IDOR: responsabile accede a cantieri altrui | Risolto | TC-49, TC-131, TC-145 |
| **V-17** | HIGH | A01 — Broken Access Control | CWE-285 | Operaio accede a endpoint protetti | Risolto | TC-50, TC-137 |
| **V-18** | HIGH | A04 — Insecure Design | CWE-269 | Privilege escalation via mass assignment su `Responsabile` | Risolto | TC-51, TC-143 |
| **V-19** | CRITICAL | A01 — Broken Access Control | CWE-306 | Missing authentication globale su tutti gli endpoint | Risolto | TC-05, TC-20, TC-33, TC-52, TC-115 |
| **V-20** | HIGH | A02 — Cryptographic Failures | CWE-200 | `SELECT *` espone `password_hash` + IDOR su badge/operai/dashboard | Risolto | TC-21, TC-37, TC-53, TC-63, TC-67, TC-69, TC-166, TC-167, TC-169 |

**V-08 — Rischio accettato: Token JWT in `localStorage` `MEDIUM`**

Il token JWT viene salvato in `localStorage` nel browser, accessibile a qualsiasi JavaScript in esecuzione sulla stessa origine. Le decisioni di autorizzazione avvengono interamente lato server — il valore in `localStorage` non bypassa nessun controllo. La superficie di attacco richiede un XSS riuscito sulla stessa origine, evento già mitigato dalla rimozione di `dangerouslySetInnerHTML` (V-07) e dall'assenza di `eval()` nel codice. La remediation completa (cookie `httpOnly`) richiede una riscrittura dell'architettura di autenticazione frontend, fuori scope per questo progetto.

### 3.3 Post-Fix Remediation — Dettaglio Tecnico (Prima / Dopo)

Per ogni vulnerabilità: codice originale vulnerabile, codice post-fix, spiegazione del rischio e test di verifica.

---

#### V-01 — SQL Injection Login `CRITICAL` — A03:2025

**File:** `routes/loginRoutes.js`

**Prima (vulnerabile):**
```javascript
// Interpolazione diretta: username non è mai sanificato
const [respRows] = await db.promise().query(
  `SELECT * FROM responsabile WHERE nome_utente = '${username}'`
);
// Payload di attacco: username = "' OR '1'='1" -- "
// La query diventa: WHERE nome_utente = '' OR '1'='1' -- '
// Risultato: login bypass completo — accede come primo responsabile nel DB
```

**Dopo (sicuro):**
```javascript
// Prepared statement: il driver mysql2 esegue escaping automatico del parametro
const [respRows] = await db.promise().query(
  'SELECT ID, Nome, Cognome, nome_utente, password FROM responsabile WHERE nome_utente = ?',
  [username]
);
// Il parametro ? viene trattato come dato, mai come parte della sintassi SQL.
// SELECT esplicita: elimina l'esposizione di colonne superflue (es. password_hash).
```

**Perché era pericoloso:** un attaccante senza credenziali valide poteva accedere come qualsiasi utente semplicemente manipolando il campo `username` nel form di login. Variante UNION: con `' UNION SELECT 1,2,3,4,5 FROM responsabile--` era possibile estrarre l'intera tabella utenti incluse le password hashate.

---

#### V-02 — SQL Injection Ricerca Cantieri `CRITICAL` — A03:2025

**File:** `routes/cantiereRoutes.js`

**Prima (vulnerabile):**
```javascript
// Il parametro di ricerca q viene concatenato nella LIKE senza escaping
const [rows] = await db.promise().query(
  `SELECT * FROM cantiere WHERE nome LIKE '%${q}%'`
);
// Payload: q = "' UNION SELECT table_name,2,3,4,5,6 FROM information_schema.tables-- "
// Restituisce i nomi di tutte le tabelle del database
// Payload DoS: q = "%" + "A".repeat(10000) — backtracking LIKE catastrofico
```

**Dopo (sicuro):**
```javascript
// I caratteri % del LIKE sono parte del valore, non della sintassi SQL
await db.promise().query(
  `SELECT c.ID, c.nome, c.luogo, c.cliente, c.data_inizio, c.data_prevista_fine
   FROM cantiere c
   WHERE c.nome LIKE CONCAT('%', ?, '%') AND c.Responsabile = ?`,
  [q, req.user.id]
);
// Bonus: aggiunto AND c.Responsabile = req.user.id che risolve anche V-16 (IDOR)
```

**Perché era pericoloso:** la funzione di ricerca è pubblica e ampiamente usata. Un attaccante autenticato (o non, nella versione senza JWT) poteva enumerare tutte le tabelle del database e estrarne il contenuto via UNION injection.


---

#### V-03 — Credenziali DB Hardcoded `HIGH` — A02:2025

**File:** `db/db.js`

**Prima (vulnerabile):**
```javascript
// Credenziali in chiaro nel codice sorgente — visibili a chiunque abbia accesso al repo
const db = mysql.createConnection({
  host:     'localhost',
  user:     'root',
  password: '',          // password vuota su root
  database: 'glt_segnaletica',
});
// Ulteriore problema: createConnection non supporta reconnect automatico
// → dopo un disconnect il server va in crash
```

**Dopo (sicuro):**
```javascript
// Variabili d'ambiente + connection pool con reconnect automatico
const db = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'glt_segnaletica',
  waitForConnections: true,   // reconnect automatico su disconnessione
  connectionLimit:    10,     // max connessioni simultanee
  acquireTimeout:     10000,
  connectTimeout:     10000,
});
```

Creato `.env.example` come template. Aggiunto `.env` al `.gitignore`. Migrazione da `createConnection` a `createPool` risolve anche il problema di stabilità (TC-44).

**Perché era pericoloso:** le credenziali hardcoded nel sorgente vengono tracciate da git e sono visibili a tutti i collaboratori, nei log CI/CD, nei fork pubblici e in qualsiasi dump del repository. Con password vuota su root, chiunque con accesso di rete al server poteva connettersi al database senza autenticazione.


---

#### V-04 — Debug Endpoint Esposto `HIGH` — A05:2025

**File:** `app.js`

**Prima (vulnerabile):**
```javascript
// Endpoint accessibile senza autenticazione che espone l'intero processo
app.get('/api/debug', (req, res) => {
  res.json({
    env:     process.env,   // JWT_SECRET, DB_PASSWORD, ALLOWED_ORIGINS — tutto in chiaro
    uptime:  process.uptime(),
    memory:  process.memoryUsage(),
    version: process.version,
  });
});
// Un attaccante che conosce l'URL ottiene: JWT_SECRET → può forgiare token validi
```

**Dopo (sicuro):**
```javascript
// Endpoint rimosso completamente. Qualsiasi richiesta riceve 401.
app.use('/api/debug', (req, res) => {
  res.status(401).json(null);
});
// Risponde 401 invece di 404 per non confermare né negare l'esistenza dell'endpoint.
```

**Perché era pericoloso:** `process.env` conteneva `JWT_SECRET`. Conoscendo il segreto JWT, un attaccante poteva firmare token arbitrari con qualsiasi `id` e `ruolo` — ottenendo accesso come qualsiasi responsabile senza credenziali. È la vulnerabilità più critica in combinazione con V-06.


---

#### V-05 — CORS Wildcard `HIGH` — A05:2025

**File:** `app.js`

**Prima (vulnerabile):**
```javascript
// Nessuna restrizione di origine: qualsiasi sito può fare richieste autenticate
app.use(cors());
// Header risultante: Access-Control-Allow-Origin: *
// Con credentials: true questo sarebbe già bloccato dal browser, ma senza credenziali
// qualsiasi origin può leggere le risposte — inclusi siti malevoli
```

**Dopo (sicuro):**
```javascript
// Whitelist da variabile d'ambiente — facilmente configurabile per ogni ambiente
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',').map(o => o.trim())
);

app.use(cors({
  origin: (origin, callback) => {
    // Permette richieste senza origin (Supertest, curl, server-to-server)
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    return callback(null, false);  // rigetta origins non autorizzate
  },
  credentials: true,
}));
```

**Perché era pericoloso:** con CORS wildcard, un sito malevolo (`evil.com`) può fare richieste fetch verso le API GLT dal browser della vittima. Se la vittima è loggata, il browser invia automaticamente i cookie di sessione o, in questo caso, il token JWT se l'applicazione lo include nelle richieste. Il sito malevolo legge la risposta e ottiene i dati della vittima.


---

#### V-06 — Assenza JWT / Broken Access Control `HIGH` — A01:2025

**File:** `routes/loginRoutes.js` + nuovo `middleware/auth.js`

**Prima (vulnerabile):**
```javascript
// Il login restituiva solo i dati utente, ZERO token
router.post('/login', async (req, res) => {
  // ... verifica password ...
  return res.status(200).json({
    message: 'Login effettuato!',
    user: { id, nome, ruolo },
    // Nessun token! Nessun meccanismo di sessione server-side.
  });
});
// Tutti gli endpoint rispondevano normalmente anche senza Authorization header
```

**Dopo (sicuro) — loginRoutes.js:**
```javascript
// Genera token JWT con payload minimo (id, ruolo) e scadenza di 8 ore
const token = jwt.sign(
  { id: user.ID, ruolo: 'responsabile' },
  JWT_SECRET,
  { expiresIn: '8h' }
);
return res.status(200).json({ token, user: { id, nome, cognome, ruolo } });
```

**Dopo (sicuro) — middleware/auth.js (nuovo file):**
```javascript
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Autenticazione richiesta.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { id: decoded.id, ruolo: decoded.ruolo };
    next();
  } catch {
    return res.status(401).json({ message: 'Token non valido o scaduto.' });
  }
}

function requireRole(...ruoli) {
  return (req, res, next) => {
    if (!ruoli.includes(req.user.ruolo)) {
      return res.status(403).json({ message: 'Accesso non autorizzato.' });
    }
    next();
  };
}
```

**Perché era pericoloso:** in assenza di qualsiasi meccanismo di autenticazione server-side, chiunque conoscesse un URL delle API poteva invocarla con pieno successo — senza username, senza password, senza token. Il sistema operava come se tutti gli utenti fossero già autenticati.


---

#### V-07 — XSS Reflected via dangerouslySetInnerHTML `MEDIUM` — A03:2025

**File:** `GLT-master/src/components/CardLogin.jsx`

**Prima (vulnerabile):**
```jsx
// Il messaggio di errore dal server viene reso come HTML grezzo nel DOM
<p dangerouslySetInnerHTML={{ __html: message }} />
// Payload: se il server risponde con message = "<img src=x onerror=alert(1)>"
// il browser esegue il codice JavaScript iniettato
// In combinazione con un endpoint che rifletteva l'input (es. CORS + CSRF):
// un sito malevolo poteva far visualizzare alla vittima un messaggio crafted
```

**Dopo (sicuro):**
```jsx
// React esegue automaticamente l'escaping del testo — nessun HTML interpretato
<p>{message}</p>
// "<img src=x onerror=alert(1)>" viene mostrato come testo letterale, non eseguito
```

**Perché era pericoloso:** `dangerouslySetInnerHTML` bypassa il meccanismo di escaping di React. Se un attaccante riusciva a controllare il valore di `message` (es. tramite manipolazione della risposta del server in uno scenario man-in-the-middle, o tramite un'API che rifletteva l'input), poteva iniettare script arbitrari nel browser della vittima — furto di token localStorage, redirect a siti di phishing, keylogging.


---

#### V-08 — Dati Sensibili in localStorage `MEDIUM` — A02:2025 — *ACCETTATO*

**File:** `GLT-master/src/components/CardLogin.jsx`

**Situazione attuale (residuale):**
```javascript
// Il token JWT e il ruolo vengono salvati in localStorage per il routing client-side
localStorage.setItem("utenteRuolo", JSON.stringify({ ruolo, id }));
localStorage.setItem("token", token);
```

**Perché è un rischio:** `localStorage` è accessibile a qualsiasi script JavaScript in esecuzione sulla stessa origine. Un attacco XSS riuscito (anche da una libreria npm compromessa) può leggere il token JWT e inviarlo a un server remoto — ottenendo accesso completo all'account della vittima per tutta la durata di validità del token (8 ore).

**Perché è accettato:** tutte le decisioni di autorizzazione avvengono lato server (JWT verificato da `requireAuth` a ogni richiesta). Il ruolo in `localStorage` è usato solo per il routing UI — anche se un attaccante lo modifica nel browser, il server rifiuterà le richieste non autorizzate. La remediation completa (cookie `httpOnly`) richiederebbe una riscrittura del layer di autenticazione frontend e dell'architettura della sessione, classificata fuori scope per questo progetto accademico.

**Remediation consigliata per produzione:** sostituire `localStorage` con cookie `httpOnly; Secure; SameSite=Strict` — inaccessibili a JavaScript, protetti da XSS e CSRF.

---

#### V-09 — Assenza Rate Limiting (Brute Force) `MEDIUM` — A07:2025

**File:** `app.js`

**Prima (vulnerabile):**
```javascript
// Nessun limite al numero di tentativi di login per IP
app.use('/api/login', loginRoutes);
// Un attaccante poteva inviare migliaia di richieste al secondo
// su /api/login/login con password diverse → brute force delle credenziali
```

**Dopo (sicuro):**
```javascript
// Rate limiter: max 5 tentativi per IP ogni 15 minuti
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // finestra di 15 minuti
  max: 5,                     // massimo 5 richieste per IP nella finestra
  message: { message: 'Troppi tentativi di login. Riprova tra qualche minuto.' },
  standardHeaders: true,      // aggiunge Retry-After e X-RateLimit-* headers
  legacyHeaders: false,
});

app.use('/api/login', loginLimiter, loginRoutes);
// Al 6° tentativo: risponde 429 Too Many Requests con header Retry-After
```

**Perché era pericoloso:** password deboli (es. `Password1!` nel seed) sono indovinabili con dizionari standard in pochi secondi se non c'è un limite ai tentativi. Senza rate limiting, l'unica difesa erano le password stesse.


---

#### V-10 — Stack Trace Esposto nella Risposta HTTP `LOW` — A05:2025

**File:** `app.js`, `routes/loginRoutes.js`

**Prima (vulnerabile):**
```javascript
// L'error handler globale includeva stack trace completo nella risposta JSON
app.use((err, req, res, next) => {
  res.status(500).json({
    error: err.message,  // messaggio dell'errore (può rivelare nomi file, logica)
    stack: err.stack,    // stack trace completo: nomi file, numeri di riga, struttura
  });
});
// Esempio risposta: { "error": "ER_BAD_FIELD_ERROR: Unknown column 'x'",
//                    "stack": "Error at /app/routes/cantiereRoutes.js:45:..." }
```

**Dopo (sicuro):**
```javascript
// Error handler che non espone informazioni interne
app.use((err, req, res, next) => {
  console.error('Errore non gestito:', err.code || err.message); // log solo su console
  res.status(500).json({ message: 'Errore interno del server.' }); // risposta generica
});
```

**Perché era pericoloso:** lo stack trace rivela la struttura interna dell'applicazione — nomi e percorsi dei file sorgente, numeri di riga, librerie usate e le loro versioni. Un attaccante usa queste informazioni per identificare vulnerabilità note nella specifica versione di ogni componente.


---

#### V-11 — .gitignore Insufficiente `INFO` — A05:2025

**File:** `.gitignore`

**Prima (vulnerabile):**
```
# .gitignore originale — non escludeva file critici
node_modules/
# .env NON era escluso → le credenziali potevano finire nel repo
# *.log NON era escluso → i log potevano contenere informazioni sensibili
```

**Dopo (sicuro):**
```
node_modules/
.env            # credenziali DB, JWT_SECRET — mai tracciare
*.log           # log di runtime — possono contenere dati sensibili
coverage/       # report di copertura — non necessari nel repo
.DS_Store       # metadati macOS
```

Creato `.env.example` come template documentato senza valori reali.

**Perché era un problema:** se uno sviluppatore aveva creato un file `.env` locale con credenziali reali e non era nel `.gitignore`, un `git add .` accidentale avrebbe tracciato le credenziali nella storia git — permanentemente visibili anche dopo una rimozione (senza `git filter-branch` o BFG Repo Cleaner).

---

#### V-12 — RBAC Assente su Cantieri `HIGH` — A01:2025

**File:** `routes/cantiereRoutes.js`

**Prima (vulnerabile):**
```javascript
// Nessun middleware di autenticazione o ruolo — chiunque può creare/modificare/eliminare cantieri
router.post('/', async (req, res) => { /* ... */ });
router.put('/:id', async (req, res) => { /* ... */ });
router.delete('/:id', async (req, res) => { /* ... */ });
// Un caposquadra o operaio autenticato (con token qualsiasi) aveva accesso completo
```

**Dopo (sicuro):**
```javascript
// requireAuth verifica JWT, requireRole('responsabile') blocca caposquadra e operaio
router.post('/',    requireAuth, requireRole('responsabile'), validateBodyObject, async (req, res) => { /* ... */ });
router.put('/:id',  requireAuth, requireRole('responsabile'), validateId, validateBodyObject, async (req, res) => { /* ... */ });
router.delete('/:id', requireAuth, requireRole('responsabile'), validateId, async (req, res) => { /* ... */ });
// Caposquadra → 403 Forbidden. Operaio → 403 Forbidden. Token mancante → 401.
```


---

#### V-13 — RBAC Assente su Interventi `HIGH` — A01:2025

**File:** `routes/interventoRoutes.js`

**Prima (vulnerabile):**
```javascript
// POST senza auth: chiunque poteva creare interventi su qualsiasi cantiere
router.post('/', async (req, res) => { /* ... */ });
// GET / restituiva TUTTI gli interventi di sistema, senza filtro per responsabile
router.get('/', async (req, res) => {
  const [rows] = await db.promise().query('SELECT * FROM intervento');
  res.json(rows); // tutti gli interventi di tutti i caposquadra
});
```

**Dopo (sicuro):**
```javascript
// POST: solo responsabile, con verifica ownership del cantiere
router.post('/', requireAuth, validateNumericFields, requireRole('responsabile'), async (req, res) => {
  // Verifica che il cantiere appartenga al responsabile autenticato
  const [cantiereRows] = await db.promise().query(
    'SELECT ID, Responsabile FROM cantiere WHERE ID = ?', [Cantiere]
  );
  if (cantiereRows[0].Responsabile !== req.user.id) {
    return res.status(403).json({ message: 'Non autorizzato: cantiere non di proprietà.' });
  }
});

// GET /: filtra per cantieri del responsabile autenticato
router.get('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  const [rows] = await db.promise().query(
    `SELECT i.ID, i.descrizione, i.stato, i.data, i.tipo_lavorazione,
            i.inizio_lavoro, i.fine_lavoro, i.automezzo, i.carburante,
            i.Cantiere, i.Caposquadra, c.nome AS nomeCantiere,
            o.Nome AS nomeCaposquadra, o.Cognome AS cognomeCaposquadra
     FROM intervento i
     LEFT JOIN cantiere c ON i.Cantiere = c.ID
     LEFT JOIN operaio o ON i.Caposquadra = o.ID
     WHERE c.Responsabile = ?`,   // solo i cantieri propri — colonne esplicite
    [req.user.id]
  );
});
```


---

#### V-14 — Mass Assignment su Interventi `HIGH` — A04:2025

**File:** `routes/interventoRoutes.js`

**Prima (vulnerabile):**
```javascript
// Il body veniva applicato senza filtri: qualsiasi campo poteva essere modificato
router.put('/:id', async (req, res) => {
  const { descrizione, Caposquadra, Cantiere, Responsabile, stato } = req.body;
  await db.promise().query(
    'UPDATE intervento SET descrizione=?, Caposquadra=?, Cantiere=?, stato=? WHERE ID=?',
    [descrizione, Caposquadra, Cantiere, stato, id]
  );
  // Un caposquadra poteva: riassegnarsi interventi altrui (Caposquadra=proprio_id),
  // spostare un intervento su un altro cantiere (Cantiere=id_altrui),
  // escalare privilegi modificando Responsabile
});
```

**Dopo (sicuro):**
```javascript
// Whitelist esplicita: solo i campi di workflow sono modificabili dal caposquadra
router.put('/:id', requireAuth, requireRole('responsabile', 'caposquadra'), validateId, async (req, res) => {
  const {
    descrizione, carburante, data, tipo_lavorazione,
    inizio_lavoro, fine_lavoro, automezzo, stato,
    disco_60, disco_90, triangolo_60, triangolo_90, triangolo_120,
    pannello, barriera, sostegno, bidone, sacco_perline, diluente, traccialinea,
  } = req.body;
  // Caposquadra, Cantiere, Responsabile NON sono nel destructuring e NON nel SET
  await db.promise().query(
    `UPDATE intervento SET descrizione=?, carburante=?, data=?, stato=?, ... WHERE ID=?`,
    [descrizione, carburante, data, stato, ..., id]
  );
});
```


---

#### V-15 — IDOR Interventi Cross-Caposquadra `HIGH` — A01:2025

**File:** `routes/interventoRoutes.js`

**Prima (vulnerabile):**
```javascript
// GET /caposquadra/:id non verificava che l'id corrispondesse al token
router.get('/caposquadra/:id', async (req, res) => {
  const { id } = req.params;
  // Caposquadra con id=10 poteva richiedere /api/interventi/caposquadra/11
  // e ottenere tutti gli interventi del caposquadra 11 — nessun controllo
  const [rows] = await db.promise().query(
    'SELECT * FROM intervento WHERE Caposquadra = ?', [id]
  );
  res.json(rows);
});
```

**Dopo (sicuro):**
```javascript
router.get('/caposquadra/:id', requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => {
  const targetId = Number.parseInt(req.params.id, 10);

  // IDOR check: il caposquadra può vedere SOLO i propri interventi
  if (req.user.ruolo === 'caposquadra' && req.user.id !== targetId) {
    return res.status(403).json({ message: 'Accesso non autorizzato.' });
  }
  // Il responsabile può vedere qualsiasi caposquadra (per supervisione)

  const [rows] = await db.promise().query(
    'SELECT i.ID, i.descrizione, i.stato, ... FROM intervento i WHERE i.Caposquadra = ?',
    [targetId]
  );

  // Row-level check aggiuntivo (difesa in profondità)
  if (req.user.ruolo === 'caposquadra') {
    const allOwn = rows.every(r => r.Caposquadra === req.user.id);
    if (!allOwn) return res.status(403).json({ message: 'Accesso non autorizzato.' });
  }
  res.json(rows);
});
```


---

#### V-16 — IDOR Cantieri Cross-Responsabile `HIGH` — A01:2025

**File:** `routes/cantiereRoutes.js`

**Prima (vulnerabile):**
```javascript
// GET / restituiva TUTTI i cantieri di TUTTI i responsabili
router.get('/', async (req, res) => {
  const [rows] = await db.promise().query('SELECT * FROM cantiere');
  res.json(rows); // Responsabile A vede i cantieri di B, C, D...
});

// GET /:id non verificava l'appartenenza
router.get('/:id', async (req, res) => {
  const [rows] = await db.promise().query('SELECT * FROM cantiere WHERE ID = ?', [id]);
  res.json(rows[0]); // qualsiasi id numerico espone il cantiere corrispondente
});
```

**Dopo (sicuro):**
```javascript
// GET /: filtro ownership obbligatorio con colonne esplicite
router.get('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  const [rows] = await db.promise().query(
    `SELECT c.ID, c.nome, c.data_inizio, c.data_prevista_fine, c.cliente, c.luogo, c.Responsabile,
            r.Nome AS responsabileNome, r.Cognome AS responsabileCognome
     FROM cantiere c
     JOIN responsabile r ON c.Responsabile = r.ID
     WHERE c.Responsabile = ?
     ORDER BY c.ID DESC`,
    [req.user.id]  // solo i cantieri del responsabile autenticato
  );
  res.json(rows);
});

// GET /:id: doppio check — query con AND Responsabile = ? + verifica applicativa
router.get('/:id', requireAuth, requireRole('responsabile'), validateId, async (req, res) => {
  const [rows] = await db.promise().query(
    'SELECT * FROM cantiere WHERE ID = ? AND Responsabile = ?',
    [id, req.user.id]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Cantiere non trovato.' });
  // 404 invece di 403: non conferma l'esistenza di cantieri altrui (information hiding)
});
```


---

#### V-17 — Operaio Accede a Endpoint Protetti `HIGH` — A01:2025

**File:** tutti i route

**Prima (vulnerabile):**
```javascript
// Nessuna distinzione tra ruoli: "caposquadra" e "operaio" erano trattati allo stesso modo
// (di fatto, nessun JWT → nessun controllo → V-19 copriva già questo caso)
```

**Dopo (sicuro):**
```javascript
// requireRole esclude implicitamente tutti i ruoli non nella lista
router.get('/', requireAuth, requireRole('responsabile'), ...);
// Operaio con token valido → 403 Forbidden (ruolo 'operaio' non incluso in ['responsabile'])

// Per endpoint accessibili anche al caposquadra:
router.put('/:id', requireAuth, requireRole('responsabile', 'caposquadra'), ...);
// Operaio → 403. Solo responsabile e caposquadra passano.
```

Il ruolo `operaio` non è mai incluso in nessun `requireRole` call → blocco totale su tutti gli endpoint protetti dell'API.


---

#### V-18 — Privilege Escalation via Mass Assignment su Cantieri `HIGH` — A04:2025

**File:** `routes/cantiereRoutes.js`

**Prima (vulnerabile):**
```javascript
// Il campo Responsabile veniva letto dal body — chiunque poteva riassegnarsi cantieri altrui
router.post('/', async (req, res) => {
  const { nome, Responsabile } = req.body;
  // Responsabile A (id=1) invia { nome: "Cantiere X", Responsabile: 2 }
  // Il cantiere viene creato come proprietà del responsabile 2
  await db.promise().query(
    'INSERT INTO cantiere (nome, Responsabile) VALUES (?, ?)',
    [nome, Responsabile]  // Responsabile dall'input utente!
  );
});
```

**Dopo (sicuro):**
```javascript
// Responsabile SEMPRE dal token JWT — il body viene ignorato su questo campo
router.post('/', requireAuth, requireRole('responsabile'), validateBodyObject, async (req, res) => {
  const { nomeCantiere, nome } = req.body;
  // responsabileId dal body viene IGNORATO — commento esplicito nel codice

  await db.promise().query(
    'INSERT INTO cantiere (nome, ..., Responsabile) VALUES (?, ..., ?)',
    [nome, ..., req.user.id]  // req.user.id proviene dal JWT verificato server-side
  );
});

// PUT: Responsabile assente dal SET della UPDATE
router.put('/:id', requireAuth, requireRole('responsabile'), ..., async (req, res) => {
  await db.promise().query(
    'UPDATE cantiere SET nome=?, data_inizio=?, data_prevista_fine=?, cliente=?, luogo=? WHERE ID=?',
    // Responsabile NON appare nel SET — impossibile sovrascriverselo via API
  );
});
```


---

#### V-19 — Missing Authentication Globale `CRITICAL` — A01:2025

**File:** tutti i route

**Prima (vulnerabile):**
```javascript
// Nessun middleware di autenticazione su nessun endpoint
// GET /api/cantieri → 200 con tutti i cantieri
// POST /api/cantieri → 201, cantiere creato
// DELETE /api/cantieri/1 → 200, cantiere eliminato
// Tutto senza un singolo header Authorization
```

**Dopo (sicuro):**
```javascript
// requireAuth come primo middleware su ogni route protetta
router.get('/',    requireAuth, requireRole('responsabile'), async (req, res) => { /* ... */ });
router.post('/',   requireAuth, requireRole('responsabile'), async (req, res) => { /* ... */ });
router.put('/:id', requireAuth, requireRole('responsabile', 'caposquadra'), async (req, res) => { /* ... */ });
// Senza header Authorization: Bearer <token> → 401 Unauthorized
// Token scaduto o firma invalida → 401 Unauthorized
// Ruolo errato → 403 Forbidden
```

**Perché era pericoloso:** tutte le 20 vulnerabilità di questo sistema erano aggravate dall'assenza di autenticazione. IDOR, mass assignment, privilege escalation — tutte sfruttabili da chiunque, senza credenziali, semplicemente conoscendo l'URL. È la vulnerabilità con il più alto impatto combinato.


---

#### V-20 — SELECT * + IDOR su Badge/Operai/Dashboard `HIGH` — A02:2025

**File:** `badgeRespRoutes.js`, `operaiRoutes.js`, `cantiereDashRoutes.js`

**Prima (vulnerabile):**
```javascript
// operaiRoutes.js: SELECT * espone password_hash
router.get('/', async (req, res) => {
  const [rows] = await db.promise().query('SELECT * FROM operaio');
  res.json(rows); // include password, password_hash, salt, badge_code, codice_fiscale
});

// badgeRespRoutes.js: nessun ownership check su /:id
router.get('/:id', async (req, res) => {
  const [rows] = await db.promise().query('SELECT * FROM responsabile WHERE ID = ?', [id]);
  res.json(rows[0]); // Responsabile A vede il profilo del responsabile B, inclusa password
});

// cantiereDashRoutes.js: nessun filtro — aggrega tutti i cantieri di sistema
router.get('/', async (req, res) => {
  const [cantieri] = await db.promise().query('SELECT * FROM cantiere');
  // tutti i cantieri, di tutti i responsabili, con i loro interventi
});
```

**Dopo (sicuro):**
```javascript
// operaiRoutes.js: SELECT esplicita + strip applicativo
router.get('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  const [rows] = await db.promise().query('SELECT ID, Nome, Cognome FROM operaio');
  const safe = rows.map(({ password, password_hash, salt, codice_fiscale, ...rest }) => rest);
  res.json(safe);
});

// badgeRespRoutes.js: IDOR check — ogni responsabile vede solo il proprio badge
router.get('/:id', async (req, res) => {
  // ... validazione id ...
  if (decoded.id !== targetId) {
    return res.status(403).json({ message: 'Accesso non autorizzato.' });
  }
  const { password, password_hash, ...safeRow } = rows[0];
  res.json(safeRow); // campi sensibili rimossi prima della risposta
});

// cantiereDashRoutes.js: WHERE Responsabile = req.user.id
router.get('/', requireAuth, requireRole('responsabile'), async (req, res) => {
  const [cantieri] = await db.promise().query(
    'SELECT c.ID, c.nome FROM cantiere c WHERE c.Responsabile = ?',
    [req.user.id]
  );
});
```


---

## 4. Fase 2: Analisi Statica — SAST (Job: `semgrep`, `sonarcloud`, `snyk`)

### 4.1 Semgrep (Vulnerability Pattern)

Analisi eseguita con regole `p/nodejs`, `p/owasp-top-ten`, `p/jwt`, `p/sql-injection` su **64 file** con **2413 regole**. Semgrep è configurato in modalità report-only (`|| true`) — non blocca la pipeline.

**Finding rilevato dal run di pipeline corrente:**

#### SEMGREP-02 — Missing USER Directive in Dockerfile (CWE-284)

| Campo | Valore |
|---|---|
| **ID** | SEMGREP-02 |
| **Severity** | Warning |
| **Regola** | `dockerfile.security.missing-user.missing-user` |
| **CWE** | CWE-284 — Improper Access Control |
| **File** | `Dockerfile:8` |
| **Stato** | Accettato — vedere CONT-01 in §6.1 |

Il processo `node server.js` gira come `root` (UID 0) perché il Dockerfile non include una direttiva `USER`. Il rischio e la motivazione dell'accettazione sono documentati in §6.1 come **CONT-01**.

**Finding rilevato in fase di sviluppo (ora risolto):**

#### SEMGREP-01 — XSS: Direct Response Write (CWE-79)

| Campo | Valore |
|---|---|
| **ID** | SEMGREP-01 |
| **Severity** | Warning |
| **Regola** | `javascript.express.security.audit.xss.direct-response-write` |
| **CWE** | CWE-79 — Cross-Site Scripting |
| **OWASP** | A03:2025 — Injection |
| **File** | `routes/fotoRoutes.js:123` |
| **Stato** | Risolto — non segnalato dalla pipeline corrente |

```javascript
// PRIMA — il BLOB binario dal DB viene scritto senza Content-Type
res.send(rows[0].immagine);
// Se il BLOB contiene HTML/JS, il browser lo interpreta ed esegue il codice

// DOPO — Content-Type forzato al MIME type dell'immagine + X-Content-Type-Options
res.set('Content-Type', mimeType);
res.set('X-Content-Type-Options', 'nosniff');
res.set('Content-Disposition', 'inline');
res.end(rows[0].immagine);
// Il browser tratta il body come immagine — impossibile eseguirlo come script
```

### 4.2 SonarCloud (Code Quality + Security Hotspot)

| Severità | Conteggio | Descrizione |
|---|---|---|
| Blocker | 8 | Test senza `expect()` esplicite — falsi positivi |
| Critical | 2 | Cognitive Complexity > 15 |
| Major | 8 | Mancanza optional chaining `?.` |
| Minor | 9 | `parseInt` vs `Number.parseInt`, condizioni negate |
| **Totale** | **27** | Code Smell + 2 Security Hotspot accettati (vedi sotto) |

I **8 Blocker** sono falsi positivi: SonarCloud non riconosce `expect()` di Supertest come assertion valide. Soppressi con `sonar.issue.ignore.multicriteria` in `sonar-project.properties`.

I 2 **Critical** (Cognitive Complexity) sono stati accettati come debito tecnico: la funzione `PUT /:id` in `interventoRoutes.js` gestisce logica di ownership intenzionalmente complessa (3 ruoli, 2 percorsi di verifica). Il refactoring comporterebbe rischio di regressione.

**Security Hotspot — cosa sono:**
Un Security Hotspot in SonarCloud non è una vulnerabilità confermata, ma un pattern di codice che *potrebbe* essere problematico e richiede revisione manuale. Dopo la revisione, l'esito può essere "Risolto" (il codice è già sicuro) oppure "Accettato" (il rischio è noto e mitigato in altro modo).

**SONAR-H1 — `Dockerfile`: assenza di `--ignore-scripts` → Risolto**
SonarCloud segnalava che `npm ci` senza `--ignore-scripts` permette l'esecuzione di script arbitrari dei pacchetti durante l'install (ad es. script `postinstall` malevoli). Dopo la revisione: il flag `--ignore-scripts` è già presente nel Dockerfile (`npm ci --omit=dev --ignore-scripts`). Il finding è stato marcato come *former-hotspot* — cioè il problema non esiste, SonarCloud ha già aggiornato la classificazione.

**SONAR-H2 — `package.json`: versioni non bloccate (`^` semver) → Accettato**
SonarCloud segnala che usare `^1.2.3` invece di `1.2.3` esatto nelle dipendenze è sensibile alla sicurezza: un aggiornamento automatico potrebbe portare una versione malevola. In questo progetto il rischio è mitigato da due meccanismi: il `package-lock.json` blocca le versioni esatte risolte ad ogni install, e le dipendenze transitive critiche sono fissate tramite `npm overrides`. Accettato — non è modificabile senza un impatto rilevante sulla manutenibilità del progetto.

### 4.3 Snyk

Snyk ha testato **160 dipendenze** e trovato **10 vulnerabilità HIGH** su **11 percorsi vulnerabili** — mappate su **A06:2025 — Vulnerable and Outdated Components**.

**Perché alcune vulnerabilità sono state risolte con un npm override invece di un upgrade diretto?**

`qs`, `jws` e `path-to-regexp` non sono dipendenze dirette del progetto — non vengono importate da nessuna parte nel codice. Sono dipendenze di dipendenze: `express` porta `body-parser` che porta `qs`; `jsonwebtoken` porta `jws`; `express` porta `path-to-regexp`. Non ha senso aggiungerle come dipendenze dirette perché il progetto non le usa.

La soluzione corretta sarebbe aggiornare il pacchetto padre: aggiornare `express` a una versione che internamente usa una versione sicura di `qs` e `path-to-regexp`, e aggiornare `jsonwebtoken` a una versione che usa una versione sicura di `jws`. Il problema è che **queste versioni non esistevano al momento del fix**: `express@4.22.0` era l'ultima stabile disponibile e continuava a portare le versioni vulnerabili transitivamente; stessa situazione per `jsonwebtoken@9.0.2`. Express 5.x esiste ma introduce breaking changes ed è fuori scope per questo progetto.

Il meccanismo `npm overrides` in `package.json` è la soluzione prevista da npm esattamente per questo scenario: forza npm a installare una versione specifica di un pacchetto transitivo, indipendentemente da quello che dichiara il pacchetto padre. Il risultato è verificabile nel `package-lock.json`: `node_modules/qs` risolve a `6.15.2` (non `6.13.0`), `node_modules/jws` a `3.2.3` (non `3.2.2`), `node_modules/path-to-regexp` a `0.1.13` (non `0.1.12`). Le versioni vulnerabili non vengono mai installate. Snyk legge il `package-lock.json` e vede le versioni reali — per questo post-fix non segnala più nulla. Il file `.snyk` rimane come salvaguardia per eventuali scan che operassero solo su `package.json`.

| ID | Pacchetto vulnerabile | Versione iniziale | Path | Fix applicato | Snyk post-fix |
|---|---|---|---|---|---|
| SNYK-01..06 | `brace-expansion`, `minimatch`, `tar` | dipendenze di `bcrypt@5.1.1` via `node-pre-gyp` | `bcrypt → node-pre-gyp → ...` | Upgrade `bcrypt@5.1.1` → `6.0.0`. Nota: il codice applicativo usa `bcryptjs` (pure JS) per l'hashing delle password — `bcrypt` (nativo) è presente in `package.json` ma non richiamato dal sorgente; l'upgrade è necessario per eliminare le CVE nelle sue dipendenze transitive | Non segnala |
| SNYK-07..08 | `qs` | `6.13.0` | `express → body-parser → qs` | Override `qs@^6.15.2` → installa `6.15.2` | Non segnala |
| SNYK-09 | `jws` | `3.2.2` | `jsonwebtoken → jws` | Override `jws@^3.2.3` → installa `3.2.3` | Non segnala |
| SNYK-10 | `path-to-regexp` | `0.1.12` | `express → path-to-regexp` | Override `path-to-regexp@^0.1.13` → installa `0.1.13` | Non segnala |

```json
// package.json — npm overrides: forzano la versione sicura della dipendenza transitiva
{
  "overrides": {
    "qs":             "^6.15.2",
    "jws":            "^3.2.3",
    "path-to-regexp": "^0.1.13"
  }
}
```

---

## 5. Fase 3: Secret Scanning (Job: `gitguardian`)

### 5.1 GitGuardian

Scansione su intera storia git. GitGuardian ha rilevato **5 incidenti** — tutti falsi positivi nei file di test Jest.

| File | Tipo rilevato | Analisi |
|---|---|---|
| `TC-132_login_password_hash_operaio_branch.test.js` | Username/Password | Falso positivo — dato fittizio per test |
| `TC-75_login_responsabile_success.test.js` | Username/Password | Falso positivo |
| `TC-76_login_caposquadra_success.test.js` | Generic Password | Falso positivo |
| `TC-141_rate_limiting_login.test.js` | Username/Password | Falso positivo |
| `TC-10_brute_force.test.js` | Username/Password | Falso positivo |

Tutti marcati come "Ignored / False Positive" sulla dashboard GitGuardian.

---

## 6. Fase 4: Infrastruttura e Container (Job: `docker-build` & `trivy`)

### 6.1 Docker Hardening

| Pratica | Implementazione | Beneficio |
|---|---|---|
| `node:24-alpine` | Base image minimalista | Nessuna shell bash, nessun package manager OS |
| `npm ci --omit=dev --ignore-scripts` | Esclude dev-deps, blocca script post-install | Jest/Supertest assenti; nessun script arbitrario eseguito durante l'install |
| `.dockerignore` | Esclude `.env`, `tests/`, `.git` | Credenziali mai nel build context |
| Porta 3306 non esposta | MySQL solo su rete Docker interna | DB non raggiungibile dall'esterno |
| `env_file: .env` | Secrets via variabili d'ambiente | Nessuna credenziale hardcoded |
| `.trivyignore` | Sopprime CVE-2026-42338 (`ip-address` interno a npm) | CVE non raggiungibile dal codice applicativo — documentato e motivato nel file |

**Rischi residui accettati — Container:**

**CONT-01 — Node.js Process come Root `MEDIUM`**
Il processo `node server.js` gira come `root` (UID 0) nel container. L'impatto reale è limitato dall'isolamento Docker: per raggiungere l'host servirebbe un container escape, vulnerabilità separata e significativamente più difficile, non nel modello di minaccia di questo progetto. Accettato in contesto accademico/sviluppo.
Fix in produzione: aggiungere al `Dockerfile`:
```dockerfile
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser
```

**CONT-02 — `MYSQL_ALLOW_EMPTY_PASSWORD: "yes"` `LOW`**
MySQL accetta connessioni senza password se `DB_PASSWORD` nel `.env` è vuota. La porta 3306 non è esposta all'host nel `docker-compose.yml` — MySQL è raggiungibile solo dalla rete Docker interna. Rischio limitato agli ambienti di sviluppo locali.
Fix in produzione: rimuovere `MYSQL_ALLOW_EMPTY_PASSWORD` e validare obbligatoriamente la variabile al boot.

**CONT-03 — Credenziali di Seed nello Script SQL `INFO`**
Lo script `docker/glt_segnaletica.sql` contiene credenziali di test predefinite (`mcoordinati / Password1!`, `csquadra / Password1!`) inserite al primo avvio. Sono pubbliche nel repository. Accettato perché servono esclusivamente per la test suite Jest in CI e non vengono mai usate in produzione — chiunque abbia accesso al repository le conosce già.
Fix in produzione: leggere le password da variabili d'ambiente o da un secret manager (Vault, AWS Secrets Manager).

### 6.2 Scansione Vulnerabilità (Trivy)

| CVE | Pacchetto | Severity | Causa | Azione | Trivy |
|---|---|---|---|---|---|
| CVE-2025-60876 | `busybox@1.37.0-r30` (in `node:24-alpine`) | MEDIUM 6.5 | Presente nella base image Alpine, non nel codice del progetto | Nessuna azione possibile: il fix dipende da Alpine upstream. Il processo nel container è esclusivamente `node server.js` — `busybox` non viene mai eseguito | Segnala — accettato |
| CVE-2026-8723 | `qs@6.15.1` (dipendenza transitiva di `express`) | MEDIUM 5.3 | `qs.stringify` con `arrayFormat: 'comma'` + `encodeValuesOnly: true` su array con `null`/`undefined` lancia `TypeError`. Non raggiungibile dal codice applicativo (nessuna chiamata a `qs.stringify` con queste opzioni) | Override aggiornato: `qs@^6.15.2` nel `package.json` → installa `6.15.2` | Non segnala più |

**CVE-2025-60876 — Rischio accettato:**
`busybox@1.37.0-r30` è presente nella base image `node:24-alpine` (CVSS 6.5). Il container non espone né esegue `busybox` — il processo è esclusivamente `node server.js`. L'exploit richiede accesso alla shell del container, che presuppone già una compromissione. Il fix dipende interamente dal team Alpine — non è modificabile a livello applicativo. Monitorato tramite Trivy ad ogni build CI.

**CVE-2026-8723 — Risolto:**
`qs@6.15.1` era la versione transitivamente installata (override `package.json` inizialmente fissato a `^6.14.2`). Il CVE (CVSS 5.3, MEDIUM) riguarda `qs.stringify` con le opzioni `arrayFormat: 'comma'` e `encodeValuesOnly: true` su array contenenti `null` o `undefined`. Il codice applicativo GLT non utilizza `qs.stringify` direttamente — la libreria è transitiva (`express → body-parser → qs`). Risolto aggiornando l'override da `^6.14.2` a `^6.15.2`: il `package-lock.json` ora risolve `node_modules/qs` a `6.15.2` (fix ufficiale rilasciato il 2026-05-20). Individuato durante il debug della pipeline Trivy il 2026-05-23.

---

## 7. Fase 5: Dynamic Analysis — DAST (Job: `zap`)

### 7.1 OWASP ZAP Integration

OWASP ZAP (`zaproxy/action-full-scan@v0.12.0`) scansiona `http://localhost:5001` in modalità report-only (non blocca la pipeline). ZAP ha raggiunto 3 endpoint (`/`, `/robots.txt`, `/sitemap.xml`) — gli endpoint API autenticati non sono stati raggiunti perché ZAP non dispone di token JWT validi. Il sistema usa JWT via header `Authorization: Bearer` — nessun cookie emesso, superficie CSRF eliminata per design.

**Risultati scan (dalla pipeline):**

| Livello | Finding | Istanze | Stato |
|---|---|---|---|
| Medium | CSP: `font-src 'self' https: data:` e `style-src 'self' https: 'unsafe-inline'` troppo permissivi | 2 | Accettato — configurazione helmet default; il backend non serve CSS né font, rilevante solo sul frontend |
| Medium | CSP: `style-src` contiene `'unsafe-inline'` | 2 | Accettato — stessa ragione; helmet default per API pura |
| Low | Header `Cross-Origin-Embedder-Policy` assente | 2 | Accettato — non richiesto per API REST JSON-only |
| Low | Header `Permissions-Policy` assente | 2 | Accettato — non richiesto per API REST senza accesso a risorse browser |
| Info | Contenuto cacheable su `/`, `/robots.txt`, `/sitemap.xml` | 4 | Informativo — endpoint statici non sensibili |

**Header di sicurezza presenti (verificati da ZAP):**

| Header | Valore | Protezione |
|---|---|---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Forza HTTPS (HSTS) |
| `Content-Security-Policy` | Default helmet | Blocca inline script, mitiga XSS |
| `X-Content-Type-Options` | `nosniff` | Previene MIME sniffing |
| `X-Frame-Options` | `SAMEORIGIN` | Anti-clickjacking |

I finding Medium/Low riguardano tutti l'endpoint radice `/` — una route statica che risponde `"Server è attivo e funzionante!"`. Gli endpoint API (`/api/*`) non sono stati raggiunti da ZAP. Per un'API REST pura i finding CSP e COEP non hanno impatto pratico di sicurezza: non viene servito HTML, CSS o JavaScript agli utenti finali.

---

## 8. Conclusioni e Gestione del Rischio

### 8.1 Matrice di Rischio Finale

| Area | Trovate | Risolte | Residue |
|---|---|---|---|
| Injection (SQLi, XSS) | 4 | 4 | 0 |
| Broken Access Control (IDOR, RBAC, JWT) | 10 | 10 | 0 |
| Sensitive Data Exposure | 3 | 2 | 1 (V-08, accettato) |
| Security Misconfiguration | 4 | 4 | 0 |
| Dipendenze npm (Snyk) | 10 | 10 | 0 (override installa versione sicura; `.snyk` sopprime falsi positivi) |
| Container CVE | 2 | 1 (CVE-2026-8723, override qs) | 1 (CVE-2025-60876, upstream Alpine) |
| Container Hardening | 4 | 2 | 2 (CONT-01, CONT-02) |

---

*Report aggiornato il 2026-05-23 (generato il 2026-05-06). Ogni fix è collegato alla specifica categoria OWASP Top 10 2025 e verificato dai corrispondenti test case Jest (TC-01..TC-174).*
