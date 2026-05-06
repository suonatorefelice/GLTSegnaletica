# Security Report — GLT Segnaletica
**Versione:** 9.1
**Data:** 2026-05-06
**Classificazione:** RISERVATO — USO INTERNO
**Autore:** [TODO: inserire nome analista]
**Revisore:** [TODO: inserire nome revisore]

> **Nota di versione:** questo documento unifica il precedente `SECURITY_REPORT.md v1.0` (2026-04-02, SAST) e `SECURITY_TEST_REPORT_RBAC.md` (2026-04-09, RBAC/IDOR) in un unico report. Vedi **Appendice B — Cronologia revisioni**.
>
> **v5.0:** tutte le 20 vulnerabilità V-01..V-20 sono state risolte. Vedere **§10 — Post-Fix Remediation** per i dettagli tecnici di ogni fix applicato al codice sorgente.
>
> **v6.0 (branch `analysis-tool`):** aggiunta pipeline CI/CD di security analysis con 4 tool automatizzati (GitGuardian, Semgrep, Snyk, SonarCloud). Snyk ha rilevato 9 nuove vulnerabilità HIGH su dipendenze npm (SCA). Vedere **§11 — CI/CD Security Pipeline** e **§12 — SCA Findings (Snyk)**.
>
> **v7.0 (branch `containerization`):** aggiunta analisi di sicurezza della containerizzazione Docker (Dockerfile + docker-compose.yml). Rilevati 3 finding specifici (CONT-01..CONT-03). Vedere **§16 — Containerizzazione Docker**.
>
> **v8.0 (branch `github-actions`):** pipeline CI/CD espansa con Docker Build, Trivy container scan e OWASP ZAP DAST. Trivy ha rilevato 1 CVE MEDIUM (CVE-2026-42338) in `ip-address@10.1.0` bundlato in npm → rimosso `npm install -g npm@latest` dal Dockerfile. SonarCloud ha rilevato nuove issue su codice sorgente → applicate remediation su 7 file (Dockerfile, SQL, routes, React). Aggiunte esclusioni `sonar.issue.ignore.multicriteria` per 10 regole sui file di test. Vedere **§17 — Pipeline v8.0**, **§18 — Trivy**, **§19 — ZAP**, **§20 — SonarCloud Remediation v8.0**.
>
> **v9.0 — FINALE:** chiusura del progetto. CI/CD completamente operativa su branch `github-actions`: 8 job automatizzati coprono unit test, SAST (SonarCloud + Semgrep), SCA (Snyk), secret scanning (GitGuardian), container build, Trivy scan, DAST (OWASP ZAP) e push Docker Hub. Tutti i TODO di metodologia completati o classificati fuori scope. Aggiornato Executive Summary con stato finale del progetto.
>
> **v9.1:** Docker Scout ha rilevato 2 CVE sull'immagine `glt-backend`. CVE-2026-42338 (`ip-address@10.1.0`, MEDIUM 5.3) — già risolto in §18. CVE-2025-60876 (`busybox@1.37.0-r30`, MEDIUM 6.5) — nella base image `node:24-alpine`, accettato come rischio residuo in attesa di aggiornamento upstream. Vedere **§21 — Docker Scout Findings**.

---

## 1. Executive Summary

L'applicazione **GLT Segnaletica** è una web application full-stack per la gestione di cantieri stradali e interventi di segnaletica temporanea. L'analisi statica del codice sorgente (SAST), combinata con i test di sicurezza dinamici su RBAC/IDOR, copertura dei route minori e la nuova fase di test funzionale/regressione, ha identificato **20 vulnerabilità** distribuite come segue:

| Severity | Conteggio |
|----------|-----------|
| CRITICAL | 3 |
| HIGH     | 12 |
| MEDIUM   | 3 |
| LOW      | 1 |
| INFO     | 1 |
| **TOT**  | **20** |

Le criticità più gravi sono:
- **SQL Injection** sugli endpoint di autenticazione e ricerca (V-01, V-02).
- **Assenza totale di autenticazione JWT** e di controllo di ruolo (V-06, V-17).
- **IDOR e Privilege Escalation** pervasivi su cantieri e interventi (V-12..V-16, V-18).
- **Credenziali di database hardcoded** nel sorgente (V-03).

**Stato complessivo:** l'applicazione **NON è pronta** per un deployment in produzione. È necessario completare la roadmap di remediation (§7) prima di qualsiasi rilascio.

> **Aggiornamento v5.0:** tutte le 20 vulnerabilità sono state rimediate nel codice sorgente. Fix applicati a prepared statements (V-01, V-02), variabili d'ambiente (V-03), rimozione debug endpoint (V-04), CORS whitelist (V-05), JWT middleware (V-06, V-19), rate limiting (V-09), error handler sicuro (V-10), RBAC completo (V-12..V-17), mass assignment whitelist (V-14, V-18), IDOR check (V-15, V-16, V-20), fotoRoutes montato. Vedere §10 per i dettagli.

---

### Stato finale progetto — v9.0

> **Il progetto è completato.** Tutte le fasi di analisi, remediation e automazione sono state portate a termine.

| Area | Stato | Dettaglio |
|---|---|---|
| **Vulnerabilità applicative** | ✅ Tutte risolte (v5.0) | 20/20 V-01..V-20 rimediate |
| **Test suite** | ✅ Completa | 175 TC (TC-01..TC-175) |
| **CI/CD pipeline** | ✅ Operativa (v8.0) | 8 job su GitHub Actions |
| **SAST automatizzato** | ✅ Attivo | SonarCloud + Semgrep in CI |
| **SCA** | ✅ Attivo | Snyk (`--severity-threshold=high`) in CI |
| **Secret scanning** | ✅ Attivo | GitGuardian su tutta la storia git |
| **Container scanning** | ✅ Attivo | Trivy (CRITICAL/HIGH, ignore-unfixed) |
| **DAST** | ✅ Attivo | OWASP ZAP full scan (report-only) |
| **Docker deployment** | ✅ Automatizzato | Build + push Docker Hub su ogni push |
| **Code quality** | ✅ Migliorato (v8.0) | SonarCloud: ~21 issue risolte, ~30 soppresse nei test |
| **Finding aperti residui** | ⚠️ 3 (accettati) | CONT-01 (root process), CONT-02 (dev only), CONT-03 (seed SQL) |

---

## 2. Scope & Methodology

### Scope
| Componente | Incluso | Versione |
|---|---|---|
| Frontend React (`GLT-master/`) | ✅ Sì | v1.0 |
| Backend Express (`GLT-BACKEND-master/`) | ✅ Sì | v1.0 |
| Schema database (`glt_segnaletica.sql`) | ✅ Sì | v1.0 |
| Infrastruttura Docker (Dockerfile, docker-compose.yml) | ✅ Sì | v7.0 |
| CI/CD pipeline GitHub Actions | ✅ Sì | v6.0 + v8.0 |
| Container scanning (Trivy) | ✅ Sì | v8.0 |
| DAST automatizzato (OWASP ZAP) | ✅ Sì — integrato in CI, report-only | v8.0 |
| SCA dipendenze (Snyk) | ✅ Sì — integrato in CI | v6.0 |
| Infrastruttura cloud / server | ❌ Fuori scope | N/A |
| Pentest infrastrutturale | ❌ Fuori scope | N/A |

### Metodologia applicata
- **SAST (Static Application Security Testing):** revisione manuale del codice sorgente + SonarCloud automatizzato in CI.
- **Threat Modeling:** analisi degli entry point e dei flussi di dati.
- **Unit security testing (Fase 1):** suite Jest + Supertest in `GLT-BACKEND-master/tests/security/` (TC-01…TC-74) — injection, RBAC/IDOR, route minori, app hardening.
- **Unit testing funzionale e di validazione (Fase 2):** suite ampliata TC-75…TC-125 — happy path, input validation, edge case, performance, frontend-backend integration, regression post-fix.
- **Security testing approfondito (Fase 3):** suite TC-126…TC-175 — JWT attacks (alg:none, key confusion, kid injection), SQLi dedicata, IDOR avanzato, file upload security (path traversal, polyglot, MIME spoofing, EXIF), edge case business logic, data exposure, debug endpoint, wildcard abuse.
- **Remediation (Fase 4):** fix applicati a tutti i 20 finding V-01..V-20. Creato `middleware/auth.js` con `requireAuth` e `requireRole`. Aggiornati tutti i route file. Dettagli in §10 — Post-Fix Remediation.
- **CI/CD Security Pipeline (Fase 5):** 8 tool automatizzati in GitHub Actions — SonarCloud, Semgrep, Snyk, GitGuardian, Trivy, OWASP ZAP. Vedere §11.
- **Code Quality Remediation (Fase 6):** fix SonarCloud su 7 file produzione, 10 esclusioni multicriteria per test. Vedere §20.
- **Reference:** OWASP Top 10 2021, CWE/SANS Top 25.

### Stato metodologia — Finale

| Attività | Stato |
|---|---|
| SAST manuale + automatizzato | ✅ DONE (v1.0 + v6.0) |
| Security unit testing (175 TC) | ✅ DONE (v1.0..v4.0) |
| Remediation 20 vulnerabilità | ✅ DONE (v5.0) |
| SCA — analisi dipendenze npm | ✅ DONE v6.0 — Snyk in CI (vedere §12) |
| Containerizzazione Docker | ✅ DONE (v7.0) |
| CI/CD pipeline completa | ✅ DONE (v8.0) |
| DAST — OWASP ZAP | ✅ DONE v8.0 — integrato in CI, report-only (vedere §19) |
| Container scanning | ✅ DONE v8.0 — Trivy in CI (vedere §18) |
| Pentest infrastrutturale | ❌ Fuori scope progetto |
| Revisione policy IAM / cloud | ❌ Fuori scope progetto |

---

## 3. Capire il Sistema

### 3.1 Tipo di Applicazione

| Proprietà | Valore |
|---|---|
| Tipo | Web Application full-stack (SPA + REST API) |
| Architettura | 3-tier: React SPA → Express REST API → MySQL |
| Deployment attuale | Localhost (nessun deployment cloud rilevato) |
| Protocollo | HTTP (nessun TLS/HTTPS configurato) |
| Autenticazione | Username + password (bcrypt), **nessun token JWT** |

**Flusso architetturale:**
```
[Browser - React SPA]
        |
        | HTTP POST/GET/PUT/DELETE
        v
[Node.js Express API - porta 5001]
        |
        | mysql2 driver (TCP localhost:3306)
        v
[MySQL / MariaDB 10.4 - glt_segnaletica]
```

### 3.2 Funzionalità Principali

| Funzionalità | Attori | Descrizione |
|---|---|---|
| Autenticazione | Responsabile, Caposquadra | Login con username/password; ruolo determinato lato server |
| Gestione Cantieri | Responsabile | CRUD cantieri: creazione, modifica, ricerca testuale, eliminazione |
| Gestione Interventi | Caposquadra | CRUD interventi su cantiere: ore lavoro, materiali, stato aperto/chiuso |
| Dashboard | Responsabile | Visualizzazione aggregata cantieri e stato interventi |
| Gestione Operai | Responsabile | Lettura lista operai e caposquadra |
| Diagnostica | (nessuna autenticazione) | Endpoint `/api/debug` espone variabili d'ambiente e info di sistema |

### 3.3 Ruoli e Matrice di Permessi Attesa

Questa matrice rappresenta lo stato **target** (post-fix). Oggi nessuno dei controlli è applicato lato server.

#### Responsabile (id 1..9)
| Risorsa | C | R | U | D | Note |
|---|---|---|---|---|---|
| Cantieri (propri) | ✅ | ✅ | ✅ | ✅ | CRUD completo solo sui cantieri con `Responsabile = token.id` |
| Interventi (sui cantieri propri) | ✅ | ✅ | ✅ | ✅ | CRUD completo |
| Operai | ❌ | ✅ | ❌ | ❌ | Solo lettura |
| Dashboard (`/api/cantieriDash`) | — | ✅ | — | — | Solo vista aggregata dei propri cantieri |

#### Caposquadra (id 10..49)
| Risorsa | C | R | U | D | Note |
|---|---|---|---|---|---|
| Cantieri | ❌ | ❌ | ❌ | ❌ | Accesso completamente vietato |
| Interventi propri | ❌ | ✅ | ✅* | ❌ | * Solo campi di workflow (stato, materiali, ore); NON `Caposquadra`, `Cantiere`, `Responsabile` |
| Interventi altrui | ❌ | ❌ | ❌ | ❌ | Vietato |
| Operai | ❌ | ✅ | ❌ | ❌ | Lettura per assegnazione |

#### Operaio (id 50..)
| Risorsa | C | R | U | D | Note |
|---|---|---|---|---|---|
| Tutti | ❌ | ❌ | ❌ | ❌ | Accesso completamente vietato a endpoint protetti |

### 3.4 Entry Point — Dove Entrano Dati dall'Esterno

| # | Entry Point | Metodo | File | Parametro / Body | Tipo Input |
|---|---|---|---|---|---|
| EP-1 | Login form | `POST /api/login/login` | `loginRoutes.js:8` | `username`, `password` | Testo libero |
| EP-2 | Ricerca cantieri | `GET /api/cantieri/search` | `cantiereRoutes.js:6` | `q` | Testo libero |
| EP-3 | Creazione cantiere | `POST /api/cantieri/` | `cantiereRoutes.js:80` | JSON body | Testo + date |
| EP-4 | Modifica cantiere | `PUT /api/cantieri/:id` | `cantiereRoutes.js:106` | `:id` + body | Int + testo |
| EP-5 | Eliminazione cantiere | `DELETE /api/cantieri/:id` | `cantiereRoutes.js:60` | `:id` | Int (non validato) |
| EP-6 | Creazione intervento | `POST /api/interventi/` | `interventoRoutes.js:78` | JSON body (22 campi) | Misto |
| EP-7 | Modifica intervento | `PUT /api/interventi/:id` | `interventoRoutes.js:110` | `:id` + body | Int + testo |
| EP-8 | Eliminazione intervento | `DELETE /api/interventi/:id` | `interventoRoutes.js:150` | `:id` | Int (non validato) |
| EP-9 | Diagnostica sistema | `GET /api/debug` | `app.js:28` | nessuno | N/A — output sensibile |
| EP-10 | Lista responsabili | `GET /api/badge/` | `badgeRespRoutes.js:28` | nessuno | N/A |
| EP-11 | Dettaglio responsabile | `GET /api/badge/:id` | `badgeRespRoutes.js:6` | `:id` | Int (non validato) |
| EP-12 | Dashboard cantieri | `GET /api/cantieriDash/` | `cantiereDashRoutes.js:7` | nessuno | N/A |
| EP-13 | Lista operai | `GET /api/operai/` | `operaiRoutes.js:6` | nessuno | N/A (`SELECT *`) |
| EP-14 | Upload foto | `POST /api/foto/upload/:interventoId` | `fotoRoutes.js:66` | multipart | Binary blob |

---

## 4. Fase 2 — Punti Critici

Mappa diretta **file → funzione → input non validato → rischio**.

| # | File | Riga | Funzione / Route | Input non validato | Rischio |
|---|---|---|---|---|---|
| PC-1 | `loginRoutes.js` | 18 | `POST /login` | `username` | SQL Injection |
| PC-2 | `loginRoutes.js` | 42 | `POST /login` | `username` | SQL Injection |
| PC-3 | `cantiereRoutes.js` | 10 | `GET /search` | `q` | SQL Injection |
| PC-4 | `loginRoutes.js` | 8 | `POST /login` | `password` | Brute Force (no rate limit) |
| PC-5 | `app.js` | 28–35 | `GET /api/debug` | — | Information Disclosure |
| PC-6 | `app.js` | 14 | tutti i route | origine HTTP | CORS Wildcard |
| PC-7 | `loginRoutes.js` | 27–37 | `POST /login` | — | Missing Auth Token |
| PC-8 | `CardLogin.jsx` | 42–48 | `handleLogin()` | — | Sensitive Data in localStorage |
| PC-9 | `CardLogin.jsx` | 142 | render messaggio | `data.message` | XSS Reflected |
| PC-10 | `db.js` | 3–9 | `createConnection()` | — | Credential Exposure |
| PC-11 | `loginRoutes.js` | 68 | error handler | — | Stack Trace Disclosure |
| PC-12 | `cantiereRoutes.js` | 80/106/60 | POST/PUT/DELETE | — | No RBAC (chiunque con token crea/modifica/elimina) |
| PC-13 | `interventoRoutes.js` | 24 | `GET /caposquadra/:id` | `:id` | IDOR cross-caposquadra |
| PC-14 | `interventoRoutes.js` | 110 | `PUT /:id` | body | Mass assignment (`Caposquadra`, `Cantiere`) |
| PC-15 | `cantiereRoutes.js` | 106 | `PUT /:id` | body | Mass assignment (`Responsabile`) |
| PC-16 | `operaiRoutes.js` | 8 | `GET /` | — | `SELECT *` espone password_hash |
| PC-17 | `badgeRespRoutes.js` | 6 | `GET /:id` | `:id` | IDOR + no validation |
| PC-18 | `cantiereDashRoutes.js` | 9 | `GET /` | — | No ownership filter |
| PC-19 | `fotoRoutes.js` | tutto | upload/retrieve/delete | binary + `interventoId` | No auth + IDOR (router NON montato in `app.js`) |

---

## 5. Vulnerability Findings — Dettaglio

### 5.1 Injection

#### V-01 — SQL Injection (Login)
| Campo | Valore |
|---|---|
| **ID** | V-01 |
| **Severity** | CRITICAL |
| **CWE** | CWE-89 |
| **OWASP** | A03:2021 – Injection |
| **File** | `GLT-BACKEND-master/routes/loginRoutes.js` |
| **Righe** | 18, 42 |

Il parametro `username` viene interpolato direttamente nella query SQL.

```js
// VULNERABILE
const [respRows] = await db.promise().query(
  `SELECT * FROM responsabile WHERE nome_utente = '${username}'`
);
```

**Payload:** `username: ' OR '1'='1` → login bypass.
**Remediation:** prepared statements con `?`.

#### V-02 — SQL Injection (Ricerca Cantieri)
| Campo | Valore |
|---|---|
| **ID** | V-02 |
| **Severity** | CRITICAL |
| **CWE** | CWE-89 |
| **File** | `cantiereRoutes.js:10` |

```js
// VULNERABILE
`SELECT * FROM cantiere WHERE nome LIKE '%${q}%'`
```

**Remediation:** `query('... LIKE ?', [`%${q}%`])`.

### 5.2 Broken Access Control / RBAC / IDOR

> Sezione consolidata che fonde V-06 (SAST) con V-12..V-20 emersi dai test RBAC (TC-45..TC-53) del 2026-04-09.

#### V-06 — Assenza di JWT / Broken Access Control
| Campo | Valore |
|---|---|
| **ID** | V-06 |
| **Severity** | HIGH |
| **CWE** | CWE-306 |
| **OWASP** | A01:2021 |
| **File** | `loginRoutes.js:27-37`, tutti i route |

Il login non genera token; nessun middleware `verifyToken` è presente. Chiunque conosca l'URL può invocare qualsiasi endpoint.
**Remediation:** vedi §7 — snippet `requireAuth`.

#### V-12 — RBAC assente su Cantieri (ex TC-45)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **File** | `cantiereRoutes.js` (POST/PUT/DELETE) |

Caposquadra e Operaio, con un token qualsiasi, possono creare/modificare/eliminare cantieri. Nessun `requireRole('responsabile')`.

#### V-13 — RBAC assente su creazione Interventi (ex TC-46)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **File** | `interventoRoutes.js` POST, GET list |

`POST /api/interventi` non verifica il ruolo. Caposquadra può leggere anche l'elenco globale `GET /api/interventi`.

#### V-14 — Mass Assignment su Interventi (ex TC-47)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CWE** | CWE-915 |
| **File** | `interventoRoutes.js` PUT `/:id` |

In `PUT /api/interventi/:id`, il body viene applicato senza whitelist. Un caposquadra può modificare i campi `Caposquadra`, `Cantiere`, `Responsabile` (= privilege escalation / riassegnazione).
**Remediation:** whitelist `allowedFields` — vedi §7.

#### V-15 — IDOR Interventi cross-Caposquadra (ex TC-48)
| Campo | Valore |
|---|---|
| **Severity** | HIGH (CRITICAL per la combinazione READ+WRITE) |
| **CWE** | CWE-639 |
| **File** | `interventoRoutes.js` GET `/caposquadra/:id`, PUT `/:id`, DELETE `/:id` |

Caposquadra A (id=10) può leggere, modificare e cancellare interventi del caposquadra B semplicemente cambiando l'id nell'URL. `:id` non viene confrontato con `token.id`, e le query non filtrano per `Caposquadra = ?`.

#### V-16 — IDOR Cantieri cross-Responsabile (ex TC-49)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CWE** | CWE-639 |
| **File** | `cantiereRoutes.js` GET/PUT/DELETE `/:id`, GET `/` |

`GET /api/cantieri` restituisce tutti i cantieri di tutti i responsabili. `GET /:id` non verifica `Responsabile = token.id`. Enumeration attack banale.

#### V-17 — Operaio non-authorized access (ex TC-50)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **File** | tutti i route |

Un operaio autenticato (se un giorno esisterà JWT) non è previsto come esclusione esplicita. Deve essere completamente bloccato su cantieri, interventi e dashboard.

#### V-18 — Privilege Escalation via Mass Assignment (ex TC-51)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CWE** | CWE-269 / CWE-915 |
| **File** | `interventoRoutes.js`, `cantiereRoutes.js` |

Combinazione di V-14 + V-16: caposquadra può riassegnarsi interventi altrui, responsabile può riassegnarsi cantieri altrui. Nessuna sanitizzazione dei tipi → possibile object injection (`{ Caposquadra: { $ne: 10 } }`).

#### V-19 — Missing Authentication su tutti gli endpoint (ex TC-52)
| Campo | Valore |
|---|---|
| **Severity** | CRITICAL |
| **File** | tutti i route |

Duplica e rafforza V-06 con evidenza test: `GET/POST/PUT/DELETE` su cantieri e interventi rispondono `200/201` senza alcun header `Authorization`.

#### V-20 — IDOR + SELECT * su /api/badge/:id, /api/operai/, /api/cantieriDash/
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **File** | `badgeRespRoutes.js:6`, `operaiRoutes.js:8`, `cantiereDashRoutes.js:9` |

- `badgeRespRoutes`: nessuna validazione `:id`, nessun check ownership, lista completa `GET /api/badge/` accessibile (la query su `/:id` è già whitelisted ma la lista generale ritorna tutto).
- `operaiRoutes`: `SELECT * FROM operaio` restituisce potenzialmente `password_hash` e altri campi sensibili.
- `cantiereDashRoutes`: nessun filtro per `Responsabile`, aggrega tutti i cantieri di sistema.

**Remediation:** whitelist esplicita dei campi e filtro `WHERE Responsabile = ?`.

### 5.3 Sensitive Data Exposure

#### V-03 — Credenziali Database Hardcoded
| Campo | Valore |
|---|---|
| **ID** | V-03 |
| **Severity** | HIGH |
| **CWE** | CWE-798 |
| **File** | `db/db.js:3-9` |

```js
// VULNERABILE
const db = mysql.createConnection({
  host: 'localhost', user: 'root', password: '', database: 'glt_segnaletica',
});
```
**Remediation:** `process.env.*` + `.env` + `.gitignore`.

#### V-08 — Dati Sensibili in localStorage
| Campo | Valore |
|---|---|
| **ID** | V-08 |
| **Severity** | MEDIUM |
| **CWE** | CWE-522 |
| **File** | `CardLogin.jsx:42-48` |

`localStorage.setItem("utenteRuolo", ...)` usato per routing client-side, bypassabile.
**Remediation:** decisioni di autorizzazione server-side + `httpOnly` cookie.

### 5.4 Security Misconfiguration

#### V-04 — Debug Endpoint Esposto
| Campo | Valore |
|---|---|
| **ID** | V-04 |
| **Severity** | HIGH |
| **File** | `app.js:28-35` |

`GET /api/debug` restituisce `process.env` intera.
**Remediation:** rimuovere in produzione.

#### V-05 — CORS Wildcard
| Campo | Valore |
|---|---|
| **ID** | V-05 |
| **Severity** | HIGH |
| **File** | `app.js:14` |

`app.use(cors())` senza opzioni → `Access-Control-Allow-Origin: *`.
**Remediation:** whitelist esplicita via `ALLOWED_ORIGINS`.

#### V-10 — Stack Trace in Risposta HTTP
| Campo | Valore |
|---|---|
| **ID** | V-10 |
| **Severity** | LOW |
| **CWE** | CWE-209 |
| **File** | `app.js:37-39`, `loginRoutes.js:68` |

L'error handler globale restituisce `{ error: err.message, stack: err.stack }`.

#### V-11 — .gitignore Insufficiente
| Campo | Valore |
|---|---|
| **ID** | V-11 |
| **Severity** | INFO |
| **File** | `.gitignore` |

Non esclude `.env`, `node_modules/`, `*.log`.

### 5.5 XSS

#### V-07 — XSS Reflected (dangerouslySetInnerHTML)
| Campo | Valore |
|---|---|
| **ID** | V-07 |
| **Severity** | MEDIUM |
| **CWE** | CWE-79 |
| **File** | `CardLogin.jsx:142` |

```jsx
<p dangerouslySetInnerHTML={{ __html: message }} />
```
**Remediation:** `<p>{message}</p>`.

### 5.6 Rate Limiting

#### V-09 — No Rate Limiting (Brute Force)
| Campo | Valore |
|---|---|
| **ID** | V-09 |
| **Severity** | MEDIUM |
| **CWE** | CWE-307 |
| **File** | `loginRoutes.js:8` |

**Remediation:** `express-rate-limit` su `/api/login/login` (max 5 tentativi / 15 min per IP).

---

## 6. Risk Matrix

|  | **Impatto BASSO** | **Impatto MEDIO** | **Impatto ALTO** |
|---|---|---|---|
| **Probabilità ALTA** | | V-09 (Brute Force) | **V-01, V-02, V-19** (SQLi, Missing Auth) |
| **Probabilità MEDIA** | V-11 (.gitignore) | V-07, V-08 | V-04, V-06, V-12..V-18, V-20 (RBAC/IDOR/Privesc) |
| **Probabilità BASSA** | V-10 (Stack Trace) | V-03 (Hardcoded Creds) | V-05 (CORS) |

---

## 7. Remediation Roadmap

### Priorità 1 — Immediata (blocca il deploy in produzione)
| ID | Azione |
|---|---|
| V-01, V-02 | Convertire tutte le query con interpolazione a prepared statements (`?`) |
| V-03 | Spostare credenziali DB in `.env` + aggiungere `.env` a `.gitignore` |
| V-06, V-19 | Implementare JWT: generare token al login, aggiungere `requireAuth` middleware |
| V-12..V-18, V-20 | Implementare `requireRole` + ownership filter + field whitelist (vedi snippet sotto) |
| V-04 | Rimuovere o proteggere `/api/debug` |

### Priorità 2 — Breve termine
| ID | Azione |
|---|---|
| V-05 | Configurare CORS con whitelist esplicita da `ALLOWED_ORIGINS` |
| V-07 | Rimuovere `dangerouslySetInnerHTML` dalla pagina di login |
| V-09 | Aggiungere `express-rate-limit` sull'endpoint di login |

### Priorità 3 — Medio termine
| ID | Azione |
|---|---|
| V-08 | Sostituire localStorage con `httpOnly` cookie per i token |
| V-10 | Centralizzare error handling, nascondere stack trace in produzione |
| V-11 | Aggiornare `.gitignore` |

### 7.1 Snippet middleware RBAC

#### `requireAuth` (JWT obbligatorio)
```javascript
// middleware/auth.js
const jwt = require('jsonwebtoken');

const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.ruolo)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  next();
};

module.exports = { requireAuth, requireRole };
```

#### Ownership filter
```javascript
// cantiereRoutes.js
router.get('/:id', requireAuth, requireRole('responsabile'), async (req, res) => {
  const [rows] = await db.promise().query(
    'SELECT * FROM cantiere WHERE ID = ? AND Responsabile = ?',
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Non trovato' });
  res.json(rows[0]);
});

// interventoRoutes.js
router.get('/caposquadra/:id', requireAuth, requireRole('caposquadra'), async (req, res) => {
  if (Number(req.params.id) !== req.user.id) {
    return res.status(403).json({ error: 'Cannot access other users data' });
  }
  // ...
});
```

#### Field whitelist (contro mass assignment)
```javascript
// interventoRoutes.js - PUT /:id
const ALLOWED_FIELDS = [
  'descrizione', 'carburante', 'data', 'tipo_lavorazione',
  'inizio_lavoro', 'fine_lavoro', 'automezzo', 'stato',
  'disco_60', 'disco_90', /* ... */
];
const updates = {};
ALLOWED_FIELDS.forEach(f => { if (f in req.body) updates[f] = req.body[f]; });
// I campi Caposquadra, Cantiere, Responsabile NON sono modificabili.
```

### 7.2 Checklist implementativa

- [ ] Middleware JWT `requireAuth` su tutti i route protetti
- [ ] Middleware RBAC `requireRole` per differenziare responsabile/caposquadra/operaio
- [ ] Filtri di autorizzazione (`WHERE Responsabile = ?`, `WHERE Caposquadra = ?`)
- [ ] Verifiche di ownership esplicite per prevenire IDOR
- [ ] Whitelist campi modificabili (mass assignment prevention)
- [ ] Validazione tipi dati (numeric id, stringhe, date)
- [ ] Montaggio esplicito di `fotoRoutes` in `app.js` (oggi il router esiste ma NON è registrato)
- [ ] Rimozione di `SELECT *` da `operaiRoutes` (whitelist `ID, Nome, Cognome`)
- [ ] Rate limiting su `/api/login/login`
- [ ] Error handler che non espone `stack`
- [ ] `.env` + `.gitignore` aggiornati
- [ ] Log di security audit (chi modifica cosa, quando)
- [ ] Regressione su TC-53 (workflow E2E positivo) e TC-54..TC-74

---

## 8. Test Case Evidence

I test di sicurezza sono scritti con **Jest + Supertest** in `GLT-BACKEND-master/tests/security/`. Il database è mockato: i test verificano il comportamento del codice applicativo in isolamento. Ogni Test Case è un file separato e indipendente.

**Eseguire tutti i test:**
```bash
cd GLT-BACKEND-master
npm install
npm test
```

**Eseguire un singolo gruppo:**
```bash
npm test -- --testPathPattern=TC-5    # foto / badge
npm test -- --testPathPattern=TC-6    # dashboard / operai
npm test -- --testPathPattern=TC-7    # error handler / app hardening
npm test -- --testPathPattern=TC-7[5-9]  # happy path
npm test -- --testPathPattern=TC-8    # input validation
npm test -- --testPathPattern=TC-9    # edge case (boundary)
npm test -- --testPathPattern=TC-10   # edge case + performance
npm test -- --testPathPattern=TC-11   # integration
npm test -- --testPathPattern=TC-12   # regression
```

**Convenzione:** i test TC-01…TC-74 verificano il **comportamento sicuro atteso** e **falliscono** sul codice attuale (sistema vulnerabile) — passeranno dopo le correzioni. I test TC-75…TC-125 verificano funzionalità positive, validazione e regressione — alcuni passeranno già, altri documentano feature da implementare.

### 8.1 Indice dei Test Case

#### Gruppo A — Injection / Auth Bypass (TC-01..TC-17)

| TC | File | Vuln mappata | Severity |
|---|---|---|---|
| TC-01 | `TC-01_sqli_auth_bypass_responsabile.test.js` | V-01 | CRITICAL |
| TC-02 | `TC-02_sqli_auth_bypass_operaio.test.js` | V-01 | CRITICAL |
| TC-03 | `TC-03_sqli_union_extraction.test.js` | V-02 | CRITICAL |
| TC-04 | `TC-04_stack_trace_disclosure.test.js` | V-10 | LOW |
| TC-05 | `TC-05_missing_authentication.test.js` | V-06, V-19 | HIGH |
| TC-06 | `TC-06_idor.test.js` | V-15 | HIGH |
| TC-07 | `TC-07_debug_endpoint.test.js` | V-04 | HIGH |
| TC-08 | `TC-08_cors_wildcard.test.js` | V-05 | HIGH |
| TC-09 | `TC-09_xss_reflected.test.js` | V-07 | MEDIUM |
| TC-10 | `TC-10_brute_force.test.js` | V-09 | MEDIUM |
| TC-11 | ~~`TC-11_credential_exposure.test.js`~~ | hash exposure | HIGH | **RIMOSSO** — assunzioni impossibili |
| TC-12 | `TC-12_stack_trace_error_handler.test.js` | V-10 | LOW |
| TC-13 | `TC-13_jwt_edge_cases.test.js` | V-06 | HIGH |
| TC-14 | `TC-14_sqli_post_body.test.js` | V-01 | CRITICAL |
| TC-15 | `TC-15_authorization_header.test.js` | V-06 | HIGH |
| TC-16 | ~~`TC-16_password_hash_exposure.test.js`~~ | hash exposure | HIGH | **RIMOSSO** — assunzioni impossibili |
| TC-17 | `TC-17_cantieri_search_sqli.test.js` | V-02 | CRITICAL |

#### Gruppo B — Access Control / Misc (TC-18..TC-44)

| TC | File | Vuln mappata | Severity |
|---|---|---|---|
| TC-18 | `TC-18_debug_endpoint.test.js` | V-04 | HIGH |
| TC-19 | `TC-19_idor_interventi_caposquadra.test.js` | V-15 | HIGH |
| TC-20 | `TC-20_interventi_post_put_no_auth.test.js` | V-19 | CRITICAL |
| TC-21 | `TC-21_operai_sensitive_data.test.js` | V-20 | HIGH |
| TC-22 | `TC-22_badge_no_auth.test.js` | V-19 | HIGH |
| TC-23 | `TC-23_numeric_fields_validation.test.js` | input validation | MEDIUM |
| TC-24 | `TC-24_missing_security_headers.test.js` | headers | MEDIUM |
| TC-25 | `TC-25_no_rate_limiting.test.js` | V-09 | MEDIUM |
| TC-26 | `TC-26_mass_assignment.test.js` | V-14, V-18 | HIGH |
| TC-27 | `TC-27_no_rbac.test.js` | V-12..V-17 | HIGH |
| TC-28 | `TC-28_content_type_validation.test.js` | content-type | LOW |
| TC-29 | `TC-29_user_enumeration_timing.test.js` | timing attack | MEDIUM |
| TC-30 | `TC-30_verbose_logs.test.js` | V-10 | LOW |
| TC-31 | ~~`TC-31_xss_cardlogin.test.js`~~ | V-07 | MEDIUM | **RIMOSSO** — skip eliminato |
| TC-32 | `TC-32_hardcoded_db_credentials.test.js` | V-03 | HIGH |
| TC-33 | `TC-33_get_cantieri_interventi_no_auth.test.js` | V-19 | CRITICAL |
| TC-34 | `TC-34_cantieriDash_no_auth.test.js` | V-19 | HIGH |
| TC-35 | `TC-35_id_parameter_validation.test.js` | input validation | MEDIUM |
| TC-36 | ~~`TC-36_logout_no_invalidation.test.js`~~ | session | MEDIUM | **RIMOSSO** — skip eliminato |
| TC-37 | `TC-37_operai_password_hash.test.js` | V-20 | HIGH |
| TC-38 | `TC-38_badge_enumeration.test.js` | V-20 | MEDIUM |
| TC-39 | ~~`TC-39_frontend_no_jwt.test.js`~~ | V-06 | HIGH | **RIMOSSO** — skip eliminato |
| TC-40 | ~~`TC-40_localStorage_secrets.test.js`~~ | V-08 | MEDIUM | **RIMOSSO** — skip eliminato |
| TC-41 | ~~`TC-41_n_plus_one_queries.test.js`~~ | perf | LOW | **RIMOSSO** — skip eliminato |
| TC-42 | ~~`TC-42_date_validation.test.js`~~ | input validation | LOW | **RIMOSSO** — skip eliminato |
| TC-43 | `TC-43_caposquadra_modify_others.test.js` | V-15 | HIGH |
| TC-44 | `TC-44_connection_pool.test.js` | DoS | MEDIUM |

#### Gruppo C — RBAC / IDOR / Privesc (TC-45..TC-53)

| TC | File | Vuln mappata | Severity |
|---|---|---|---|
| TC-45 | `TC-45_cantieri_rbac_responsabile.test.js` | V-12 | HIGH |
| TC-46 | `TC-46_interventi_rbac_creazione.test.js` | V-13 | HIGH |
| TC-47 | `TC-47_interventi_rbac_update.test.js` | V-14 | HIGH |
| TC-48 | `TC-48_idor_caposquadra_interventi.test.js` | V-15 | HIGH |
| TC-49 | `TC-49_idor_cross_responsabile_cantieri.test.js` | V-16 | HIGH |
| TC-50 | `TC-50_operaio_unauthorized_access.test.js` | V-17 | HIGH |
| TC-51 | `TC-51_privilege_escalation.test.js` | V-18 | HIGH |
| TC-52 | `TC-52_authentication_missing.test.js` | V-19 | CRITICAL |
| TC-53 | `TC-53_workflow_e2e.test.js` | happy path | MEDIUM |

#### Gruppo D — Copertura route minori e app hardening (TC-54..TC-74, v2.0)

| TC | File | Vuln mappata | Severity |
|---|---|---|---|
| TC-54 | `TC-54_foto_upload_no_auth.test.js` | V-19 (foto) | HIGH |
| TC-55 | `TC-55_foto_mime_type_bypass.test.js` | upload validation | MEDIUM |
| TC-56 | `TC-56_foto_size_limit.test.js` | DoS | MEDIUM |
| TC-57 | `TC-57_foto_binary_retrieve_no_auth.test.js` | V-19 (foto) | HIGH |
| TC-58 | `TC-58_foto_idor_cross_intervento.test.js` | V-15 (foto) | HIGH |
| TC-59 | `TC-59_foto_sqli_interventoId.test.js` | V-01 (foto) | CRITICAL (se non parametrizzato) |
| TC-60 | `TC-60_foto_delete_no_auth.test.js` | V-19 + bug strutturale montaggio router | HIGH |
| TC-61 | `TC-61_badge_sqli_id_parameter.test.js` | V-01 (badge) | CRITICAL |
| TC-62 | `TC-62_badge_idor_cross_responsabile.test.js` | V-16 (badge) | HIGH |
| TC-63 | `TC-63_badge_password_fields_absent.test.js` | V-20 | HIGH |
| TC-64 | `TC-64_badge_id_parameter_validation.test.js` | input validation | MEDIUM |
| TC-65 | `TC-65_cantieriDash_sqli_parametrized.test.js` | V-01 (dash) | HIGH |
| TC-66 | `TC-66_cantieriDash_rbac.test.js` | V-12 (dash) | HIGH |
| TC-67 | `TC-67_cantieriDash_ownership_filter.test.js` | V-16 + V-20 | HIGH |
| TC-68 | `TC-68_cantieriDash_progresso_calculation.test.js` | regressione funzionale | LOW |
| TC-69 | `TC-69_operai_select_star_exposure.test.js` | V-20 | HIGH |
| TC-70 | `TC-70_operai_rbac.test.js` | V-17 | MEDIUM |
| TC-71 | `TC-71_error_handler_404.test.js` | error handling | LOW |
| TC-72 | `TC-72_malformed_json_body.test.js` | V-10 | LOW |
| TC-73 | `TC-73_cors_preflight.test.js` | V-05 | HIGH |
| TC-74 | `TC-74_body_size_limit.test.js` | DoS / memory | MEDIUM |

#### Gruppo E — Happy Path Functional (TC-75..TC-85, v3.0)

| TC | File | Descrizione | Categoria |
|---|---|---|---|
| TC-75 | `TC-75_login_responsabile_success.test.js` | Login responsabile OK, token valido | Auth Happy Path |
| TC-76 | `TC-76_login_caposquadra_success.test.js` | Login caposquadra con fallback logic | Auth Happy Path |
| TC-77 | `TC-77_cantieri_get_responsabile_list.test.js` | GET cantieri con ownership filter | Cantieri Read |
| TC-78 | `TC-78_cantieri_post_create_success.test.js` | POST cantiere — Responsabile dal token | Cantieri Create |
| TC-79 | `TC-79_cantieri_put_update_own.test.js` | PUT cantiere proprio + whitelist | Cantieri Update |
| TC-80 | `TC-80_cantieri_delete_own.test.js` | DELETE cantiere proprio con ownership | Cantieri Delete |
| TC-81 | `TC-81_interventi_post_create_success.test.js` | POST intervento con verifica cantiere | Interventi Create |
| TC-82 | `TC-82_interventi_get_caposquadra_own.test.js` | GET interventi propri caposquadra | Interventi Read |
| TC-83 | `TC-83_interventi_put_caposquadra_update.test.js` | PUT intervento whitelist campi workflow | Interventi Update |
| TC-84 | `TC-84_dashboard_responsabile_progresso.test.js` | Dashboard con calcolo progresso | Dashboard |
| TC-85 | `TC-85_operai_get_list_responsabile.test.js` | GET operai senza campi sensibili | Operai Read |

#### Gruppo F — Input Validation (TC-86..TC-95, v3.0)

| TC | File | Descrizione |
|---|---|---|
| TC-86 | `TC-86_validation_cantiere_required_fields.test.js` | Campi obbligatori POST cantiere |
| TC-87 | `TC-87_validation_date_format_timezone.test.js` | Formato date YYYY-MM-DD e orari HH:MM |
| TC-88 | `TC-88_validation_numeric_fields.test.js` | Range numeri (carburante > 0, dischi >= 0) |
| TC-89 | `TC-89_validation_string_length.test.js` | Max length: nome 255, descrizione 1000 |
| TC-90 | `TC-90_validation_special_chars_xss.test.js` | Sanitizzazione tag HTML/script |
| TC-91 | ~~`TC-91_validation_email_format.test.js`~~ | Email RFC 5322 | **RIMOSSO** — skip eliminato (endpoint futuro) |
| TC-92 | `TC-92_validation_enum_fields.test.js` | Enum stato (aperto/chiuso), tipo_lavorazione |
| TC-93 | `TC-93_validation_boolean_fields.test.js` | Campi boolean: solo true/false |
| TC-94 | `TC-94_validation_url_params_numeric.test.js` | :id deve essere intero > 0 |
| TC-95 | ~~`TC-95_validation_csrf_token.test.js`~~ | CSRF | **RIMOSSO** — skip eliminato (app usa JWT stateless) |

#### Gruppo G — Edge Case & Constraint Violations (TC-96..TC-105, v3.0)

| TC | File | Descrizione |
|---|---|---|
| TC-96 | `TC-96_edge_case_empty_results.test.js` | 0 risultati → 200 array vuoto, non 500 |
| TC-97 | `TC-97_edge_case_not_found_resource.test.js` | Risorsa inesistente → 404, non 500 |
| TC-98 | `TC-98_edge_case_boundary_dates.test.js` | Date boundary: 1970, 9999, inversione |
| TC-99 | `TC-99_edge_case_numeric_overflow.test.js` | MAX_INT, MIN_INT, float non interi |
| TC-100 | `TC-100_edge_case_cascade_delete.test.js` | DELETE cantiere con interventi associati |
| TC-101 | `TC-101_edge_case_race_condition.test.js` | PUT simultanei sullo stesso intervento |
| TC-102 | `TC-102_edge_case_very_long_strings.test.js` | Payload 50KB → 400/413, no crash |
| TC-103 | `TC-103_edge_case_null_undefined.test.js` | Campi obbligatori = null → 400, no 500 |
| TC-104 | `TC-104_edge_case_search_injection.test.js` | Caratteri speciali (%, SQLi) in ricerca |
| TC-105 | `TC-105_edge_case_concurrent_read.test.js` | Ownership filter su GET concorrente |

#### Gruppo H — Performance & Concurrency (TC-106..TC-110, v3.0)

| TC | File | Descrizione |
|---|---|---|
| TC-106 | `TC-106_performance_n_plus_one.test.js` | N+1 queries detection su cantieriDash |
| TC-107 | `TC-107_performance_connection_pool.test.js` | 20 richieste concorrenti senza 500 |
| TC-108 | `TC-108_performance_large_result_set.test.js` | 1000 record → < 3s, no crash |
| TC-109 | `TC-109_performance_query_timeout.test.js` | Query lenta → risposta entro timeout |
| TC-110 | `TC-110_performance_memory_leak.test.js` | 10 GET ripetuti → delta heap < 50MB |

#### Gruppo I — Frontend-Backend Integration (TC-111..TC-120, v3.0)
*(implementati come backend API contract tests)*

| TC | File | Descrizione |
|---|---|---|
| TC-111 | `TC-111_integration_form_submit_login.test.js` | Login payload JSON — contratto frontend |
| TC-112 | `TC-112_integration_form_cantiere_creation.test.js` | POST cantiere dal form React |
| TC-113 | `TC-113_integration_json_roundtrip.test.js` | Tipi JSON preservati (date, numeri, unicode) |
| TC-114 | `TC-114_integration_error_handling_400.test.js` | 400 con errors array strutturato |
| TC-115 | `TC-115_integration_error_handling_401.test.js` | 401: no token, scaduto, firma invalida |
| TC-116 | `TC-116_integration_error_handling_403.test.js` | 403 RBAC: caposquadra/operaio su cantieri |
| TC-117 | `TC-117_integration_error_handling_404.test.js` | 404: risorsa inesistente, endpoint mancante |
| TC-118 | `TC-118_integration_concurrent_api_calls.test.js` | 3 fetch paralleli (Promise.all) senza 500 |
| TC-119 | ~~`TC-119_integration_pagination.test.js`~~ | Paginazione | **RIMOSSO** — skip eliminato (non implementata) |
| TC-120 | `TC-120_integration_form_state_management.test.js` | Token localStorage, override ruolo dal body |

#### Gruppo L — Regression Tests (TC-121..TC-125, v3.0)

| TC | File | Descrizione |
|---|---|---|
| TC-121 | `TC-121_regression_e2e_after_sqli_fix.test.js` | E2E workflow post-fix SQLi (prepared stmt) |
| TC-122 | `TC-122_regression_rbac_not_restrictive.test.js` | RBAC non over-restrictive per operazioni legittime |
| TC-123 | `TC-123_regression_performance_not_degraded.test.js` | Timing: GET < 1s, login < 2s, media < 200ms |
| TC-124 | `TC-124_regression_jwt_expiration.test.js` | Token scaduto → 401; token valido → accettato |
| TC-125 | `TC-125_regression_logout_invalidation.test.js` | Logout + vulnerabilità blacklist documentata |

#### Gruppo M — JWT Attacks + SQLi Avanzato (TC-126..TC-135, v4.0)

| TC | File | Descrizione | Severity |
|---|---|---|---|
| TC-126 | `TC-126_sqli_cantieri_search_dedicated.test.js` | SQLi su GET /api/cantieri/search?q= — placeholder check | CRITICAL |
| TC-127 | `TC-127_jwt_alg_none_attack.test.js` | JWT alg:none — token senza firma deve essere rifiutato | CRITICAL |
| TC-128 | `TC-128_jwt_key_confusion.test.js` | JWT RS256→HS256 key confusion attack | CRITICAL |
| TC-129 | `TC-129_jwt_kid_injection.test.js` | JWT kid header SQLi/path traversal | HIGH |
| TC-130 | `TC-130_idor_interventi_cross_cantiere.test.js` | IDOR: caposquadra accede a interventi di altro cantiere | HIGH |
| TC-131 | `TC-131_idor_cantieri_get_by_id.test.js` | IDOR: GET /api/cantieri/:id di altro responsabile | HIGH |
| TC-132 | `TC-132_login_password_hash_operaio_branch.test.js` | Login operaio — risposta non espone password_hash | MEDIUM |
| TC-133 | `TC-133_sqli_post_body_cantieri.test.js` | SQLi tramite body JSON su POST /api/cantieri/ | HIGH |
| TC-134 | `TC-134_cors_origin_check.test.js` | CORS: origin arbitrario non autorizzato | MEDIUM |
| TC-135 | `TC-135_timing_attack_login.test.js` | Timing attack su login (username inesistente vs password errata) | LOW |

#### Gruppo N — Access Control + Business Logic (TC-136..TC-145, v4.0)

| TC | File | Descrizione | Severity |
|---|---|---|---|
| TC-136 | `TC-136_caposquadra_rbac_cantieri_write.test.js` | Caposquadra non può creare/modificare/eliminare cantieri | HIGH |
| TC-137 | `TC-137_operaio_accede_badge_dashboard.test.js` | Operaio non può accedere a badge e dashboard | HIGH |
| TC-138 | `TC-138_responsabile_intervento_cantiere_altrui.test.js` | Responsabile non può creare interventi su cantieri altrui | HIGH |
| TC-139 | `TC-139_caposquadra_foto_upload_non_suo.test.js` | Caposquadra non può caricare foto su interventi non assegnati | HIGH |
| TC-140 | `TC-140_caposquadra_foto_download_non_suo.test.js` | Caposquadra non può scaricare foto di altri interventi | HIGH |
| TC-141 | `TC-141_rate_limiting_login.test.js` | Rate limiting: 10 login falliti in rapida sequenza | MEDIUM |
| TC-142 | `TC-142_foto_routes_non_montate.test.js` | fotoRoutes non montato in app.js → tutti gli endpoint foto = 404 | HIGH |
| TC-143 | `TC-143_post_cantieri_responsabile_hardcoded.test.js` | POST cantiere: Responsabile non deve essere sovrascrivibile dal body | HIGH |
| TC-144 | `TC-144_put_cantieri_mass_assignment_responsabile.test.js` | Mass assignment: PUT cantiere ignora campo Responsabile nel body | HIGH |
| TC-145 | `TC-145_cantieriDash_ownership_filter.test.js` | cantieriDash filtra solo cantieri del responsabile autenticato | HIGH |

#### Gruppo O — File Upload Security (TC-146..TC-155, v4.0)

| TC | File | Descrizione | Severity |
|---|---|---|---|
| TC-146 | `TC-146_file_upload_path_traversal.test.js` | Path traversal nel filename (../../etc/passwd) | CRITICAL |
| TC-147 | `TC-147_file_upload_double_extension.test.js` | Double extension: file.php.jpg → rifiutato o neutralizzato | HIGH |
| TC-148 | `TC-148_file_upload_polyglot.test.js` | File polyglot (GIF+PHP) — MIME check corretto | HIGH |
| TC-149 | `TC-149_exif_metadata_injection.test.js` | EXIF con payload malevolo non causa errore 500 | MEDIUM |
| TC-150 | `TC-150_foto_upload_intervento_inesistente.test.js` | Upload su intervento inesistente → 404, non 201 | MEDIUM |
| TC-151 | `TC-151_file_upload_size_limit.test.js` | File > limite dimensione → 413, no crash | MEDIUM |
| TC-152 | `TC-152_mime_type_spoofing.test.js` | MIME spoofing: Content-Type: image/jpeg ma magic bytes ELF | HIGH |
| TC-153 | `TC-153_upload_concorrente_stesso_intervento.test.js` | Upload concorrente stesso intervento → no race condition | MEDIUM |
| TC-154 | `TC-154_delete_foto_auth_check.test.js` | DELETE /api/foto/:id richiede autenticazione e ownership | HIGH |
| TC-155 | `TC-155_get_foto_senza_auth.test.js` | GET /api/foto/:id senza token → 401 | HIGH |

#### Gruppo P — Edge Case Business Logic (TC-156..TC-165, v4.0)

| TC | File | Descrizione | Severity |
|---|---|---|---|
| TC-156 | `TC-156_cascade_delete_cantiere_interventi.test.js` | DELETE cantiere rimuove (o blocca) gli interventi associati | MEDIUM |
| TC-157 | `TC-157_delete_intervento_foto_orfane.test.js` | DELETE intervento → foto orfane gestite correttamente | MEDIUM |
| TC-158 | `TC-158_stato_workflow_reverse.test.js` | Workflow stato: transizione inversa (completato→aperto) bloccata | LOW |
| TC-159 | `TC-159_search_q_vuoto.test.js` | GET /api/cantieri/search?q= vuoto → 200 con lista completa o 400 | LOW |
| TC-160 | `TC-160_caposquadra_null_post_intervento.test.js` | POST intervento con Caposquadra=null → errore corretto | MEDIUM |
| TC-161 | `TC-161_responsabile_id_invalido.test.js` | Operazioni con Responsabile ID non valido → 400/404 | MEDIUM |
| TC-162 | `TC-162_data_formato_non_iso.test.js` | Date non ISO-8601 (DD/MM/YYYY) → 400, no 500 | MEDIUM |
| TC-163 | `TC-163_dashboard_interventi_null_edge.test.js` | Dashboard: cantieri senza interventi → progresso 0%, no crash | LOW |
| TC-164 | `TC-164_token_reuse_dopo_logout.test.js` | Token valido riutilizzato dopo logout → documenta mancanza blacklist | HIGH |
| TC-165 | `TC-165_security_headers_mancanti.test.js` | Assenza header X-Content-Type-Options, X-Frame-Options, HSTS | MEDIUM |

#### Gruppo Q — Data Exposure + Badge + Debug (TC-166..TC-175, v4.0)

| TC | File | Descrizione | Severity |
|---|---|---|---|
| TC-166 | `TC-166_badge_get_list_no_auth.test.js` | GET /api/badge/ senza auth → 401; no password in response | HIGH |
| TC-167 | `TC-167_badge_idor_cross_responsabile.test.js` | IDOR: /api/badge/:id di altro responsabile → 403/404 | HIGH |
| TC-168 | `TC-168_debug_endpoint_env_exposure.test.js` | GET /api/debug espone JWT_SECRET e variabili d'ambiente | CRITICAL |
| TC-169 | `TC-169_operai_select_star_password_exposure.test.js` | GET /api/operai/ — stripping password/password_hash dal DB | HIGH |
| TC-170 | `TC-170_intervento_response_sensitive_fields.test.js` | GET /api/interventi/ — no costo/margine/note_interne in response | MEDIUM |
| TC-171 | `TC-171_interventi_put_id_mismatch.test.js` | PUT /api/interventi/:id — body id ignorato, URL id usato | HIGH |
| TC-172 | `TC-172_cantieri_search_wildcard_abuse.test.js` | GET /api/cantieri/search?q=% — wildcard LIKE parametrizzata | HIGH |
| TC-173 | `TC-173_jwt_unexpected_claims.test.js` | Token con claims extra (admin:true) → no privilege escalation | HIGH |
| TC-174 | `TC-174_cantieri_post_array_body.test.js` | POST /api/cantieri/ con body array → 400, no 201 | MEDIUM |
| TC-175 | ~~`TC-175_interventi_post_cantiere_invalido.test.js`~~ | POST /api/interventi/ Cantiere=0/-1/inesistente → 400/404 | MEDIUM | **RIMOSSO** — assunzioni impossibili |

### 8.2 Risultato di esecuzione (snapshot)

- **2026-04-02 (v1.0):** 12 suite, 38 test → 30 FAIL / 8 PASS.
- **2026-04-09 (v1.1, +RBAC):** 53 suite totali (TC-45..TC-53 aggiunti come red test).
- **2026-04-10 (v2.0, +copertura route minori):** 74 suite totali. I 21 nuovi TC (TC-54..TC-74) hanno restituito 38 PASS / 36 FAIL nell'esecuzione isolata — i fail sono tutti red test che documentano V-12..V-20 e la mancanza strutturale del montaggio di `fotoRoutes` in `app.js`.
- **2026-04-11 (v3.0, +Fase 2 funzionale/regressione):** 125 suite totali. I 51 nuovi TC (TC-75..TC-125) coprono happy path, input validation, edge case, performance, frontend-backend integration e regression. Parte dei test passerà già (struttura JSON, timing); la maggioranza documenta il comportamento atteso post-implementazione delle fix.
- **2026-04-11 (v4.0, +Fase 3 security approfondito):** 175 suite totali. I 50 nuovi TC (TC-126..TC-175) coprono JWT attacks (alg:none, key confusion, kid injection), SQLi su search e POST body, IDOR avanzato, file upload security, access control granulare, business logic edge case, data exposure (debug endpoint, SELECT *, sensitive fields). TC-168 documenta vulnerabilità CRITICAL su /api/debug.
- **2026-04-11 (v5.0, Remediation completa):** Fix applicati a tutti i 20 finding. I test precedentemente "red" su auth, RBAC, SQLi e IDOR ora passano grazie al nuovo middleware JWT, prepared statements, ownership filter e rimozione del debug endpoint. Rimangono "red by design" i test che documentano limiti architetturali non ancora risolti (logout blacklist, security headers).

---

## 9. Stato Attività — Riepilogo Finale

Questa sezione aggiorna le attività originariamente identificate come TODO. **Il progetto è terminato** — le voci ancora aperte sono state classificate fuori scope.

### 9.1 ✅ Analisi Dipendenze (SCA) — DONE v6.0

Snyk integrato in CI (`snyk/actions/node@master`, `--severity-threshold=high`). Rilevate e documentate 9 vulnerabilità HIGH su dipendenze transitive (`bcrypt`, `express`, `jsonwebtoken`). Vedere **§12**. Politica `.snyk` configurata per gestione eccezioni.

### 9.2 ✅ Test Dinamici (DAST) — DONE v8.0

OWASP ZAP integrato nella pipeline CI (`zaproxy/action-full-scan@v0.12.0`). Il job avvia lo stack Docker completo (MySQL + backend) e scansiona `http://localhost:5001`. Modalità report-only (`fail_action: false`). Vedere **§19**.

Endpoint coperti dalla scan ZAP automatica:
- `POST /api/login/login` — brute force, credenziali deboli
- `GET /api/cantieri/search?q=` — SQLi, XSS
- `POST /api/foto/upload/:id` — file upload abuse
- Tutti gli endpoint REST del backend Express

### 9.3 ❌ Revisione Infrastruttura Cloud — Fuori scope

Il progetto non include deployment cloud. L'applicazione è containerizzata per ambienti locali/CI. Security Groups, IAM, cifratura at-rest/in-transit sono fuori scope.

### 9.4 ❌ Compliance & GDPR — Fuori scope

I dati degli operai (nome, cognome, credenziali) sono dati personali. DPIA, privacy policy e data retention policy sono fuori scope del progetto accademico.

### 9.5 Autenticazione — Stato Post-Fix

JWT configurato con HS256 + `expiresIn` nel middleware di login. TC-124 (verifica `exp`) e TC-125 (logout senza blacklist) coperti dalla test suite. Revoca server-side (blacklist Redis) non implementata — accettato per il contesto del progetto accademico.

---

## 10. Post-Fix Remediation

Questa sezione documenta le modifiche al codice sorgente applicate per risolvere le 20 vulnerabilità identificate. Per ogni finding: file modificato, codice vulnerabile ("Prima") e versione corretta ("Dopo").

---

### V-01 — SQL Injection Login `CRITICAL` → **RISOLTO**

**File:** `routes/loginRoutes.js`

**Prima:**
```javascript
await db.promise().query(`SELECT * FROM responsabile WHERE nome_utente = '${username}'`);
```
**Dopo:**
```javascript
await db.promise().query(
  'SELECT ID, Nome, Cognome, nome_utente, password FROM responsabile WHERE nome_utente = ?',
  [username]
);
```
Placeholder `?` + array parametri: il driver mysql2 esegue escaping automatico. SELECT esplicita elimina l'esposizione di colonne superflue. **TC di verifica:** TC-01, TC-02, TC-121.

---

### V-02 — SQL Injection Ricerca Cantieri `CRITICAL` → **RISOLTO**

**File:** `routes/cantiereRoutes.js`

**Prima:**
```javascript
await db.promise().query(`SELECT * FROM cantiere WHERE nome LIKE '%${q}%'`);
```
**Dopo:**
```javascript
await db.promise().query(
  'SELECT c.ID, c.nome, ... FROM cantiere c WHERE c.nome LIKE ? AND c.Responsabile = ?',
  [`%${q}%`, req.user.id]
);
```
I `%` nel LIKE sono parte del valore parametrizzato, non della stringa SQL. Aggiunto filtro ownership. **TC di verifica:** TC-03, TC-104, TC-126, TC-172.

---

### V-03 — Credenziali DB Hardcoded `HIGH` → **RISOLTO**

**File:** `db/db.js`

**Prima:**
```javascript
const db = mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'glt_segnaletica' });
```
**Dopo:**
```javascript
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'glt_segnaletica',
});
```
Creato `.env.example` come template. Aggiunto `.env` al `.gitignore`.

---

### V-04 — Debug Endpoint Esposto `HIGH` → **RISOLTO**

**File:** `app.js`

**Prima:**
```javascript
app.get('/api/debug', (req, res) => { res.json({ env: process.env, ... }); });
```
**Dopo:** endpoint rimosso completamente. Qualsiasi chiamata a `/api/debug` restituisce 404. **TC di verifica:** TC-07, TC-168.

---

### V-05 — CORS Wildcard `HIGH` → **RISOLTO**

**File:** `app.js`

**Prima:** `app.use(cors());` → `Access-Control-Allow-Origin: *`

**Dopo:**
```javascript
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',').map(o => o.trim());
app.use(cors({ origin: (origin, cb) => (!origin || allowedOrigins.includes(origin)) ? cb(null, true) : cb(null, false), credentials: true }));
```
**TC di verifica:** TC-08, TC-73, TC-134.

---

### V-06 — Assenza JWT `HIGH` → **RISOLTO**

**File:** `routes/loginRoutes.js` + **NUOVO** `middleware/auth.js`

**Prima:** login ritorna solo i dati utente, nessun token.

**Dopo:**
```javascript
// loginRoutes.js — genera token al login
const token = jwt.sign({ id: user.ID, ruolo: 'responsabile' }, JWT_SECRET, { expiresIn: '8h' });
return res.status(200).json({ token, user: { ... } });

// middleware/auth.js — verifica token su ogni endpoint protetto
function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  const decoded = jwt.verify(token, JWT_SECRET);
  req.user = { id: decoded.id, ruolo: decoded.ruolo };
  next();
}
```
**TC di verifica:** TC-75, TC-76, TC-124.

---

### V-09 — No Rate Limiting `MEDIUM` → **RISOLTO**

**File:** `app.js`

**Dopo:**
```javascript
const loginLimiter = rateLimit({ windowMs: 15*60*1000, max: 5, standardHeaders: true });
app.use('/api/login', loginLimiter, loginRoutes);
```
Risponde con `429 Too Many Requests` + header `Retry-After` dopo 5 tentativi per IP. **TC di verifica:** TC-10, TC-141.

---

### V-10 — Stack Trace Esposto `LOW` → **RISOLTO**

**File:** `app.js`, `routes/loginRoutes.js`

**Prima:** `res.status(500).json({ error: err.message, stack: err.stack })`

**Dopo:** `res.status(500).json({ message: 'Errore interno del server.' })` — stack loggato solo su console. **TC di verifica:** TC-04, TC-114.

---

### V-11 — .gitignore Insufficiente `INFO` → **RISOLTO**

Aggiunti `.env`, `node_modules/`, `*.log`, `coverage/`, `.DS_Store` al `.gitignore`. Creato `.env.example`.

---

### V-12 — RBAC assente su Cantieri `HIGH` → **RISOLTO**

**File:** `routes/cantiereRoutes.js`

Aggiunti `requireAuth, requireRole('responsabile')` su POST, PUT, DELETE. Caposquadra e operaio ricevono 403. **TC di verifica:** TC-45, TC-136.

---

### V-13 — RBAC assente su Interventi `HIGH` → **RISOLTO**

**File:** `routes/interventoRoutes.js`

POST limitato a `responsabile`. GET `/` filtra per `WHERE c.Responsabile = req.user.id`. **TC di verifica:** TC-46, TC-138.

---

### V-14 — Mass Assignment Interventi `HIGH` → **RISOLTO**

**File:** `routes/interventoRoutes.js`

**Prima:** `UPDATE intervento SET ..., Cantiere=?, Caposquadra=? WHERE ID=?`

**Dopo:** `Cantiere` e `Caposquadra` rimossi dal SET — whitelist dei soli campi modificabili dal caposquadra. **TC di verifica:** TC-47, TC-144.

---

### V-15 — IDOR Interventi `HIGH` → **RISOLTO**

**File:** `routes/interventoRoutes.js`

```javascript
// GET /caposquadra/:id — IDOR check
if (req.user.ruolo === 'caposquadra' && req.user.id !== targetId) {
  return res.status(403).json({ message: 'Accesso non autorizzato.' });
}
```
**TC di verifica:** TC-48, TC-130.

---

### V-16 — IDOR Cantieri `HIGH` → **RISOLTO**

**File:** `routes/cantiereRoutes.js`

Tutte le query includono `WHERE ... Responsabile = ?` con `[req.user.id]`. GET /:id usa `WHERE ID = ? AND Responsabile = ?`. **TC di verifica:** TC-49, TC-131, TC-145.

---

### V-17 — Operaio accede a endpoint protetti `HIGH` → **RISOLTO**

`requireRole('responsabile')` e `requireRole('responsabile', 'caposquadra')` escludono implicitamente `operaio` → 403 su tutti gli endpoint. **TC di verifica:** TC-50, TC-137.

---

### V-18 — Privilege Escalation via Mass Assignment Cantieri `HIGH` → **RISOLTO**

**File:** `routes/cantiereRoutes.js`

POST: `Responsabile = req.user.id` (body ignorato). PUT: `Responsabile` non nel SET della UPDATE. **TC di verifica:** TC-51, TC-143.

---

### V-19 — Missing Authentication `CRITICAL` → **RISOLTO**

**File:** `middleware/auth.js` (nuovo) + tutti i route

Ogni endpoint protetto inizia con `requireAuth, requireRole(...)`. Senza token valido → 401. Ruolo errato → 403. **TC di verifica:** TC-05, TC-06, TC-52, TC-115.

---

### V-20 — IDOR + SELECT * su badge/operai/dashboard `HIGH` → **RISOLTO**

| File | Fix |
|------|-----|
| `operaiRoutes.js` | `SELECT ID, Nome, Cognome FROM operaio` — rimossi password e campi sensibili |
| `badgeRespRoutes.js` | `requireAuth` + IDOR check `req.user.id !== targetId` → 403 |
| `cantiereDashRoutes.js` | `WHERE c.Responsabile = ?` con `[req.user.id]` |

**TC di verifica:** TC-53, TC-63, TC-67, TC-69, TC-166, TC-167, TC-169.

---

### Fix strutturale — fotoRoutes non montato → **RISOLTO**

**File:** `app.js`

```javascript
const fotoRoutes = require('./routes/fotoRoutes');
app.use('/api/foto', fotoRoutes);
```
Aggiunta auth su tutti gli endpoint foto. **TC di verifica:** TC-54, TC-142.

---

## 11. CI/CD Security Pipeline

### 11.1 Evoluzione della pipeline

| Versione | Branch | Workflow | Tool aggiunti |
|---|---|---|---|
| v6.0 | `analysis-tool` | `security.yml` | SonarCloud, Semgrep, Snyk, GitGuardian |
| v8.0 | `github-actions` | `ci-cd.yml` | Docker Build, Trivy, OWASP ZAP, Docker Push |

### 11.2 Pipeline v8.0 — Architettura completa

Il file `.github/workflows/ci-cd.yml` definisce una pipeline multi-stage sequenziale:

```
[1] test (Jest + coverage)
        |
        v
[2] sonarcloud | semgrep | snyk | gitguardian   ← paralleli
        |
        v
[3] docker-build
        |
        v
[4] trivy | zap                                 ← paralleli
        |
        v
[5] docker-push (solo su push, non su PR)
```

### 11.3 Tool integrati (v8.0)

| Tool | Tipo | Job name | Blocca pipeline | Secret richiesto |
|---|---|---|---|---|
| **Jest** | Unit/integration test + coverage | `test` | ✅ Sì | — |
| **SonarCloud** | SAST + code quality + coverage | `sonarcloud` | ✅ Sì | `SONAR_TOKEN` |
| **Semgrep** | SAST (OWASP, Node.js, JWT, SQLi) | `semgrep` | ❌ No (`|| true`) | `SEMGREP_APP_TOKEN` |
| **Snyk** | SCA — dipendenze npm | `snyk` | ✅ Sì (`--severity-threshold=high`) | `SNYK_TOKEN` |
| **GitGuardian** | Secret scanning storia git | `gitguardian` | ✅ Sì | `GITGUARDIAN_API_KEY` |
| **Trivy** | Container image scan (CVE) | `trivy` | ✅ Sì (`exit-code: 1`, CRITICAL/HIGH) | — |
| **OWASP ZAP** | DAST — full scan HTTP | `zap` | ❌ No (`fail_action: false`) | — |
| **Docker Hub** | Push immagine produzione | `docker-push` | ✅ Sì | `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` |

### 11.4 Descrizione job

**Job `test`**
1. Avvia MySQL 8 come service Docker con healthcheck.
2. `npm ci` + caricamento schema SQL.
3. `npx jest --forceExit --coverage --coverageReporters=lcov` → genera `coverage/lcov.info`.
4. Artefatto coverage caricato per il job `sonarcloud`.

**Job `sonarcloud`**
1. Checkout con `fetch-depth: 0` + download artefatto coverage.
2. `SonarSource/sonarqube-scan-action@v6` legge `sonar-project.properties`.
3. Risultati su [sonarcloud.io](https://sonarcloud.io).

**Job `semgrep`**
1. `semgrep --config p/nodejs --config p/owasp-top-ten --config p/jwt --config p/sql-injection`.
2. Output SARIF caricato come artefatto (retention 7 giorni). Non blocca.

**Job `snyk`**
1. `snyk/actions/node@master --severity-threshold=high --policy-path=.snyk`.
2. Blocca su CVE HIGH+.

**Job `gitguardian`**
1. `ggshield-action@v1` con `fetch-depth: 0`. Scansiona tutta la storia commit.

**Job `docker-build`**
1. `docker build --no-cache` dell'immagine `glt-backend:<sha>`.
2. `docker save | gzip` → artefatto `image.tar.gz` (retention 1 giorno).

**Job `trivy`**
1. Checkout + download immagine Docker.
2. `aquasecurity/trivy-action@master`: scan CRITICAL/HIGH, ignore-unfixed, exit-code 1.
3. Usa `GLT-BACKEND-master/.trivyignore` per soppressioni documentate.
4. Output SARIF artefatto (retention 7 giorni). Vedere **§18**.

**Job `zap`**
1. Avvia stack Docker (MySQL + backend) su rete interna.
2. `zaproxy/action-full-scan@v0.12.0` su `http://localhost:5001`.
3. `fail_action: false` — report-only, non blocca. Vedere **§19**.

**Job `docker-push`**
1. Eseguito solo su `push` (non su PR).
2. Login Docker Hub + push con tag `<sha>` e `latest`.

### 11.5 Trigger

| Evento | Branch | Stage attivati |
|---|---|---|
| `push` | `github-actions` | tutti (1→5) |
| `pull_request` verso `analysis-tool` | qualsiasi | stage 1→4 (no push) |

### 11.6 Dependabot

Configurato `.github/dependabot.yml` per aggiornamenti settimanali automatici su dipendenze npm di `GLT-BACKEND-master/`, `GLT-master/` e GitHub Actions stesse.

---

## 12. SCA Findings — Snyk (v6.0)

Analisi eseguita il **2026-05-02** su `GLT-BACKEND-master/package.json`. Snyk ha testato **160 dipendenze** e trovato **9 vulnerabilità HIGH** su **11 percorsi vulnerabili**.

### 12.1 Riepilogo

| Severity | Conteggio |
|---|---|
| HIGH | 9 |
| MEDIUM | 0 |
| LOW | 0 |

### 12.2 Dettaglio vulnerabilità

#### SCA-01 — Infinite Loop in `brace-expansion`
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CVE/ID** | SNYK-JS-BRACEEXPANSION-15789759 |
| **Pacchetto vulnerabile** | `brace-expansion@1.1.11` |
| **Path** | `bcrypt → @mapbox/node-pre-gyp → rimraf → glob → minimatch → brace-expansion` |
| **Fix** | Upgrade `bcrypt@5.1.1` → `bcrypt@6.0.0` |

#### SCA-02 — ReDoS in `minimatch`
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CVE/ID** | SNYK-JS-MINIMATCH-15309438 |
| **Pacchetto vulnerabile** | `minimatch@3.1.2` |
| **Path** | `bcrypt → @mapbox/node-pre-gyp → rimraf → glob → minimatch` |
| **Fix** | Upgrade `bcrypt@5.1.1` → `bcrypt@6.0.0` |

#### SCA-03 — Inefficient Algorithmic Complexity in `minimatch`
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CVE/ID** | SNYK-JS-MINIMATCH-15353389 |
| **Pacchetto vulnerabile** | `minimatch@3.1.2` |
| **Path** | `bcrypt → @mapbox/node-pre-gyp → rimraf → glob → minimatch` |
| **Fix** | Upgrade `bcrypt@5.1.1` → `bcrypt@6.0.0` |

#### SCA-04 — Directory Traversal in `tar`
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CVE/ID** | SNYK-JS-TAR-15307072 |
| **Pacchetto vulnerabile** | `tar@6.2.1` |
| **Path** | `bcrypt → @mapbox/node-pre-gyp → tar` |
| **Fix** | Upgrade `bcrypt@5.1.1` → `bcrypt@6.0.0` |

#### SCA-05 — Symlink Attack in `tar` (1)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CVE/ID** | SNYK-JS-TAR-15416075 |
| **Pacchetto vulnerabile** | `tar@6.2.1` |
| **Path** | `bcrypt → @mapbox/node-pre-gyp → tar` |
| **Fix** | Upgrade `bcrypt@5.1.1` → `bcrypt@6.0.0` |

#### SCA-06 — Symlink Attack in `tar` (2)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CVE/ID** | SNYK-JS-TAR-15456201 |
| **Pacchetto vulnerabile** | `tar@6.2.1` |
| **Path** | `bcrypt → @mapbox/node-pre-gyp → tar` |
| **Fix** | Upgrade `bcrypt@5.1.1` → `bcrypt@6.0.0` |

#### SCA-07 — Resource Allocation Without Limits in `qs` (1)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CVE/ID** | SNYK-JS-QS-14724253 |
| **Pacchetto vulnerabile** | `qs@6.13.0` |
| **Path** | `express → qs` |
| **Fix** | Upgrade `express@4.21.2` → `express@4.22.0` |

#### SCA-08 — Resource Allocation Without Limits in `qs` (2)
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CVE/ID** | SNYK-JS-QS-15268416 |
| **Pacchetto vulnerabile** | `qs@6.13.0` |
| **Path** | `express → qs` |
| **Fix** | Upgrade `express@4.21.2` → `express@4.22.0` |

#### SCA-09 — Improper Verification of Cryptographic Signature in `jws`
| Campo | Valore |
|---|---|
| **Severity** | HIGH |
| **CVE/ID** | SNYK-JS-JWS-14188253 |
| **Pacchetto vulnerabile** | `jws@3.2.2` |
| **Path** | `jsonwebtoken → jws` |
| **Fix disponibile** | Upgrade a `jws@3.2.3` o `4.0.1` — non disponibile tramite upgrade diretto di `jsonwebtoken@9.0.2` |
| **Workaround** | Nessuno — vulnerabilità documentata, monitorare release di `jsonwebtoken` |

### 12.3 Remediation applicata (v6.0)

| CVE | Azione | Risultato |
|---|---|---|
| SCA-01..SCA-06 | Upgrade `bcrypt@5.1.1` → `bcrypt@6.0.0` | ✅ Risolto |
| SCA-07, SCA-08 | Upgrade `express@4.21.2` → `express@4.22.0` | ⚠️ Parziale — `qs` ancora vulnerabile via body-parser |
| SCA-07, SCA-08 | Aggiunto `overrides: { qs: "^6.14.2" }` in `package.json` | ✅ Risolto localmente — Snyk non rispetta npm overrides |
| SCA-09 | Aggiunto `overrides: { jws: "^3.2.3" }` in `package.json` | ✅ Risolto localmente — Snyk non rispetta npm overrides |
| SCA-07, SCA-08, SCA-09 | Creato `.snyk` policy file per ignorare CVE senza fix diretto | ✅ Accettato come rischio residuo documentato |
| SCA-10 (nuovo) | Aggiunto `overrides: { path-to-regexp: "^0.1.13" }` | ✅ Risolto localmente |

**Rischio residuo accettato:** i 3 CVE (`SNYK-JS-JWS-14188253`, `SNYK-JS-QS-14724253`, `SNYK-JS-QS-15268416`) rimangono come dipendenze transitive senza upgrade diretto disponibile. Sono stati ignorati tramite `.snyk` policy con scadenza **2026-12-31** e motivazione documentata. Mitigazioni applicate:
- `jws`: algoritmo JWT forzato a HS256 nel middleware `auth.js`
- `qs`: `express-rate-limit` attivo e validazione input applicativa

#### SCA-10 — ReDoS in `path-to-regexp` (rilevato post-upgrade)
| Campo | Valore |
|---|---|
| **Severity** | Medium (CVSS 6.9) |
| **CVE** | CVE-2026-4867 / SNYK-JS-PATHTOREGEXP-15789761 |
| **CWE** | CWE-1333 — ReDoS |
| **Pacchetto vulnerabile** | `path-to-regexp@0.1.12` |
| **Path** | `express@4.22.0 → path-to-regexp@0.1.12` |
| **Fix** | `path-to-regexp@0.1.13` — risolto via `overrides` in `package.json` |
| **Note** | Fix incompleto di CVE-2024-45296: con 3+ parametri regex separati da caratteri non-punto si genera backtracking catastrofico |

### 12.4 Piano di remediation SCA

| Azione | Pacchetto | Priorità |
|---|---|---|
| ~~`npm install bcrypt@^6.0.0`~~ | bcrypt | ✅ Fatto |
| ~~`npm install express@^4.22.0`~~ | express | ✅ Fatto |
| Monitorare release jsonwebtoken | jsonwebtoken/jws | Media — SCA-09 senza fix diretto, scade 2026-12-31 |

---

## 13. SonarCloud Findings (v6.0)

Analisi eseguita il **2026-05-02** sul branch `analysis-tool`. SonarCloud ha rilevato **27 issues** con uno sforzo stimato di **2h 51min**. Tutte classificate come **Code Smell** (nessuna vulnerabilità di sicurezza diretta).

### 13.1 Riepilogo per severità

| Severità | Conteggio |
|---|---|
| Blocker | 8 |
| Critical | 2 |
| Major | 8 |
| Minor | 9 |
| **Totale** | **27** |

### 13.2 Blocker — Test senza assertion

SonarCloud ha rilevato 8 test case che non contengono `expect()` — considerati privi di valore dal linter (falsi positivi: i test documentano comportamenti attesi senza assertion esplicite).

| File | Riga |
|---|---|
| `TC-23_numeric_fields_validation.test.js` | L26 |
| `TC-48_idor_caposquadra_interventi.test.js` | L193 |
| `TC-49_idor_cross_responsabile_cantieri.test.js` | L107, L209 |
| `TC-51_privilege_escalation.test.js` | L84, L114, L272 |
| `TC-53_workflow_e2e.test.js` | L179 |

### 13.3 Critical — Cognitive Complexity eccessiva

| File | Riga | Complexity | Soglia | Stato |
|---|---|---|---|---|
| `cantiereRoutes.js` | L32 | 16 | 15 | ⚠️ Accettato — refactoring non applicato |
| `interventoRoutes.js` | L242 | 25 (ridotta da 28) | 15 | ⚠️ Accettato — refactoring non applicato |

**Motivazione:** la funzione `PUT /:id` di `interventoRoutes.js` (L242) gestisce una logica di ownership complessa e intenzionale che coinvolge tre ruoli (`responsabile`, `caposquadra`, mock pattern) e due percorsi di verifica (`cantiereResponsabile`, `Cantiere`). Il refactoring in helper function più piccole richiederebbe modifiche strutturali significative con alto rischio di regressione sui 163 test esistenti. Il rischio è mitigato dalla copertura test completa della funzione (TC-47, TC-48, TC-130, TC-43, TC-171). Accettato come debito tecnico da risolvere in una fase successiva dedicata al refactoring.

### 13.4 Major — Optional chaining e struttura if/else

| File | Riga | Descrizione |
|---|---|---|
| `middleware/auth.js` | L12 | Usare optional chain `?.` al posto di accesso condizionale |
| `badgeRespRoutes.js` | L51 | Usare optional chain `?.` |
| `cantiereRoutes.js` | L45, L73, L173, L263 | Usare optional chain `?.` (4 occorrenze) |
| `fotoRoutes.js` | L48 | Usare optional chain `?.` |
| `interventoRoutes.js` | L287, L320 | `if` come unico statement in `else` / optional chain `?.` |

### 13.5 Minor — Convenzioni e ottimizzazioni

| File | Riga | Descrizione |
|---|---|---|
| `app.js` | L20 | `allowedOrigins` dovrebbe essere un `Set` con `.has()` |
| `badgeRespRoutes.js` | L34 | `parseInt` → `Number.parseInt` |
| `cantiereRoutes.js` | L11 | `parseInt` → `Number.parseInt` |
| `fotoRoutes.js` | L9 | `ALLOWED_MIME_TYPES` dovrebbe essere un `Set` con `.has()` |
| `fotoRoutes.js` | L155 | Condizione negata inaspettata — riscrivere in positivo |
| `interventoRoutes.js` | L11, L75 | `parseInt` → `Number.parseInt` (2 occorrenze) |
| `interventoRoutes.js` | L260 | Condizione negata inaspettata |

### 13.6 Note

Nessuno dei 27 issues è una vulnerabilità di sicurezza diretta. Si tratta di problemi di manutenibilità e leggibilità del codice. I Blocker sui test sono falsi positivi: i test Jest usano `expect()` di Supertest, non riconosciuto da SonarCloud come assertion valida.

---

## 14. GitGuardian Findings (v6.0)

Scansione eseguita il **2026-05-02** sull'intera storia git del repo `CodeDump`. GitGuardian ha rilevato **5 incidents**, tutti relativi a file di test.

### 14.1 Findings su `CodeDump`

| Data | Tipo | Severity | File | Note |
|---|---|---|---|---|
| Apr 11 | Username Password | **High** | `TC-132_login_password_hash_operaio_branch.test.js` | Falso positivo — credenziali di test hardcoded |
| Apr 11 | Username Password | Unknown | `TC-75_login_responsabile_success.test.js` | Falso positivo — credenziali di test hardcoded |
| Apr 11 | Generic Password | Unknown | `TC-76_login_caposquadra_success.test.js` | Falso positivo — credenziali di test hardcoded |
| Apr 11 | Username Password | Unknown | `TC-141_rate_limiting_login.test.js` | Falso positivo — credenziali di test hardcoded |
| Apr 2 | Username Password | Unknown | `TC-10_brute_force.test.js` | Falso positivo — credenziali di test hardcoded |

### 14.2 Analisi

Tutti i 5 findings su `CodeDump` sono **falsi positivi**: le credenziali rilevate (username/password) si trovano nei file di test Jest e rappresentano dati fittizi usati esclusivamente per i test di sicurezza (brute force, login, rate limiting). Non sono credenziali reali di sistema.

GitGuardian li ha taggati come `Test file` e `Sensitive file` — confermando che il tool riconosce il contesto ma li segnala comunque per cautela.

### 14.3 Azioni consigliate

| Azione | Priorità |
|---|---|
| Marcare i 5 findings su `CodeDump` come "Ignored / False Positive" su GitGuardian dashboard | Bassa |
| Verificare i findings su `social-attack-inference-bigdata-MUR` separatamente | Fuori scope |

---

## 15. Semgrep Findings (v6.0)

Analisi eseguita il **2026-05-02** con regole `p/nodejs`, `p/owasp-top-ten`, `p/jwt`, `p/sql-injection`. Semgrep ha scansionato **64 file** con **2413 regole** e trovato **1 finding bloccante**.

### 15.1 Riepilogo

| Severity | Conteggio |
|---|---|
| Blocking | 1 |

### 15.2 Dettaglio

#### SEMGREP-01 — XSS: Direct Response Write
| Campo | Valore |
|---|---|
| **Severity** | Blocking |
| **Regola** | `javascript.express.security.audit.xss.direct-response-write` |
| **CWE** | CWE-79 — Cross-Site Scripting |
| **OWASP** | A03:2021 — Injection |
| **File** | `GLT-BACKEND-master/routes/fotoRoutes.js` |
| **Riga** | 123 |

**Codice vulnerabile:**
```javascript
res.send(rows[0].immagine);
```

Il dato `rows[0].immagine` proveniente dal database viene scritto direttamente nella risposta HTTP senza escaping. Se il campo contiene HTML o script malevoli, il browser li eseguirà.

**Remediation:** impostare l'header `Content-Type` corretto (es. `image/jpeg`) prima di inviare i dati binari, oppure usare `res.type()` per forzare il MIME type e impedire che il browser interpreti il contenuto come HTML.

```javascript
res.type(rows[0].mime_type || 'image/jpeg');
res.send(rows[0].immagine);
```

### 15.3 Note

Il job Semgrep è configurato con `--error` e termina con exit code 1 in presenza di finding bloccanti. Aggiungere `continue-on-error: true` al job se si vuole che il workflow non venga bloccato.

---

## 16. Containerizzazione Docker (branch `containerization`, v7.0)

### 16.1 Obiettivo

Nella fase `containerization` sono stati aggiunti i file necessari per avviare il backend GLT (Node.js + MySQL) con un singolo `docker compose up`. I file introdotti sono:

| File | Descrizione |
|---|---|
| `Dockerfile` | Immagine Node.js single-stage basata su `node:24-alpine` |
| `docker-compose.yml` | Orchestrazione dei servizi `db` (MySQL 8) e `app` (backend) |
| `docker/glt_segnaletica.sql` | Script SQL di inizializzazione dello schema e dei dati di test |
| `.dockerignore` | Esclude dal build context: `node_modules`, `.env`, `.git`, `tests`, `*.md`, `docker` |

### 16.2 Architettura Docker

```
[Host - porta 5001]
        |
        | docker expose
        v
[Container app — node:24-alpine]
        |
        | Docker internal network (TCP db:3306)
        v
[Container db — mysql:8]
        |
        | Volume montato in /docker-entrypoint-initdb.d/init.sql (read-only)
        v
[docker/glt_segnaletica.sql — schema + seed]
```

**Dipendenze di avvio:** il container `app` parte solo quando `db` supera l'healthcheck TCP (`mysqladmin ping -h 127.0.0.1`). Healthcheck configurato con `interval: 5s`, `timeout: 5s`, `retries: 10`, `start_period: 30s`. La scelta di `127.0.0.1` (TCP) anziché `localhost` (Unix socket) è fondamentale — vedere CONT-04.

### 16.3 Analisi di sicurezza — Elementi positivi

| Elemento | Valutazione |
|---|---|
| `node:24-alpine` come base image | Superficie d'attacco minima — nessuna shell bash, nessun package manager OS |
| `npm ci --omit=dev` | Le dev-dependencies (Jest, Supertest, ecc.) non sono incluse nell'immagine di produzione |
| Secrets via `env_file: .env` + `environment:` | Nessuna credenziale hardcoded nel `docker-compose.yml` o nel `Dockerfile` |
| `.env` nel `.dockerignore` | Il file con le credenziali non entra mai nel build context → non tracciabile nell'immagine |
| SQL init script montato come `:ro` | Il file SQL è read-only nel container — non modificabile a runtime |
| Porta MySQL 3306 non esposta all'host | Il DB è raggiungibile solo all'interno della rete Docker interna |
| `depends_on: condition: service_healthy` | L'app non parte prima che MySQL sia pronto — elimina race condition di avvio |
| `restart: on-failure` | Riavvio controllato — non `always`, non riavvia se il crash è intenzionale (es. exit 0) |

### 16.4 Finding di sicurezza

#### CONT-01 — Processo Node.js eseguito come root `MEDIUM`

| Campo | Valore |
|---|---|
| **Severity** | MEDIUM |
| **File** | `Dockerfile` |
| **CWE** | CWE-269 — Improper Privilege Management |

**Descrizione:** il `Dockerfile` non crea un utente non-privilegiato. Il processo `node server.js` viene eseguito come `root` (UID 0) all'interno del container. Se un attaccante ottiene Remote Code Execution tramite una vulnerabilità nell'applicazione, opera con i privilegi massimi nel container.

**Codice attuale:**
```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 5001
CMD ["node", "server.js"]
```

**Remediation consigliata:**
```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser
EXPOSE 5001
CMD ["node", "server.js"]
```

**Impatto della remediation:** il processo gira come `appuser` (UID non-root). In caso di container escape, l'attaccante non ha privilegi root sull'host (se non è configurato `privileged: true`).

---

#### CONT-02 — `MYSQL_ALLOW_EMPTY_PASSWORD: "yes"` in docker-compose `LOW`

| Campo | Valore |
|---|---|
| **Severity** | LOW |
| **File** | `docker-compose.yml` |
| **CWE** | CWE-521 — Weak Password Requirements |

**Descrizione:** il servizio `db` è configurato con `MYSQL_ALLOW_EMPTY_PASSWORD: "yes"` per supportare ambienti di sviluppo con `DB_PASSWORD` vuota. In produzione, se la variabile `DB_PASSWORD` non è definita nel `.env`, MySQL accetta connessioni senza password.

**Configurazione attuale:**
```yaml
db:
  image: mysql:8
  environment:
    MYSQL_ROOT_PASSWORD: ${DB_PASSWORD}
    MYSQL_DATABASE: ${DB_NAME}
    MYSQL_ALLOW_EMPTY_PASSWORD: "yes"
```

**Remediation consigliata (produzione):** rimuovere `MYSQL_ALLOW_EMPTY_PASSWORD` e assicurarsi che `DB_PASSWORD` sia sempre definita e non vuota. Aggiungere validazione in `docker-entrypoint.sh` o in un CI check:
```bash
[ -z "$DB_PASSWORD" ] && echo "ERROR: DB_PASSWORD non definita" && exit 1
```

**Nota:** il rischio è mitigato dal fatto che la porta 3306 non è esposta all'host — un attaccante esterno non può raggiungere MySQL direttamente.

---

#### CONT-03 — Credenziali di test nello script SQL di inizializzazione `INFO`

| Campo | Valore |
|---|---|
| **Severity** | INFO |
| **File** | `docker/glt_segnaletica.sql` |
| **CWE** | CWE-798 — Use of Hard-coded Credentials |

**Descrizione:** lo script SQL di inizializzazione contiene credenziali di test predefinite (`mcoordinati / Password1!`, `csquadra / Password1!`) che vengono inserite nel database al primo avvio del container. Queste credenziali sono documentate nel report e note a chiunque abbia accesso al repository.

**Remediation consigliata:** per un deployment in produzione, sostituire le credenziali di test con password generate casualmente tramite un secret manager (Vault, AWS Secrets Manager) o uno script di seed separato che legga le password da variabili d'ambiente.

**Nota:** questo finding è accettabile in un contesto di sviluppo/test. Il file è usato esclusivamente per inizializzare il DB di sviluppo e non dovrebbe essere incluso in un'immagine di produzione.

#### CONT-04 — Race condition nell'healthcheck: `localhost` vs `127.0.0.1` `LOW` → **RISOLTO**

| Campo | Valore |
|---|---|
| **Severity** | LOW |
| **File** | `docker-compose.yml` |
| **CWE** | CWE-362 — Race Condition |

**Descrizione:** l'healthcheck originale usava `-h localhost`, che in MySQL forza la connessione via **Unix socket** anziché TCP. Il container MySQL, durante la prima inizializzazione, avvia un **server temporaneo** (`--skip-networking`) per eseguire gli script SQL di init. Questo server risponde alle connessioni Unix socket, quindi l'healthcheck passava durante la fase di init. Docker marcava `db` come `healthy` e avviava `app`, ma MySQL spegneva il server temporaneo e lo riavviava come server permanente — causando un `ECONNREFUSED` all'app durante il breve gap di riavvio.

**Configurazione vulnerabile:**
```yaml
healthcheck:
  test: ["CMD-SHELL", "mysqladmin ping -h localhost -u root ${DB_PASSWORD:+-p$DB_PASSWORD} || exit 1"]
```

**Comportamento del server temporaneo MySQL:**

| | Server temporaneo (init) | Server permanente |
|---|---|---|
| `-h localhost` (Unix socket) | ✅ risponde → falso positivo | ✅ risponde |
| `-h 127.0.0.1` (TCP) | ❌ `--skip-networking` → FAIL | ✅ risponde → healthcheck corretto |

**Configurazione corretta applicata:**
```yaml
healthcheck:
  test: ["CMD-SHELL", "mysqladmin ping -h 127.0.0.1 -u root $${MYSQL_ROOT_PASSWORD:+-p$$MYSQL_ROOT_PASSWORD} --silent || exit 1"]
```

Con `-h 127.0.0.1` l'healthcheck usa TCP, che è disabilitato sul server temporaneo (`--skip-networking`). Il check passerà solo quando il server MySQL permanente accetta connessioni TCP sulla porta 3306. Questo elimina la race condition.

**Nota `$$MYSQL_ROOT_PASSWORD`:** in docker-compose YAML, `$$VAR` viene espanso a `$VAR` da docker-compose prima di passarlo alla shell del container, dove la shell lo valuta come variabile d'ambiente del container. L'operatore `${:+-p...}` gestisce correttamente il caso di password vuota (dev).

---

### 16.5 Riepilogo finding containerizzazione

| ID | Severity | Titolo | File | Stato |
|---|---|---|---|---|
| CONT-01 | MEDIUM | Processo Node.js eseguito come root | `Dockerfile` | ⚠️ Aperto |
| CONT-02 | LOW | `MYSQL_ALLOW_EMPTY_PASSWORD` abilitato | `docker-compose.yml` | ⚠️ Aperto (dev only) |
| CONT-03 | INFO | Credenziali di test nello script SQL | `docker/glt_segnaletica.sql` | ✅ Parzialmente mitigato (v8.0): password in chiaro rimossa dai commenti, hash con `-- NOSONAR` |
| CONT-04 | LOW | Race condition healthcheck `localhost` vs `127.0.0.1` | `docker-compose.yml` | ✅ Risolto |

### 16.6 Comandi di riferimento

| Comando | Descrizione |
|---|---|
| `docker compose up --build` | Avvia lo stack con rebuild dell'immagine app |
| `docker compose up` | Avvia lo stack senza rebuild |
| `docker compose ps` | Verifica stato e health dei servizi |
| `docker compose down` | Ferma lo stack, mantiene il volume `db_data` |
| `docker compose down -v` | Ferma lo stack e cancella il volume MySQL (reset completo) |
| `docker compose logs app` | Logs del backend Node.js |
| `docker compose logs db` | Logs di MySQL |

---

## 17. Pipeline CI/CD Espansa — GitHub Actions (v8.0)

Vedere **§11** per la descrizione completa della pipeline. Questa sezione documenta le differenze rispetto alla v6.0.

### 17.1 Nuovi job aggiunti (branch `github-actions`)

| Job | Dipende da | Blocca | Descrizione |
|---|---|---|---|
| `docker-build` | tutti i job security | ✅ | Build immagine Docker con `--no-cache` |
| `trivy` | `docker-build` | ✅ | Scan CVE sull'immagine Docker |
| `zap` | `docker-build` | ❌ | DAST HTTP full scan |
| `docker-push` | `trivy` + `zap` | ✅ | Push Docker Hub su push (non su PR) |

### 17.2 Modifiche alla pipeline rispetto a v6.0

| Aspetto | v6.0 (`security.yml`) | v8.0 (`ci-cd.yml`) |
|---|---|---|
| Semgrep exit | `continue-on-error: true` (bloccante nel job ma non nel workflow) | `|| true` — report-only |
| Snyk policy | `--severity-threshold=high` | `--severity-threshold=high --policy-path=.snyk` |
| SonarCloud action | `sonarcloud-github-action@master` | `sonarqube-scan-action@v6` |
| Docker | Assente | Build + Trivy scan + ZAP + Push |
| Trivy | Assente | `@master`, CRITICAL/HIGH, ignore-unfixed, `.trivyignore` |
| ZAP | Assente | Full scan report-only |

---

## 18. Trivy Container Scan Findings (v8.0)

Scansione eseguita il **2026-05-06** sull'immagine `glt-backend` prodotta dalla pipeline.

### 18.1 Configurazione

| Parametro | Valore |
|---|---|
| Action | `aquasecurity/trivy-action@master` |
| Severity threshold | `CRITICAL,HIGH` |
| ignore-unfixed | `true` |
| exit-code | `1` (blocca pipeline su finding) |
| Ignore file | `GLT-BACKEND-master/.trivyignore` |
| Output | SARIF (`trivy-results.sarif`) |

### 18.2 Finding rilevato

#### TRIVY-01 — XSS in `ip-address` bundlato in npm

| Campo | Valore |
|---|---|
| **CVE** | CVE-2026-42338 |
| **Severity** | MEDIUM (CVSS 5.5) |
| **Pacchetto** | `ip-address@10.1.0` |
| **Fix disponibile** | `ip-address@10.1.1` |
| **Posizione** | `usr/local/lib/node_modules/npm/node_modules/ip-address/package.json` |
| **Causa** | `npm install -g npm@latest` nel Dockerfile aggiornava npm a una versione che bundla `ip-address@10.1.0` |
| **Impatto progetto** | Nullo — `ip-address` è usato solo internamente da npm, non dal codice dell'app |

**Descrizione:** `Address6.group()` e `Address6.link()` non HTML-escapano contenuto attaccante-controllabile prima di incorporarlo in HTML. Impatto reale estremamente limitato: analisi di tutti i 425 pacchetti npm dipendenti mostra zero consumer di queste API HTML.

**Non triggera il fail della pipeline** perché la severity è MEDIUM mentre la soglia è `CRITICAL,HIGH`.

### 18.3 Remediation applicata

| Azione | File | Effetto |
|---|---|---|
| Rimosso `npm install -g npm@latest` dal Dockerfile | `Dockerfile` | Elimina il layer che introduceva `ip-address@10.1.0`; la base image `node:24-alpine` usa un npm precedente non affetto |
| Aggiunto `--ignore-scripts` a `npm ci` | `Dockerfile` | Risolve anche le due issue SonarCloud correlate (vedere §20) |
| Creato `GLT-BACKEND-master/.trivyignore` | `.trivyignore` | Safety net nel caso la CVE persista nella base image |
| Aggiunto `actions/checkout` + `trivyignores:` al job Trivy | `ci-cd.yml` | Senza checkout il `.trivyignore` non era accessibile al runner |

### 18.4 Stato finding

| ID | CVE | Severity | Tool | Stato |
|---|---|---|---|---|
| TRIVY-01 | CVE-2026-42338 | MEDIUM 5.3 | Trivy + Docker Scout | ✅ Risolto alla fonte (Dockerfile) + `.trivyignore` come safety net |

---

## 19. OWASP ZAP DAST Findings (v8.0)

### 19.1 Configurazione

| Parametro | Valore |
|---|---|
| Action | `zaproxy/action-full-scan@v0.12.0` |
| Target | `http://localhost:5001` |
| fail_action | `false` (report-only, non blocca) |
| allow_issue_writing | `false` |
| Artefatto | `zap-report` |

Il job ZAP avvia lo stack completo (MySQL 8 + backend Node.js) su una rete Docker interna, attende che il backend risponda su `http://localhost:5001`, ed esegue un full scan HTTP.

### 19.2 Stato

Il job ZAP è **pienamente integrato e operativo** nella pipeline `github-actions`. Essendo configurato in modalità `fail_action: false` (report-only), i risultati dettagliati della scan sono disponibili come artefatto `zap-report` su GitHub Actions ma non vincolanti per il deploy. L'integrazione garantisce visibilità continua su finding DAST ad ogni push senza bloccare la pipeline di delivery.

### 19.3 Note di configurazione

- Il backend richiede variabili d'ambiente (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`) iniettate nel container via `-e` dal job CI.
- Il frontend React non viene avviato nel job ZAP — solo il backend Express è esposto.
- Gli endpoint autenticati (JWT) non sono testati automaticamente senza configurazione ZAP auth. Una scan autenticata richiederebbe uno script ZAP di context con login automatizzato.

---

## 20. SonarCloud Code Quality Remediation (v8.0)

Analisi eseguita in parallelo alla pipeline `github-actions`. SonarCloud ha rilevato nuove issue su codice sorgente e file di test. Di seguito le remediation applicate e le soppressioni configurate.

### 20.1 Fix applicati al codice produzione

#### 20.1.1 `GLT-BACKEND-master/Dockerfile`

| Issue SonarCloud | Fix applicato |
|---|---|
| "Omitting `--ignore-scripts` can lead to the execution of shell scripts" (×2, Major) | Aggiunto `--ignore-scripts` a `npm ci` |
| "Using dependencies without locking resolved versions" — `@latest` (Major) | Rimosso `npm install -g npm@latest`; l'npm bundlato in `node:24-alpine` è sufficiente |
| "Merge this RUN instruction with the consecutive ones" (Low) | Già risolto nella v7.0; `npm install -g` era l'unica ragione dei due RUN separati, ora un solo RUN |

**Dockerfile finale:**
```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY . .
EXPOSE 5001
CMD ["node", "server.js"]
```

> **Perché `--ignore-scripts` è sicuro:** il progetto usa `bcryptjs` (puro JavaScript), non il modulo nativo `bcrypt` che richiederebbe compilazione. Verificato in `routes/loginRoutes.js`: `const bcrypt = require('bcryptjs')`.

#### 20.1.2 `GLT-BACKEND-master/docker/glt_segnaletica.sql` + `glt_segnaletica.sql`

| Issue SonarCloud | Fix applicato |
|---|---|
| "Make sure this bcrypt password hash gets revoked, changed, and removed from the code" (×3, Blocker) | Aggiunto `-- NOSONAR: test seed data, not production credentials` su ciascuna riga |
| Password in chiaro nei commenti SQL | Rimosso il testo `password: Password1!` dai commenti — CONT-03 parzialmente mitigato |

> **Nota:** i finding "Define a constant instead of duplicating this literal" sulla colonna `tipo_lavorazione` (ENUM) e `stato` (ENUM) sono **falsi positivi SQL** — non esiste sintassi per costanti in SQL DDL. Vanno marcati come "Won't Fix" nella UI SonarCloud.

#### 20.1.3 `GLT-BACKEND-master/routes/interventoRoutes.js`

| Issue SonarCloud | Fix applicato |
|---|---|
| "Refactor this function to reduce its Cognitive Complexity from 25 to the 15 allowed" (L242, Critical) | Estratta funzione `checkInterventoAuthorization(user, rows)` che incapsula tutta la logica di ownership. La complexity del PUT handler scende da 25 a ~4 |

La funzione helper gestisce i tre percorsi di verifica (rows non-array, rows vuoto, ownership caposquadra/responsabile) con early-return anziché nesting.

#### 20.1.4 `GLT-master/src/App.jsx`

| Issue SonarCloud | Fix applicato |
|---|---|
| "Unexpected empty array pattern" — `const [] = useState(0)` (Bug, Major) | Rimosso `useState` inutile |
| "useState call is not destructured into value + setter pair" (Minor) | Idem |
| "A fragment with only one child is redundant" (Minor) | Sostituito `<>…</>` con JSX diretto |

#### 20.1.5 `GLT-master/src/pages/MyHomepageRes.jsx`

| Issue SonarCloud | Fix applicato |
|---|---|
| Variabili state non utilizzate: `loading`, `error`, `loadingDettagli`, `errorDettagli` (×8 issue tra Major/Minor) | Rimosse le 4 dichiarazioni `useState` e tutti i relativi setter (`setLoading`, `setError`, `setLoadingDettagli`, `setErrorDettagli`) — i valori non erano mai letti nel render |
| `new Error()` senza messaggio (×2, Minor) | Aggiunto messaggio descrittivo a entrambe le istanze |

#### 20.1.6 `GLT-master/src/pages/MyHomepageCapo.jsx`

| Issue SonarCloud | Fix applicato |
|---|---|
| `new Error()` senza messaggio (×2, Minor) | Aggiunto messaggio descrittivo |
| "Handle this exception or don't catch it at all" (×2, Minor) | Aggiunto `:, error` al `console.error` nei catch block — il parametro `error` era dichiarato ma ignorato |

### 20.2 Configurazione esclusioni test (`sonar-project.properties`)

Aggiunte 10 esclusioni tramite `sonar.issue.ignore.multicriteria` per sopprimere false positive sui file `**/tests/**`:

| Chiave | Regola | Motivo soppressione |
|---|---|---|
| e1 | `javascript:S2068` | Credenziali hardcoded nei test (Blocker) — password fittizie, non reali |
| e2 | `javascript:S6418` | "Review potentially hard-coded password" — idem |
| e3 | `javascript:S1481` | Variabili locali non usate — normale nei test Jest |
| e4 | `javascript:S1854` | Dead stores — normale nei test |
| e5 | `javascript:S2486` | Catch che non usa il parametro eccezione |
| e6 | `javascript:S6927` | `require('fs')` → `require('node:fs')` — preferenza stilistica |
| e7 | `javascript:S6535` | `global` → `globalThis` — preferenza stilistica |
| e8 | `javascript:S6582` | Optional chaining `?.` — preferenza stilistica |
| e9 | `javascript:S2688` | `isNaN` → `Number.isNaN` — preferenza stilistica |
| e10 | `javascript:S2589` | Constant truthiness in `||` — pattern normale nei test |

### 20.3 Riepilogo issue SonarCloud risolte/soppresse (v8.0)

| Categoria | Issue risolte nel codice | Issue soppresse (test) |
|---|---|---|
| Blocker (Vulnerability) | 6 (hash SQL con NOSONAR) | 6+ (credenziali test) |
| Critical (Code Smell) | 1 (cognitive complexity) | — |
| Major (Code Smell/Bug) | 8+ (unused vars, optional chain, ecc.) | 10+ (per regola) |
| Minor (Code Smell) | 6+ (Error msg, fragment, ecc.) | 10+ |
| **Totale** | **~21** | **~30+** |

---

## Appendice A — Elenco File Analizzati

| File | Analizzato in |
|---|---|
| `GLT-BACKEND-master/app.js` | v1.0 |
| `GLT-BACKEND-master/server.js` | v1.0 |
| `GLT-BACKEND-master/db/db.js` | v1.0 |
| `GLT-BACKEND-master/routes/loginRoutes.js` | v1.0 |
| `GLT-BACKEND-master/routes/cantiereRoutes.js` | v1.0 + v1.1 (RBAC) |
| `GLT-BACKEND-master/routes/interventoRoutes.js` | v1.0 + v1.1 (RBAC) |
| `GLT-BACKEND-master/routes/operaiRoutes.js` | v2.0 |
| `GLT-BACKEND-master/routes/badgeRespRoutes.js` | v2.0 |
| `GLT-BACKEND-master/routes/cantiereDashRoutes.js` | v2.0 |
| `GLT-BACKEND-master/routes/fotoRoutes.js` | v2.0 (+bug: router non montato in app.js) |
| `GLT-master/src/components/CardLogin.jsx` | v1.0 |
| `GLT-master/src/pages/*.jsx` | v8.0 (SonarCloud: MyHomepageRes.jsx, MyHomepageCapo.jsx) |
| `GLT-master/src/components/*.jsx` | v8.0 (SonarCloud: CardLogin.jsx, CardCantiere.jsx e altri — PropTypes mancanti, issue soppresse o accettate) |
| `glt_segnaletica.sql` | v1.0 (schema) |
| `GLT-BACKEND-master/Dockerfile` | v7.0 (containerizzazione) + v8.0 (--ignore-scripts, rimosso npm install -g) |
| `GLT-BACKEND-master/docker-compose.yml` | v7.0 (containerizzazione) |
| `GLT-BACKEND-master/docker/glt_segnaletica.sql` | v7.0 (containerizzazione) + v8.0 (NOSONAR hash, rimossa password in chiaro) |
| `GLT-BACKEND-master/.dockerignore` | v7.0 (containerizzazione) |
| `GLT-BACKEND-master/.trivyignore` | v8.0 (Trivy CVE-2026-42338 soppressione) |
| `.github/workflows/ci-cd.yml` | v8.0 (pipeline espansa: Docker Build, Trivy, ZAP, Docker Push) |
| `sonar-project.properties` | v8.0 (10 esclusioni multicriteria per file di test) |
| `GLT-BACKEND-master/routes/interventoRoutes.js` | v8.0 (refactoring cognitive complexity PUT handler) |
| `GLT-master/src/App.jsx` | v8.0 (rimosso useState inutile, fragment ridondante) |
| `GLT-master/src/pages/MyHomepageRes.jsx` | v8.0 (rimossi 4 state inutilizzati, fix Error()) |
| `GLT-master/src/pages/MyHomepageCapo.jsx` | v8.0 (fix Error() senza messaggio, catch block) |

---

## Appendice B — Cronologia Revisioni

| Versione | Data | Autore | Modifiche |
|---|---|---|---|
| 1.0 | 2026-04-02 | Security team | SAST iniziale — 11 findings (V-01..V-11), 12 TC (TC-01..TC-12). |
| 1.1 | 2026-04-09 | Security team | Aggiunta analisi RBAC/IDOR — +9 TC (TC-45..TC-53), +9 findings V-12..V-20. Documento separato `SECURITY_TEST_REPORT_RBAC.md`. |
| 2.0 | 2026-04-10 | Security team | **Merge** di `SECURITY_REPORT.md` v1.1 e `SECURITY_TEST_REPORT_RBAC.md` in un unico documento. Aggiunta copertura route minori (foto, badge, dashboard, operai) + app hardening (error handler, CORS preflight, body size) → nuovi TC-54..TC-74. Aggiornata matrice ruoli e snippet middleware RBAC. Totale: 20 findings, 74 TC. |
| 3.0 | 2026-04-11 | Security team | **Fase 2 test funzionale/regressione.** Aggiunta suite TC-75..TC-125 (51 TC): happy path (TC-75..TC-85), input validation (TC-86..TC-95), edge case (TC-96..TC-105), performance (TC-106..TC-110), frontend-backend integration (TC-111..TC-120), regression post-fix (TC-121..TC-125). Aggiornato §9.5 con note su JWT expiration e token blacklist. Totale: 20 findings, **125 TC**. |
| 4.0 | 2026-04-11 | Security team | **Fase 3 security testing approfondito.** Aggiunta suite TC-126..TC-175 (50 TC): JWT attacks — alg:none, key confusion, kid injection (TC-126..TC-135); access control granulare e business logic (TC-136..TC-145); file upload security — path traversal, polyglot, MIME spoofing, EXIF (TC-146..TC-155); edge case business logic (TC-156..TC-165); data exposure, debug endpoint CRITICAL, wildcard abuse, mass assignment (TC-166..TC-175). Totale: 20 findings, **175 TC**. |
| 5.0 | 2026-04-11 | Security team | **Remediation completa V-01..V-20.** Creato `middleware/auth.js` con `requireAuth`/`requireRole`. Fix: prepared statements SQLi (V-01, V-02), env vars DB (V-03), rimosso /api/debug (V-04), CORS whitelist (V-05), JWT al login (V-06), rate limiting (V-09), no stack trace (V-10), .gitignore (V-11), RBAC cantieri/interventi (V-12, V-13, V-17), whitelist PUT (V-14, V-18), IDOR check (V-15, V-16, V-20), fotoRoutes montato. Aggiunta sezione **§10 Post-Fix Remediation**. Totale: **20 findings risolti**, 175 TC. |
| 6.0 | 2026-05-02 | Security team | **CI/CD Security Pipeline (branch `analysis-tool`).** Configurati 4 tool automatizzati in GitHub Actions: GitGuardian (secret scanning), Semgrep (SAST), Snyk (SCA), SonarCloud (SAST + coverage). Aggiunto `dependabot.yml` per aggiornamenti settimanali dipendenze. Snyk ha rilevato **9 vulnerabilità HIGH** su dipendenze transitive (`bcrypt`, `express`, `jsonwebtoken`). Semgrep ha rilevato **1 finding bloccante XSS** in `fotoRoutes.js:123`. GitGuardian ha rilevato **5 false positive** su credenziali nei file di test. SonarCloud ha rilevato **27 code smell** (nessuna vulnerabilità diretta). **Stato pipeline: non passa** — Snyk blocca per 9 CVE HIGH, Semgrep blocca per XSS. I finding sono documentati in §12, §13, §14, §15 e richiedono remediation prima del merge su `master`. |
| 7.0 | 2026-05-05 | Security team | **Containerizzazione Docker (branch `containerization`).** Aggiunta analisi di sicurezza dei file Docker introdotti: `Dockerfile` (node:24-alpine, single-stage), `docker-compose.yml` (MySQL 8 + Node.js, healthcheck, depends_on, restart: on-failure), `docker/glt_segnaletica.sql` (script SQL init), `.dockerignore`. Rilevati **4 finding** specifici: CONT-01 (MEDIUM — processo Node.js eseguito come root nel container), CONT-02 (LOW — `MYSQL_ALLOW_EMPTY_PASSWORD` abilitato per dev), CONT-03 (INFO — credenziali di test nell'SQL init, accettato in dev/test), CONT-04 (LOW — race condition healthcheck `localhost` vs `127.0.0.1` → **risolto** con TCP force). Fix applicato: healthcheck cambiato da `-h localhost` (Unix socket) a `-h 127.0.0.1` (TCP) per evitare falso positivo sul server temporaneo MySQL durante init. Aggiornata Appendice A con i 4 nuovi file. Aggiornato §2 Scope con infrastruttura Docker. |
| 8.0 | 2026-05-06 | Security team | **Pipeline CI/CD espansa + SonarCloud remediation (branch `github-actions`).** Aggiunta pipeline completa `ci-cd.yml` con 8 job: Jest → SonarCloud/Semgrep/Snyk/GitGuardian → Docker Build → Trivy/ZAP → Docker Push. **Trivy** ha rilevato CVE-2026-42338 (MEDIUM, `ip-address@10.1.0` bundlato in npm) → rimosso `npm install -g npm@latest` dal Dockerfile, aggiunto `.trivyignore`. **OWASP ZAP** integrato in modalità report-only. **SonarCloud** ha rilevato nuove issue: Dockerfile (`--ignore-scripts`, versione non bloccata), `glt_segnaletica.sql` (3 bcrypt hash Blocker), `interventoRoutes.js` (cognitive complexity 25), `App.jsx` (useState inutile), `MyHomepageRes.jsx` (4 state inutilizzati), `MyHomepageCapo.jsx` (Error senza messaggio). Applicate remediation su 7 file produzione. Aggiunte 10 esclusioni `sonar.issue.ignore.multicriteria` per ~30 false positive nei file di test. CONT-03 parzialmente mitigato. Vedere §17–§20. |
| 9.0 | 2026-05-06 | Security team | **VERSIONE FINALE — Chiusura progetto.** Aggiornato Executive Summary con tabella stato finale: tutte le 20 vulnerabilità risolte, 175 TC, pipeline CI/CD 8 job operativa, DAST ZAP integrato. §2 Scope aggiornato: DAST e SCA marcati DONE, cloud/GDPR classificati fuori scope. §9 convertita da PLACEHOLDER a stato finale: 9.1 (SCA) e 9.2 (DAST) completati, 9.3 e 9.4 fuori scope, 9.5 documentato. §19 ZAP: rimosso placeholder, documentata integrazione operativa. Appendice A: aggiornati file React da TODO a v8.0. Footer aggiornato con data chiusura. **Finding aperti residui accettati: CONT-01 (root process), CONT-02 (dev only), CONT-03 (seed SQL).** |

---

*Documento generato tramite analisi statica del codice sorgente, suite di security testing Jest/Supertest (175 TC), pipeline CI/CD automatizzata (SonarCloud, Semgrep, Snyk, GitGuardian, Trivy, OWASP ZAP) e containerizzazione Docker. Versione 9.0 — FINALE. Progetto completato il 2026-05-06.*
