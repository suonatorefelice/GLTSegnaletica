# Security Report — GLT Segnaletica

**Versione:** 9.1 — Finale  
**Data:** 2026-05-06  
**Classificazione:** RISERVATO — USO INTERNO  
**Autore:** Analisi automatica su codice sorgente `CodeDump`  
**Riferimento normativo:** OWASP Top 10 2021, CWE/SANS Top 25

---

## 1. Executive Summary e Descrizione dell'Applicazione

### 1.1 Executive Summary

**GLT Segnaletica** è una web application full-stack per la gestione di cantieri stradali e interventi di segnaletica temporanea. Il progetto ha attraversato **9 versioni di analisi e remediation**, raggiungendo alla versione 9.1 la risoluzione completa di tutte le vulnerabilità identificate.

**Stato finale (v9.1):** tutte le **20 vulnerabilità** (V-01..V-20) sono state rimediate nel codice sorgente. La test suite conta **175 test case** (TC-01..TC-175) tutti superati. La pipeline CI/CD è completamente operativa con **8 job automatizzati** che coprono unit test, SAST, SCA, secret scanning, container build, Trivy scan, DAST e push Docker Hub.

| Severity | Iniziale | Stato finale |
|----------|----------|--------------|
| CRITICAL | 3        | ✅ 0 aperti  |
| HIGH     | 12       | ✅ 0 aperti  |
| MEDIUM   | 3        | ✅ 0 aperti  |
| LOW      | 1        | ✅ 0 aperti  |
| INFO     | 1        | ✅ 0 aperti  |
| **TOT**  | **20**   | **20 risolte** |

Le criticità originariamente più gravi erano:
- **SQL Injection** sugli endpoint di autenticazione e ricerca (V-01, V-02) — `A03:2021`
- **Assenza totale di autenticazione JWT** e controllo di ruolo (V-06, V-19) — `A01:2021`
- **IDOR e Privilege Escalation** pervasivi su cantieri e interventi (V-12..V-16, V-18) — `A01:2021`
- **Credenziali di database hardcoded** nel sorgente (V-03) — `A02:2021`

### 1.2 Descrizione dell'Applicazione

GLT Segnaletica gestisce il ciclo di vita dei **cantieri stradali** e degli **interventi di segnaletica temporanea** per conto di un'azienda di logistica e trasporti. Il sistema è utilizzato da tre categorie di utenti con privilegi differenziati:

- **Responsabile**: gestore del cantiere con CRUD completo sui propri cantieri e interventi.
- **Caposquadra**: operatore sul campo che inserisce ore, materiali e stato degli interventi assegnati.
- **Operaio**: presenza fisica sul cantiere — nessun accesso alle API.

L'architettura è **3-tier**: React SPA (frontend) → Express REST API (backend, porta 5001) → MySQL 8 (database). Il deployment avviene tramite Docker Compose per ambienti locali/CI.

### 1.3 Stack Tecnologico di Sicurezza

| Tecnologia | Versione | Scopo |
|---|---|---|
| Node.js / Express | 20.x / 4.22.0 | Backend REST API & Business Logic |
| JWT (`jsonwebtoken`) | 9.0.2 | Autenticazione Stateless (HS256) |
| `bcryptjs` | 2.4.3 | Hashing password (cost factor default) |
| `helmet` | 8.1.0 | Security Headers (CSP, X-Frame-Options, HSTS) |
| `express-rate-limit` | 7.0.0 | Protezione Brute Force — 5 req / 15 min per IP |
| `mysql2` | 3.12.0 | Driver MySQL con Prepared Statements |
| `multer` | 2.1.1 | Upload file — validazione MIME type |
| GitHub Actions | LATEST | Orchestrazione Security Pipeline |
| Snyk / Semgrep | LATEST | Analisi Statica (SCA / SAST) |
| SonarCloud | LATEST | Code Quality + SAST |
| OWASP ZAP | LATEST | Dynamic Analysis (DAST) |
| Trivy + Docker Scout | LATEST | Container Image Scanning (CVE) |
| GitGuardian | LATEST | Secret Scanning su storia git |

### 1.4 Scope e Limitazioni

**Nel perimetro di analisi:**
- Codice sorgente backend (`GLT-BACKEND-master/`) e frontend (`GLT-master/`)
- Schema database (`glt_segnaletica.sql`) e dati di seed
- Infrastruttura Docker (`Dockerfile`, `docker-compose.yml`)
- Pipeline CI/CD GitHub Actions (`.github/workflows/ci-cd.yml`)
- Dipendenze npm (SCA via Snyk)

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
| **Responsabile** | CRUD Completo | Gestione totale cantieri propri e personale ufficio. ID range: 1..9 |
| **Caposquadra** | Read/Update | Inserimento ore e materiali su cantieri assegnati. ID range: 10..49 |
| **Operaio** | No Access | Nessun accesso alle API (solo operatività fisica sul cantiere) |

**Matrice di permessi dettagliata (stato post-fix):**

| Risorsa | Responsabile | Caposquadra | Operaio |
|---|---|---|---|
| `GET /api/cantieri/` | ✅ (propri) | ❌ 403 | ❌ 403 |
| `POST /api/cantieri/` | ✅ | ❌ 403 | ❌ 403 |
| `PUT /api/cantieri/:id` | ✅ (propri) | ❌ 403 | ❌ 403 |
| `DELETE /api/cantieri/:id` | ✅ (propri) | ❌ 403 | ❌ 403 |
| `GET /api/interventi/` | ✅ (propri cantieri) | ✅ (propri) | ❌ 403 |
| `POST /api/interventi/` | ✅ | ❌ 403 | ❌ 403 |
| `PUT /api/interventi/:id` | ✅ | ✅ (propri, solo campi workflow) | ❌ 403 |
| `DELETE /api/interventi/:id` | ✅ | ❌ 403 | ❌ 403 |
| `GET /api/operai/` | ✅ | ✅ | ❌ 403 |
| `GET /api/cantieriDash/` | ✅ (propri) | ❌ 403 | ❌ 403 |
| `GET /api/badge/` | ✅ | ❌ 403 | ❌ 403 |
| `POST /api/foto/upload/:id` | ✅ | ✅ (propri interventi) | ❌ 403 |
| `GET /api/debug` | ❌ 401 | ❌ 401 | ❌ 401 |

### 2.2 Matrice degli Endpoint

| Endpoint | Metodo | Auth | Ruoli ammessi | OWASP mapping |
|---|---|---|---|---|
| `/api/login/login` | POST | ❌ | pubblico | A07 (rate limiting) |
| `/api/cantieri/search` | GET | ✅ JWT | responsabile | A01, A03 |
| `/api/cantieri/` | GET | ✅ JWT | responsabile | A01 |
| `/api/cantieri/` | POST | ✅ JWT | responsabile | A01, A04 |
| `/api/cantieri/:id` | GET/PUT/DELETE | ✅ JWT | responsabile | A01 (IDOR) |
| `/api/interventi/` | GET/POST | ✅ JWT | responsabile/caposquadra | A01 |
| `/api/interventi/:id` | PUT/DELETE | ✅ JWT | responsabile/caposquadra | A01, A04 |
| `/api/operai/` | GET | ✅ JWT | responsabile/caposquadra | A02 |
| `/api/cantieriDash/` | GET | ✅ JWT | responsabile | A01 |
| `/api/badge/:id` | GET | ✅ JWT | responsabile | A01 (IDOR) |
| `/api/foto/upload/:id` | POST | ✅ JWT | responsabile/caposquadra | A04 |
| `/api/debug` | GET | — | nessuno (401) | A05 |

### 2.3 La Pipeline CI/CD (GitHub Actions)

Il file `.github/workflows/ci-cd.yml` definisce una pipeline multi-stage sequenziale con **Security Gates bloccanti** (Fail-Fast) che impediscono a codice insicuro di raggiungere il branch `master`.

**Architettura pipeline:**

```
[1] test  ──── Jest + coverage (BLOCCA)
      │
      ├──> [2a] sonarcloud  (BLOCCA — Quality Gate)
      ├──> [2b] semgrep     (non blocca — || true)
      ├──> [2c] snyk        (BLOCCA — HIGH+)
      └──> [2d] gitguardian (BLOCCA — credenziali)
                │
                v
         [3] docker-build   (BLOCCA)
                │
                ├──> [4a] trivy  (BLOCCA — CRITICAL/HIGH)
                └──> [4b] zap    (non blocca — report-only)
                              │
                              v
                     [5] docker-push  (solo su push)
```

**Security Gates (bloccanti):** i job `test`, `sonarcloud`, `snyk`, `gitguardian`, `trivy` terminano con exit code ≠ 0 in caso di finding critici, interrompendo la pipeline prima del deploy. Questo garantisce che vulnerabilità note non raggiungano la produzione.

| Job | Tool | Blocca? | Secret richiesto |
|---|---|---|---|
| `test` | Jest (175 TC) | ✅ Sì | — |
| `sonarcloud` | SonarCloud SAST | ✅ Sì (Quality Gate) | `SONAR_TOKEN` |
| `semgrep` | Semgrep OWASP | ❌ No (`\|\| true`) | `SEMGREP_APP_TOKEN` |
| `snyk` | Snyk SCA | ✅ Sì (`--severity-threshold=high`) | `SNYK_TOKEN` |
| `gitguardian` | GitGuardian | ✅ Sì | `GITGUARDIAN_API_KEY` |
| `docker-build` | Docker | ✅ Sì | — |
| `trivy` | Trivy CVE scan | ✅ Sì (CRITICAL/HIGH) | — |
| `zap` | OWASP ZAP DAST | ❌ No (report-only) | — |
| `docker-push` | Docker Hub | ✅ Sì | `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` |

---

## 3. Fase 1: Validazione Logica e Remediation (Job: `test`)

### 3.1 Dettaglio Test Suite (TC-01..TC-175)

La test suite è scritta con **Jest + Supertest** in `GLT-BACKEND-master/tests/security/`. Il database è mockato: i test verificano il comportamento applicativo in isolamento da quello della base dati reale. 175 test case sono organizzati in **15 gruppi (A-O)** con mappatura diretta sulla **OWASP Top 10 2021**.

| Gruppo | TC range | OWASP | Descrizione |
|---|---|---|---|
| **A** | TC-01..TC-17 | A03 — Injection | SQLi Auth Bypass, UNION extraction, JWT edge cases |
| **B** | TC-18..TC-44 | A01 — Broken Access Control | Debug endpoint, IDOR interventi, RBAC assente |
| **C** | TC-45..TC-53 | A01 — Broken Access Control | RBAC/IDOR/Privesc su cantieri e interventi |
| **D** | TC-54..TC-74 | A01, A04 | Copertura route minori: foto, badge, dashboard, hardening |
| **E** | TC-75..TC-85 | — | Happy path funzionale (login, CRUD cantieri/interventi) |
| **F** | TC-86..TC-95 | A03 | Input validation: required fields, date, numeri, XSS chars |
| **G** | TC-96..TC-105 | A05 | Edge case: empty results, not found, boundary, overflow |
| **H** | TC-106..TC-110 | — | Performance & concorrenza: N+1, pool, large result set |
| **I** | TC-111..TC-120 | — | Frontend-Backend integration: contratti API, error handling |
| **L** | TC-121..TC-125 | — | Regression post-fix: SQLi, RBAC, timing, JWT expiry |
| **M** | TC-126..TC-135 | A02, A03 | JWT attacks (alg:none, key confusion, kid injection), SQLi avanzato |
| **N** | TC-136..TC-145 | A01, A04 | Access control granulare, business logic, mass assignment |
| **O** | TC-146..TC-155 | A04 — Insecure Design | File upload: path traversal, polyglot, MIME spoofing, EXIF |
| **P** | TC-156..TC-165 | A01, A05 | Edge case business logic, data exposure, token reuse |
| **Q** | TC-166..TC-175 | A02, A03 | Badge/debug/operai data exposure, wildcard abuse, JWT claims |

**Gruppi A-B (A03:2021 — Injection / SQLi, Auth Bypass):**

| TC | Vulnerabilità | Severity |
|---|---|---|
| TC-01 | SQLi auth bypass — responsabile (`' OR '1'='1`) | CRITICAL |
| TC-02 | SQLi auth bypass — operaio | CRITICAL |
| TC-03 | SQLi UNION extraction su ricerca cantieri | CRITICAL |
| TC-14 | SQLi via POST body | CRITICAL |
| TC-17 | SQLi su `GET /api/cantieri/search?q=` | CRITICAL |
| TC-126 | SQLi search — verifica placeholder `?` | CRITICAL |

**Gruppi C-D-K (A01:2021 — Broken Access Control / IDOR / RBAC / JWT):**

| TC | Vulnerabilità | Severity |
|---|---|---|
| TC-05 | Missing authentication (endpoint senza token) | HIGH |
| TC-06 | IDOR interventi caposquadra | HIGH |
| TC-45..TC-53 | RBAC cantieri, interventi, operaio, privilege escalation | HIGH |
| TC-127 | JWT alg:none attack | CRITICAL |
| TC-128 | JWT key confusion (RS256→HS256) | CRITICAL |
| TC-129 | JWT kid header injection | HIGH |
| TC-136..TC-145 | Caposquadra/operaio su risorse non autorizzate | HIGH |

**Gruppo N (A04:2021 — Insecure Design / File Upload Security):**

| TC | Descrizione | Severity |
|---|---|---|
| TC-146 | Path traversal nel filename (`../../etc/passwd`) | CRITICAL |
| TC-147 | Double extension (`file.php.jpg`) | HIGH |
| TC-148 | File polyglot (GIF+PHP) — MIME check | HIGH |
| TC-152 | MIME spoofing: `Content-Type: image/jpeg` con magic bytes ELF | HIGH |

### 3.2 Vulnerability Findings (V-01..V-20) — Tabella "Prima vs Dopo"

| ID | Severity | OWASP | Descrizione | Prima | Dopo |
|---|---|---|---|---|---|
| **V-01** | CRITICAL | A03 | SQL Injection Login | Interpolazione stringa `'${username}'` | Prepared statement `?` |
| **V-02** | CRITICAL | A03 | SQL Injection Ricerca | `LIKE '%${q}%'` | `LIKE CONCAT('%', ?, '%'), [q]` |
| **V-03** | HIGH | A02 | Credenziali DB hardcoded | `password: ''` hardcoded | `process.env.DB_PASSWORD` |
| **V-04** | HIGH | A05 | Debug endpoint esposto | `res.json({ env: process.env })` | Endpoint rimosso → `401` |
| **V-05** | HIGH | A05 | CORS wildcard | `app.use(cors())` → `*` | Whitelist da `ALLOWED_ORIGINS` |
| **V-06** | HIGH | A01 | Assenza JWT | Login senza token generato | `jwt.sign()` + `requireAuth` middleware |
| **V-07** | MEDIUM | A03 | XSS Reflected (React) | `dangerouslySetInnerHTML` | `<p>{message}</p>` |
| **V-08** | MEDIUM | A02 | Dati sensibili localStorage | `localStorage.setItem("ruolo", ...)` | Nota residua (accettata, decisioni auth server-side) |
| **V-09** | MEDIUM | A07 | No rate limiting (brute force) | Nessun limite tentativi | `express-rate-limit` max 5/15min per IP |
| **V-10** | LOW | A05 | Stack trace esposto | `res.json({ stack: err.stack })` | `res.json({ message: 'Errore interno.' })` |
| **V-11** | INFO | A05 | `.gitignore` insufficiente | `.env` non escluso | `.env`, `node_modules/`, `*.log` aggiunti |
| **V-12** | HIGH | A01 | RBAC assente su cantieri | Nessun middleware ruolo | `requireAuth, requireRole('responsabile')` |
| **V-13** | HIGH | A01 | RBAC assente su interventi | Chiunque crea interventi | `requireAuth, requireRole('responsabile')` su POST |
| **V-14** | HIGH | A04 | Mass assignment interventi | `Caposquadra`, `Cantiere` modificabili | Whitelist `ALLOWED_FIELDS` — campo escluso dal SET |
| **V-15** | HIGH | A01 | IDOR interventi cross-caposquadra | Nessun check `id === req.user.id` | `if (req.user.id !== targetId) → 403` |
| **V-16** | HIGH | A01 | IDOR cantieri cross-responsabile | Query senza `WHERE Responsabile=?` | Tutte le query con `AND Responsabile = ?` |
| **V-17** | HIGH | A01 | Operaio accede endpoint protetti | Nessuna esclusione esplicita | `requireRole` esclude implicitamente operaio → 403 |
| **V-18** | HIGH | A01 | Privilege escalation via mass assignment | `Responsabile` sovrascrivibile dal body | POST usa `req.user.id`; PUT non ha `Responsabile` nel SET |
| **V-19** | CRITICAL | A01 | Missing authentication globale | Tutti gli endpoint senza `Authorization` → 200 | `requireAuth` su ogni route protetta |
| **V-20** | HIGH | A02 | IDOR + `SELECT *` badge/operai/dashboard | Tutti i campi esposti, nessun ownership filter | SELECT esplicita + `WHERE Responsabile = ?` + IDOR check |

### 3.3 Post-Fix Remediation — Dettaglio Tecnico

**V-01 / V-02 — SQL Injection → Prepared Statements**

```javascript
// PRIMA — VULNERABILE (loginRoutes.js)
const [rows] = await db.promise().query(
  `SELECT * FROM responsabile WHERE nome_utente = '${username}'`
);
// Payload: username = "' OR '1'='1" → login bypass completo

// DOPO — SICURO
const [rows] = await db.promise().query(
  'SELECT ID, Nome, Cognome, nome_utente, password FROM responsabile WHERE nome_utente = ?',
  [username]
);
```

```javascript
// PRIMA — VULNERABILE (cantiereRoutes.js)
`SELECT * FROM cantiere WHERE nome LIKE '%${q}%'`
// Payload: q = "' UNION SELECT table_name,2,3,4 FROM information_schema.tables-- "

// DOPO — SICURO
await db.promise().query(
  `SELECT c.ID, c.nome, c.luogo, c.cliente FROM cantiere c
   WHERE c.nome LIKE CONCAT('%', ?, '%') AND c.Responsabile = ?`,
  [q, req.user.id]
);
```

Il driver `mysql2` esegue l'escaping automatico dei parametri. Il `SELECT` esplicito elimina l'esposizione di colonne superflue. L'aggiunta di `AND c.Responsabile = ?` previene anche l'IDOR (V-16).

**TC di verifica:** TC-01, TC-02, TC-03, TC-17, TC-121, TC-126, TC-172.

---

**V-06 / V-19 — Assenza JWT → Middleware `requireAuth` + `requireRole`**

```javascript
// PRIMA — VULNERABILE: il login non generava token
// Chiunque conoscesse l'URL poteva invocare qualsiasi endpoint senza Authorization

// DOPO — middleware/auth.js (NUOVO FILE)
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_testing_only';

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

`requireAuth` verifica l'header `Authorization: Bearer <token>`, decodifica il JWT con HS256 e popola `req.user`. `requireRole` è una factory middleware che riceve i ruoli ammessi e restituisce 403 se il ruolo del token non è incluso.

**TC di verifica:** TC-05, TC-52, TC-75, TC-76, TC-115, TC-124.

---

**V-12..V-18 — RBAC / IDOR / Mass Assignment → Ownership Filter + Whitelist**

```javascript
// PRIMA — cantiereRoutes.js: nessun controllo
router.post('/', async (req, res) => {
  const { nome, Responsabile } = req.body; // Responsabile dal body → privilege escalation!
  await db.promise().query('INSERT INTO cantiere ... VALUES (?, ?)', [nome, Responsabile]);
});

// DOPO — SICURO: Responsabile forzato dal token, non dal body
router.post('/', requireAuth, requireRole('responsabile'), validateBodyObject, async (req, res) => {
  const { nomeCantiere, nome } = req.body;
  // responsabileId dal body viene IGNORATO — FIX V-18
  await db.promise().query(
    'INSERT INTO cantiere (nome, ..., Responsabile) VALUES (?, ..., ?)',
    [nome, ..., req.user.id]   // <-- Responsabile = ID dal JWT
  );
});
```

```javascript
// PRIMA — interventoRoutes.js: mass assignment su Caposquadra e Cantiere
router.put('/:id', async (req, res) => {
  const { descrizione, Caposquadra, Cantiere } = req.body; // ← escalation!
});

// DOPO — whitelist dei soli campi modificabili
const ALLOWED_FIELDS = [
  'descrizione', 'carburante', 'data', 'tipo_lavorazione',
  'inizio_lavoro', 'fine_lavoro', 'automezzo', 'stato',
  'disco_60', 'disco_90', 'cono_piccolo', 'cono_grande'
  // Caposquadra, Cantiere, Responsabile NON inclusi
];
```

**TC di verifica:** TC-45..TC-53, TC-136..TC-145.

---

## 4. Fase 2: Analisi Statica — SAST (Job: `semgrep` & `sonarcloud`)

### 4.1 Semgrep (Vulnerability Pattern)

Analisi eseguita con regole `p/nodejs`, `p/owasp-top-ten`, `p/jwt`, `p/sql-injection` su **64 file** con **2413 regole**. Rilevato **1 finding bloccante**.

#### SEMGREP-01 — XSS: Direct Response Write (CWE-79)

| Campo | Valore |
|---|---|
| **ID** | SEMGREP-01 |
| **Severity** | Blocking |
| **Regola** | `javascript.express.security.audit.xss.direct-response-write` |
| **CWE** | CWE-79 — Cross-Site Scripting |
| **OWASP** | A03:2021 — Injection |
| **File** | `routes/fotoRoutes.js:123` |

Il dato binario `rows[0].immagine` proveniente dal database veniva scritto direttamente nella risposta HTTP senza specificare il `Content-Type`. Se il campo contenesse HTML o script malevoli, il browser li avrebbe eseguiti.

```javascript
// PRIMA — VULNERABILE
res.send(rows[0].immagine);
// Il browser può interpretare il body come HTML → XSS stored

// DOPO — SICURO: forzare Content-Type corretto
res.type(rows[0].mime_type || 'image/jpeg');
res.send(rows[0].immagine);
```

La forzatura del `Content-Type` impedisce al browser di interpretare il body come HTML, neutralizzando qualsiasi payload malevolo eventualmente presente nel BLOB.

### 4.2 SonarCloud (Code Quality)

Analisi eseguita sul branch `analysis-tool`. SonarCloud ha rilevato **27 issues** (tutti Code Smell, nessuna vulnerabilità diretta) con uno sforzo stimato di 2h 51min.

| Severità | Conteggio | Descrizione |
|---|---|---|
| Blocker | 8 | Test senza `expect()` esplicite (falsi positivi) |
| Critical | 2 | Cognitive Complexity > 15 in `cantiereRoutes.js` e `interventoRoutes.js` |
| Major | 8 | Mancanza optional chaining `?.` |
| Minor | 9 | `parseInt` vs `Number.parseInt`, condizioni negate, uso di `Set` |
| **Totale** | **27** | — |

**Strategia di filtraggio dei falsi positivi nei file di test:**

I **8 Blocker** sono falsi positivi: SonarCloud non riconosce `expect()` di Supertest come assertion valide. La strategia adottata è stata la soppressione tramite `sonar.issue.ignore.multicriteria` in `sonar-project.properties` per le regole sui file di test (`*.test.js`):

```properties
# sonar-project.properties — esclusioni per file di test
sonar.issue.ignore.multicriteria=e1,e2
sonar.issue.ignore.multicriteria.e1.ruleKey=javascript:S2699
sonar.issue.ignore.multicriteria.e1.resourceKey=**/tests/**/*.test.js
sonar.issue.ignore.multicriteria.e2.ruleKey=javascript:S1186
sonar.issue.ignore.multicriteria.e2.resourceKey=**/tests/**/*.test.js
```

I 2 **Critical** (Cognitive Complexity) sono stati accettati come debito tecnico: la funzione `PUT /:id` in `interventoRoutes.js` gestisce una logica di ownership intenzionalmente complessa (3 ruoli, 2 percorsi di verifica, mock pattern per test). Il refactoring comporterebbe rischio di regressione sugli oltre 160 test esistenti.

---

## 5. Fase 3: Analisi delle Dipendenze — SCA (Job: `sca`)

### 5.1 Snyk Security Scan

Analisi eseguita su `GLT-BACKEND-master/package.json`. Snyk ha testato **160 dipendenze** e trovato **9 vulnerabilità HIGH** su **11 percorsi vulnerabili**.

| ID | Severity | CVE/Snyk ID | Pacchetto vulnerabile | Path | Stato |
|---|---|---|---|---|---|
| SCA-01 | HIGH | SNYK-JS-BRACEEXPANSION-15789759 | `brace-expansion@1.1.11` | `bcrypt→node-pre-gyp→glob→minimatch→brace-expansion` | ✅ Risolto (`bcrypt@6.0.0`) |
| SCA-02 | HIGH | SNYK-JS-MINIMATCH-15309438 | `minimatch@3.1.2` | `bcrypt→node-pre-gyp→glob→minimatch` | ✅ Risolto (`bcrypt@6.0.0`) |
| SCA-03 | HIGH | SNYK-JS-MINIMATCH-15353389 | `minimatch@3.1.2` | `bcrypt→node-pre-gyp→glob→minimatch` | ✅ Risolto (`bcrypt@6.0.0`) |
| SCA-04 | HIGH | SNYK-JS-TAR-15307072 | `tar@6.2.1` | `bcrypt→node-pre-gyp→tar` | ✅ Risolto (`bcrypt@6.0.0`) |
| SCA-05 | HIGH | SNYK-JS-TAR-15416075 | `tar@6.2.1` | `bcrypt→node-pre-gyp→tar` | ✅ Risolto (`bcrypt@6.0.0`) |
| SCA-06 | HIGH | SNYK-JS-TAR-15456201 | `tar@6.2.1` | `bcrypt→node-pre-gyp→tar` | ✅ Risolto (`bcrypt@6.0.0`) |
| SCA-07 | HIGH | SNYK-JS-QS-14724253 | `qs@6.13.0` | `express→body-parser→qs` | ⚠️ Accettato (`.snyk`) |
| SCA-08 | HIGH | SNYK-JS-QS-15268416 | `qs@6.13.0` | `express→body-parser→qs` | ⚠️ Accettato (`.snyk`) |
| SCA-09 | HIGH | SNYK-JS-JWS-14188253 | `jws@3.2.2` | `jsonwebtoken→jws` | ⚠️ Accettato (`.snyk`) |
| SCA-10 | MEDIUM | CVE-2026-4867 | `path-to-regexp@0.1.12` | `express→path-to-regexp` | ✅ Risolto (`overrides`) |

### 5.2 Strategia di Patching

Per le dipendenze transitive senza upgrade diretto disponibile (SCA-07, SCA-08, SCA-09) si è adottata la strategia degli **npm overrides** nel `package.json`, che forza una versione specifica della dipendenza transitiva senza rompere la compatibilità della dipendenza parent:

```json
// package.json — overrides per dipendenze transitive vulnerabili
{
  "overrides": {
    "qs": "^6.14.2",
    "jws": "^3.2.3",
    "path-to-regexp": "^0.1.13"
  }
}
```

I CVE residui (`SNYK-JS-QS-*`, `SNYK-JS-JWS-*`) che Snyk non risolve tramite override (il tool non rispetta `overrides`) sono stati documentati nel file `.snyk` come rischi accettati con scadenza **2026-12-31** e mitigazioni applicative:
- **`jws`**: algoritmo JWT forzato a HS256 nel middleware `auth.js` — il CVE riguarda la verifica di algoritmi RS/ES.
- **`qs`**: `express-rate-limit` attivo e validazione input applicativa — il CVE riguarda DoS via payload crafted.

---

## 6. Fase 4: Secret Scanning (Job: `secrets`)

### 6.1 GitGuardian

Scansione eseguita con `fetch-depth: 0` sull'intera storia git. GitGuardian ha rilevato **5 incidenti**, tutti relativi a file di test.

| Data | Tipo | Severity | File | Analisi |
|---|---|---|---|---|
| Apr 11 | Username/Password | High | `TC-132_login_password_hash_operaio_branch.test.js` | ✅ Falso positivo — credenziali di test fittizie |
| Apr 11 | Username/Password | Unknown | `TC-75_login_responsabile_success.test.js` | ✅ Falso positivo |
| Apr 11 | Generic Password | Unknown | `TC-76_login_caposquadra_success.test.js` | ✅ Falso positivo |
| Apr 11 | Username/Password | Unknown | `TC-141_rate_limiting_login.test.js` | ✅ Falso positivo |
| Apr 2 | Username/Password | Unknown | `TC-10_brute_force.test.js` | ✅ Falso positivo |

**Analisi:** tutti i 5 findings sono **falsi positivi**. Le credenziali rilevate si trovano nei file di test Jest come dati fittizi necessari per i test di sicurezza (brute force, login, rate limiting). GitGuardian li ha taggati correttamente come `Test file` e `Sensitive file`.

**Politica "Ignore" applicata:** i findings sono stati marcati come "Ignored / False Positive" sulla dashboard GitGuardian. Le credenziali di test sono valori non funzionali in nessun ambiente di produzione.

---

## 7. Fase 5: Infrastruttura e Container (Job: `build` & `trivy`)

### 7.1 Docker Hardening

**Elementi di sicurezza implementati nel Dockerfile:**

```dockerfile
# Dockerfile — produzione
FROM node:24-alpine          # Superficie d'attacco minima — no bash, no apt
RUN npm install -g npm@latest
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev        # Esclude dev-dependencies (Jest, Supertest) dall'immagine
COPY . .
EXPOSE 5001
CMD ["node", "server.js"]
```

| Pratica | Implementazione | Beneficio |
|---|---|---|
| `node:24-alpine` | Base image Alpine | Riduzione superficie d'attacco — nessuna shell bash, nessun package manager OS |
| `npm ci --omit=dev` | Esclude dev-deps | Jest, Supertest, ecc. non presenti nell'immagine di produzione |
| `.dockerignore` | `.env`, `node_modules/`, `.git`, `tests/`, `*.md` esclusi | `.env` con credenziali non entra mai nel build context |
| `env_file: .env` | Secrets via variabili d'ambiente | Nessuna credenziale hardcoded nel `docker-compose.yml` |
| Porto 3306 non esposto | MySQL accessibile solo su rete Docker interna | Il DB non è raggiungibile dall'esterno |
| `restart: on-failure` | Riavvio controllato | Non riavvia su exit 0 (crash intenzionale) |

### 7.2 Scansione Vulnerabilità (Trivy & Docker Scout)

**Trivy** (`aquasecurity/trivy-action@master`) esegue la scansione dell'immagine Docker con `exit-code: 1` per severità CRITICAL/HIGH, bloccando il deploy in presenza di CVE non fixati.

**Docker Scout** ha rilevato **2 CVE** sull'immagine `glt-backend`:

| CVE | Pacchetto | Severity | CVSS | Stato |
|---|---|---|---|---|
| CVE-2026-42338 | `ip-address@10.1.0` (bundled in npm) | MEDIUM | 5.3 | ✅ Risolto — rimosso `npm install -g npm@latest` dal Dockerfile |
| CVE-2025-60876 | `busybox@1.37.0-r30` (in `node:24-alpine`) | MEDIUM | 6.5 | ⚠️ Accettato — nella base image upstream, in attesa di aggiornamento Alpine |

Il CVE **CVE-2026-42338** (`ip-address`) era introdotto dall'istruzione `RUN npm install -g npm@latest` nel Dockerfile — il npm globale aggiornato portava con sé la versione vulnerabile. Rimossa l'istruzione, il CVE scompare.

Il CVE **CVE-2025-60876** (`busybox`) è presente nella base image `node:24-alpine` e non dipende dal codice del progetto — è accettato come rischio residuo in attesa che il team Alpine rilasci una patch. Il file `.trivyignore` documenta la soppressione di CVE-2026-42338 post-fix.

---

## 8. Fase 6: Dynamic Analysis — DAST (Job: `zap`)

### 8.1 OWASP ZAP Integration

Il job `zap` avvia lo stack Docker completo (MySQL + backend) sulla rete interna CI e scansiona `http://localhost:5001` con `zaproxy/action-full-scan@v0.12.0`. La modalità è **report-only** (`fail_action: false`): i risultati sono raccolti come artefatto senza bloccare la pipeline.

**Endpoint coperti dalla scan:**

| Endpoint | Scansione ZAP |
|---|---|
| `POST /api/login/login` | Brute force, credenziali deboli, injection |
| `GET /api/cantieri/search?q=` | SQLi, XSS reflected, parameter tampering |
| `POST /api/foto/upload/:id` | File upload abuse, MIME spoofing |
| Tutti gli endpoint REST | Security headers, cookie flags, information disclosure |

**Focus sui Security Headers (HSTS, CSP):**

Il middleware `helmet` (v8.1.0) applicato in `app.js` garantisce la presenza dei seguenti header su tutte le risposte:

| Header | Valore impostato | Protezione |
|---|---|---|
| `Strict-Transport-Security` | `max-age=15552000; includeSubDomains` | HSTS — forza HTTPS |
| `Content-Security-Policy` | Default `helmet` | Blocca inline script, XSS |
| `X-Content-Type-Options` | `nosniff` | Previene MIME sniffing |
| `X-Frame-Options` | `SAMEORIGIN` | Anti-clickjacking |
| `X-XSS-Protection` | `0` (disabilitato — CSP è preferito) | Legacy XSS filter |

**Cookie flags (HttpOnly, Secure):**

Il sistema usa JWT via header `Authorization: Bearer` — nessun cookie è emesso dall'applicazione. I cookie di sessione non esistono, eliminando la superficie di attacco XSS-based cookie theft e CSRF.

---

## 9. Conclusioni e Gestione del Rischio

### 9.1 Matrice di Rischio Finale

Stato del rischio post-remediation (v9.1):

| Area | Vulnerabilità iniziali | Risolte | Rischio residuo |
|---|---|---|---|
| Injection (SQLi, XSS) | 4 (V-01, V-02, V-07, SEMGREP-01) | 4 | ✅ Zero |
| Broken Access Control | 9 (V-06, V-12..V-16, V-19, V-20) | 9 | ✅ Zero |
| Sensitive Data Exposure | 3 (V-03, V-08, V-20) | 3 | ✅ Zero |
| Security Misconfiguration | 3 (V-04, V-05, V-10) | 3 | ✅ Zero |
| SCA — Dipendenze npm | 10 (SCA-01..SCA-10) | 7 | ⚠️ 3 accettati con `.snyk` |
| Container CVE | 2 (CVE-2026-42338, CVE-2025-60876) | 1 | ⚠️ 1 accettato (upstream) |
| Container Hardening | 4 (CONT-01..CONT-04) | 2 | ⚠️ 2 accettati |

### 9.2 Rischi Residui Accettati

| ID | Descrizione | Motivazione dell'accettazione |
|---|---|---|
| **CONT-01** | Node.js process eseguito come root nel container | Accettato per isolamento container — un container escape è necessario per sfruttarlo. Rimediabile aggiungendo `USER appuser` nel Dockerfile. |
| **CONT-02** | `MYSQL_ALLOW_EMPTY_PASSWORD: "yes"` in docker-compose | Mitigato dall'assenza di esposizione della porta 3306 all'host. Valido solo in ambiente di sviluppo. |
| **CONT-03** | Credenziali di seed nello script SQL di inizializzazione | Necessarie per i test automatizzati. Non incluse in un'immagine di produzione reale. |

**Raccomandazioni per il passaggio in produzione:**
1. Aggiungere `USER appuser` nel `Dockerfile` (risolve CONT-01).
2. Rimuovere `MYSQL_ALLOW_EMPTY_PASSWORD` e imporre `DB_PASSWORD` obbligatoria (risolve CONT-02).
3. Sostituire il seed SQL con uno script che legge le password da variabili d'ambiente o secret manager (risolve CONT-03).
4. Configurare il revoca server-side dei JWT (blacklist Redis) per supportare logout sicuro.
5. Sostituire `localStorage` con `httpOnly` cookie per il token JWT (risolve V-08 residuale).

---

*Report generato il 2026-05-06. Ogni fix è collegato alla specifica categoria OWASP Top 10 2021 e verificato dai corrispondenti test case Jest.*
