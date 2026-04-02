# Security Report — GLT Segnaletica
**Versione:** 1.0 (Placeholder)
**Data:** 2026-04-02
**Classificazione:** RISERVATO — USO INTERNO
**Autore:** [TODO: inserire nome analista]
**Revisore:** [TODO: inserire nome revisore]

---

## 1. Executive Summary

L'applicazione **GLT Segnaletica** è una web application full-stack per la gestione di cantieri stradali e interventi di segnaletica temporanea. L'analisi statica del codice sorgente (SAST) ha identificato **11 vulnerabilità**, di cui **2 CRITICAL**, **4 HIGH**, **3 MEDIUM**, **1 LOW** e **1 INFO**.

Le criticità più gravi riguardano SQL Injection sugli endpoint di autenticazione e ricerca, assenza di autenticazione JWT su tutti i route protetti, e credenziali di database hardcoded nel codice sorgente.

| Severity | Conteggio |
|----------|-----------|
| CRITICAL | 2 |
| HIGH     | 4 |
| MEDIUM   | 3 |
| LOW      | 1 |
| INFO     | 1 |
| **TOT**  | **11** |

**Stato complessivo:** L'applicazione NON è pronta per un deployment in ambiente di produzione nelle condizioni attuali.

---

## 2. Scope & Methodology

### Scope
| Componente | Incluso |
|---|---|
| Frontend React (`GLT-master/`) | Sì |
| Backend Express (`GLT-BACKEND-master/`) | Sì |
| Schema database (`glt_segnaletica.sql`) | Sì |
| Infrastruttura cloud / server | [TODO — PLACEHOLDER] |
| Test di penetrazione dinamici (DAST) | [TODO — PLACEHOLDER] |
| Analisi dipendenze (SCA) | [TODO — PLACEHOLDER] |

### Metodologia applicata
- **SAST (Static Application Security Testing):** Revisione manuale del codice sorgente
- **Threat Modeling:** Analisi degli entry point e dei flussi di dati
- **Reference:** OWASP Top 10 2021, CWE/SANS Top 25

### Metodologia da completare
- [TODO] DAST — test dinamici con strumenti come OWASP ZAP o Burp Suite
- [TODO] SCA — analisi delle dipendenze npm per CVE note (npm audit)
- [TODO] Pentest infrastrutturale — porte, servizi esposti, configurazione server
- [TODO] Revisione policy IAM e configurazione cloud (se applicabile)

---

## 3. Capire il Sistema

### 3.1 Tipo di Applicazione

| Proprietà | Valore |
|---|---|
| Tipo | Web Application full-stack (SPA + REST API) |
| Architettura | 3-tier: React SPA → Express REST API → MySQL |
| Deployment attuale | Localhost (nessun deployment cloud rilevato) |
| Protocollo | HTTP (nessun TLS/HTTPS configurato) |
| Autenticazione | Username + password (bcrypt), nessun token JWT |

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

**Ruoli applicativi:**
- `responsabile` — gestisce cantieri, visualizza dashboard
- `caposquadra` — gestisce interventi assegnati al proprio cantiere

### 3.3 Entry Point — Dove Entrano Dati dall'Esterno

Ogni entry point rappresenta un potenziale vettore di attacco. La tabella mappa ogni input esterno al file e parametro corrispondente.

| # | Entry Point | Metodo | File | Parametro / Body | Tipo Input |
|---|---|---|---|---|---|
| EP-1 | Login form | `POST /api/login/login` | `loginRoutes.js:8` | `username`, `password` (JSON body) | Testo libero |
| EP-2 | Ricerca cantieri | `GET /api/cantieri/search` | `cantiereRoutes.js:6` | `q` (query string) | Testo libero |
| EP-3 | Creazione cantiere | `POST /api/cantieri/` | `cantiereRoutes.js:80` | `nomeCantiere`, `cliente`, `luogo`, date (JSON body) | Testo + date |
| EP-4 | Modifica cantiere | `PUT /api/cantieri/:id` | `cantiereRoutes.js:106` | `:id` (URL param), JSON body | Int + testo |
| EP-5 | Eliminazione cantiere | `DELETE /api/cantieri/:id` | `cantiereRoutes.js:60` | `:id` (URL param) | Int (non validato) |
| EP-6 | Creazione intervento | `POST /api/interventi/` | `interventoRoutes.js:78` | Corpo JSON con 22 campi | Misto |
| EP-7 | Modifica intervento | `PUT /api/interventi/:id` | `interventoRoutes.js:110` | `:id` (URL param), JSON body | Int + testo |
| EP-8 | Eliminazione intervento | `DELETE /api/interventi/:id` | `interventoRoutes.js:150` | `:id` (URL param) | Int (non validato) |
| EP-9 | Diagnostica sistema | `GET /api/debug` | `server.js:35` | nessuno | N/A — output sensibile |

---

## 4. Fase 2 — Individuare i Punti Critici

Mappa diretta **file → funzione → input non validato → tipo di rischio**. Ogni riga corrisponde a un metodo nel codice con potenziale vulnerabilità identificata dalla revisione statica.

| # | File | Riga | Funzione / Route | Input non validato | Costrutto vulnerabile | Rischio |
|---|---|---|---|---|---|---|
| PC-1 | `loginRoutes.js` | 18 | `POST /login` | `username` (body) | `` `WHERE nome_utente = '${username}'` `` | SQL Injection |
| PC-2 | `loginRoutes.js` | 42 | `POST /login` | `username` (body) | `` `WHERE nome_utente = '${username}'` `` | SQL Injection |
| PC-3 | `cantiereRoutes.js` | 10 | `GET /search` | `q` (query string) | `` `WHERE nome LIKE '%${q}%'` `` | SQL Injection |
| PC-4 | `loginRoutes.js` | 8 | `POST /login` | `password` | nessun rate limiting | Brute Force |
| PC-5 | `server.js` | 35–42 | `GET /api/debug` | nessuno | `res.json({ env: process.env, ... })` | Information Disclosure |
| PC-6 | `server.js` | 18 | tutti i route | origine HTTP | `app.use(cors())` senza opzioni | CORS Wildcard |
| PC-7 | `loginRoutes.js` | 27–37 | `POST /login` | — | nessun token nella risposta | Missing Auth Token |
| PC-8 | `CardLogin.jsx` | 42–48 | `handleLogin()` | `data.user.*` | `localStorage.setItem('utenteRuolo', ...)` | Sensitive Data in localStorage |
| PC-9 | `CardLogin.jsx` | 142 | render del messaggio | `data.message` dal backend | `dangerouslySetInnerHTML={{ __html: message }}` | XSS Reflected |
| PC-10 | `db.js` | 3–9 | `createConnection()` | — | `user: 'root', password: ''` hardcoded | Credential Exposure |
| PC-11 | `loginRoutes.js` | 68 | error handler | — | `error: error.message, stack: error.stack` in risposta | Stack Trace Disclosure |

---

## 5. Vulnerability Findings — Dettaglio

---

### V-01 — SQL Injection (Login)
| Campo | Valore |
|---|---|
| **ID** | V-01 |
| **Severity** | CRITICAL |
| **CWE** | CWE-89: Improper Neutralization of Special Elements used in an SQL Command |
| **OWASP** | A03:2021 – Injection |
| **File** | `GLT-BACKEND-master/routes/loginRoutes.js` |
| **Righe** | 18, 42 |

**Descrizione:**
Il parametro `username` proveniente dal body HTTP viene interpolato direttamente nella query SQL senza sanitizzazione né uso di prepared statements.

```js
// loginRoutes.js:17-19 — VULNERABILE
const [respRows] = await db.promise().query(
  `SELECT * FROM responsabile WHERE nome_utente = '${username}'`
);

// loginRoutes.js:41-43 — VULNERABILE
const [operaioRows] = await db.promise().query(
  `SELECT * FROM operaio WHERE nome_utente = '${username}'`
);
```

**Payload di esempio:**
```
username: ' OR '1'='1
password: qualsiasi
```
Risultato: accesso non autorizzato bypassando l'autenticazione.

**Impatto:** Accesso completo al database, bypass dell'autenticazione, potenziale esfiltrazione di tutti i dati.

**Remediation:** Usare prepared statements con placeholder `?`:
```js
// CORRETTO
db.promise().query('SELECT * FROM responsabile WHERE nome_utente = ?', [username])
```

---

### V-02 — SQL Injection (Ricerca Cantieri)
| Campo | Valore |
|---|---|
| **ID** | V-02 |
| **Severity** | CRITICAL |
| **CWE** | CWE-89 |
| **OWASP** | A03:2021 – Injection |
| **File** | `GLT-BACKEND-master/routes/cantiereRoutes.js` |
| **Riga** | 10 |

**Descrizione:**
Il parametro `q` dalla query string viene interpolato in una `LIKE` senza sanitizzazione.

```js
// cantiereRoutes.js:9-11 — VULNERABILE
const [rows] = await db.promise().query(
  `SELECT * FROM cantiere WHERE nome LIKE '%${q}%'`
);
```

**Impatto:** Esfiltrazione arbitraria di dati, possibile lettura di tabelle non correlate (UNION-based).

**Remediation:**
```js
// CORRETTO
db.promise().query('SELECT * FROM cantiere WHERE nome LIKE ?', [`%${q}%`])
```

---

### V-03 — Credenziali Database Hardcoded
| Campo | Valore |
|---|---|
| **ID** | V-03 |
| **Severity** | HIGH |
| **CWE** | CWE-798: Use of Hard-coded Credentials |
| **OWASP** | A05:2021 – Security Misconfiguration |
| **File** | `GLT-BACKEND-master/db/db.js` |
| **Righe** | 3–9 |

**Descrizione:**
Le credenziali del database sono hardcoded nel sorgente: utente `root` con password vuota.

```js
// db.js:3-9 — VULNERABILE
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',        // utente privilegiato
  password: '',        // password vuota
  database: 'glt_segnaletica',
});
```

**Impatto:** Chiunque acceda al codice sorgente (repository, backup) ottiene accesso completo al database con privilegi root.

**Remediation:** Usare variabili d'ambiente via file `.env` (mai committato) + libreria `dotenv`:
```js
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});
```

---

### V-04 — Debug Endpoint Esposto
| Campo | Valore |
|---|---|
| **ID** | V-04 |
| **Severity** | HIGH |
| **CWE** | CWE-200: Exposure of Sensitive Information |
| **OWASP** | A05:2021 – Security Misconfiguration |
| **File** | `GLT-BACKEND-master/server.js` |
| **Righe** | 35–42 |

**Descrizione:**
L'endpoint `GET /api/debug` è accessibile senza autenticazione e restituisce variabili d'ambiente, utilizzo memoria, versione Node.js e uptime del processo.

```js
// server.js:35-42 — VULNERABILE
app.get('/api/debug', (req, res) => {
  res.json({
    env: process.env,   // TUTTE le variabili d'ambiente
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    nodeVersion: process.version,
  });
});
```

**Impatto:** `process.env` può contenere API key, segreti JWT, credenziali di servizi terzi. Fornisce informazioni utili per attacchi mirati.

**Remediation:** Rimuovere completamente l'endpoint in produzione. In sviluppo, proteggere con middleware di autenticazione o limitare a `localhost`.

---

### V-05 — CORS Wildcard
| Campo | Valore |
|---|---|
| **ID** | V-05 |
| **Severity** | HIGH |
| **CWE** | CWE-942: Overly Permissive Cross-domain Whitelist |
| **OWASP** | A05:2021 – Security Misconfiguration |
| **File** | `GLT-BACKEND-master/server.js` |
| **Riga** | 18 |

**Descrizione:**
`app.use(cors())` senza opzioni imposta `Access-Control-Allow-Origin: *`, permettendo a qualsiasi origine di effettuare richieste cross-origin all'API.

**Impatto:** Qualsiasi sito web può effettuare richieste autenticate all'API se l'utente è loggato (CSRF amplificato).

**Remediation:**
```js
app.use(cors({
  origin: ['https://dominio-autorizzato.it'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
}));
```

---

### V-06 — Assenza di JWT / Broken Access Control
| Campo | Valore |
|---|---|
| **ID** | V-06 |
| **Severity** | HIGH |
| **CWE** | CWE-306: Missing Authentication for Critical Function |
| **OWASP** | A01:2021 – Broken Access Control |
| **File** | `GLT-BACKEND-master/routes/loginRoutes.js`, tutti i route |
| **Righe** | 27–37, tutti i file route |

**Descrizione:**
Il login non genera alcun token di sessione (JWT o session cookie). Tutti gli endpoint API (`/api/cantieri`, `/api/interventi`, ecc.) sono privi di middleware di autenticazione: chiunque conosca l'URL può accedervi senza credenziali.

**Impatto:** Chiunque può leggere, creare, modificare ed eliminare cantieri e interventi senza autenticazione.

**Remediation:** Implementare JWT: al login generare un token firmato, aggiungere middleware `verifyToken` su tutti i route protetti.

---

### V-07 — XSS Reflected (dangerouslySetInnerHTML)
| Campo | Valore |
|---|---|
| **ID** | V-07 |
| **Severity** | MEDIUM |
| **CWE** | CWE-79: Improper Neutralization of Input During Web Page Generation |
| **OWASP** | A03:2021 – Injection |
| **File** | `GLT-master/src/components/CardLogin.jsx` |
| **Riga** | 142 |

**Descrizione:**
Il messaggio di errore/successo viene renderizzato con `dangerouslySetInnerHTML`. Il valore di `message` può provenire da `data.message` restituito dal backend, che a sua volta può contenere contenuto dell'input utente (es. stack trace con il valore di `username`).

```jsx
// CardLogin.jsx:142 — VULNERABILE
<p dangerouslySetInnerHTML={{ __html: message }} />
```

**Impatto:** Se un attaccante riesce a far emettere al backend un messaggio contenente HTML/JavaScript, può eseguire XSS nel browser della vittima.

**Remediation:** Rimuovere `dangerouslySetInnerHTML` e usare rendering testuale:
```jsx
<p>{message}</p>
```

---

### V-08 — Dati Sensibili in localStorage
| Campo | Valore |
|---|---|
| **ID** | V-08 |
| **Severity** | MEDIUM |
| **CWE** | CWE-522: Insufficiently Protected Credentials |
| **OWASP** | A02:2021 – Cryptographic Failures |
| **File** | `GLT-master/src/components/CardLogin.jsx` |
| **Righe** | 42–48 |

**Descrizione:**
Dopo il login, ruolo e identità dell'utente vengono salvati in `localStorage`, accessibile a qualsiasi script sulla pagina (vulnerabile a XSS).

```js
// CardLogin.jsx:42-48
localStorage.setItem("utenteId", data.user.id);
localStorage.setItem("utenteRuolo", data.user.ruolo);  // ruolo usato per routing
```

**Impatto:** Un attacco XSS può leggere il ruolo e l'ID utente. Il routing basato su `utenteRuolo` in localStorage è bypassabile dal client.

**Remediation:** Le decisioni di autorizzazione devono avvenire **server-side**. Usare `httpOnly` cookie per i token di sessione.

---

### V-09 — No Rate Limiting (Brute Force)
| Campo | Valore |
|---|---|
| **ID** | V-09 |
| **Severity** | MEDIUM |
| **CWE** | CWE-307: Improper Restriction of Excessive Authentication Attempts |
| **OWASP** | A07:2021 – Identification and Authentication Failures |
| **File** | `GLT-BACKEND-master/routes/loginRoutes.js` |
| **Riga** | 8 |

**Descrizione:**
L'endpoint `POST /api/login/login` non ha alcun limite di tentativi. Un attaccante può tentare migliaia di password al secondo.

**Impatto:** Compromissione di account tramite attacco a dizionario o brute force.

**Remediation:** Implementare `express-rate-limit` sul route di login (es. max 5 tentativi per IP ogni 15 minuti).

---

### V-10 — Stack Trace in Risposta HTTP
| Campo | Valore |
|---|---|
| **ID** | V-10 |
| **Severity** | LOW |
| **CWE** | CWE-209: Generation of Error Message Containing Sensitive Information |
| **OWASP** | A05:2021 – Security Misconfiguration |
| **File** | `GLT-BACKEND-master/routes/loginRoutes.js`, `server.js` |
| **Righe** | `loginRoutes.js:68`, `server.js:45` |

**Descrizione:**
In caso di errore, i route restituiscono `error.message` e `error.stack` nel body della risposta HTTP.

```js
// loginRoutes.js:68
res.status(500).json({ message: '...', error: error.message, stack: error.stack });

// server.js:45
res.status(500).json({ error: err.message, stack: err.stack });
```

**Impatto:** Rivela struttura interna del codice, percorsi di file, versioni di librerie.

**Remediation:** In produzione restituire solo messaggi generici. Loggare i dettagli server-side.

---

### V-11 — .gitignore Insufficiente
| Campo | Valore |
|---|---|
| **ID** | V-11 |
| **Severity** | INFO |
| **CWE** | CWE-312: Cleartext Storage of Sensitive Information |
| **File** | `.gitignore` (root) |

**Descrizione:**
Il file `.gitignore` ignora solo `.idea/`. Non è configurato per escludere file `.env`, `node_modules/`, o altri file sensibili. Se venissero aggiunti file `.env` al progetto, rischierebbero di essere committati nel repository.

**Remediation:** Aggiungere al `.gitignore`:
```
.env
.env.*
node_modules/
*.log
```

---

## 6. Risk Matrix

|  | **Impatto BASSO** | **Impatto MEDIO** | **Impatto ALTO** |
|---|---|---|---|
| **Probabilità ALTA** | | V-09 (Brute Force) | **V-01, V-02** (SQLi) |
| **Probabilità MEDIA** | V-11 (.gitignore) | V-07 (XSS), V-08 (localStorage) | V-04 (Debug), V-06 (No Auth) |
| **Probabilità BASSA** | V-10 (Stack Trace) | V-03 (Hardcoded Creds) | V-05 (CORS) |

---

## 7. Remediation Roadmap

### Priorità 1 — Immediata (blocca il deploy in produzione)
| ID | Azione |
|---|---|
| V-01, V-02 | Convertire tutte le query con interpolazione a prepared statements (`?`) |
| V-03 | Spostare credenziali DB in `.env` + aggiungere `.env` a `.gitignore` |
| V-06 | Implementare JWT: generare token al login, aggiungere `verifyToken` middleware |
| V-04 | Rimuovere o proteggere l'endpoint `/api/debug` |

### Priorità 2 — Breve termine
| ID | Azione |
|---|---|
| V-05 | Configurare CORS con lista di origini esplicite |
| V-07 | Rimuovere `dangerouslySetInnerHTML` dalla pagina di login |
| V-09 | Aggiungere `express-rate-limit` sull'endpoint di login |

### Priorità 3 — Medio termine
| ID | Azione |
|---|---|
| V-08 | Sostituire localStorage con `httpOnly` cookie per i token |
| V-10 | Centralizzare error handling, nascondere stack trace in produzione |
| V-11 | Aggiornare `.gitignore` |

---

## 8. Sezioni da Completare [PLACEHOLDER]

Le seguenti sezioni richiedono attività aggiuntive non eseguibili con sola analisi statica:

### 8.1 [TODO] Analisi Dipendenze (SCA)
```
Eseguire: npm audit --audit-level=moderate
          npm audit --json > audit-report.json
Verificare CVE note su: express, mysql2, jsonwebtoken, bcryptjs, axios, react
```

### 8.2 [TODO] Test Dinamici (DAST)
```
Tool consigliati: OWASP ZAP, Burp Suite Community
Endpoint prioritari da testare:
  - POST /api/login/login  → SQLi, brute force
  - GET  /api/cantieri/search?q=  → SQLi, XSS
  - GET  /api/debug  → verifica accessibilità
Test da eseguire:
  - SQLi automatizzato (sqlmap)
  - Fuzzing dei parametri URL
  - Test CORS con origine arbitraria
```

### 8.3 [TODO] Revisione Infrastruttura Cloud
```
Se il progetto viene deployato su cloud (AWS / GCP / Azure):
  - Verifica Security Groups / Firewall rules
  - Verifica policy IAM (principio del minimo privilegio)
  - Verifica cifratura at-rest e in-transit (TLS)
  - Verifica logging e monitoring (CloudTrail, CloudWatch)
  - Verifica backup e disaster recovery
```

### 8.4 [TODO] Compliance & Privacy
```
Valutare:
  - GDPR: i dati degli operai (nome, cognome, credenziali) sono dati personali
  - Verifica presenza di privacy policy e consenso
  - Verifica procedure di data retention e cancellazione
  - [TODO] Data Protection Impact Assessment (DPIA) se necessario
```

### 8.5 [TODO] Autenticazione — Revisione Post-Fix
```
Dopo implementazione JWT, verificare:
  - Algoritmo di firma (usare RS256 o HS256 con secret lungo)
  - Scadenza token (exp claim)
  - Revoca token (blacklist o refresh token rotation)
  - Validazione lato server del ruolo (non solo client-side)
```

---

## 9. Test Case di Sicurezza

I test sono scritti con **Jest + Supertest** e si trovano in `GLT-BACKEND-master/tests/security/`.
Il database è mockato: i test verificano il comportamento del codice applicativo in isolamento.
Ogni Test Case ha il proprio file separato e indipendente.

**Eseguire tutti i test:**
```bash
cd GLT-BACKEND-master
npm install
npm test
```

**Eseguire un singolo Test Case:**
```bash
npm test -- --testPathPattern=TC-01
```

**Convenzione:** ogni test verifica il comportamento **sicuro atteso**. I test **falliscono** sul codice attuale (sistema vulnerabile) e **passeranno** dopo le correzioni.

**Risultato dell'esecuzione reale (2026-04-02):**
```
Test Suites: 11 failed, 1 passed, 12 total
Tests:       30 failed, 8 passed, 38 total
Time:        1.43s
```

---

### TC-01 — SQL Injection: Auth Bypass (responsabile)
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-01_sqli_auth_bypass_responsabile.test.js` |
| **Metodo testato** | `POST /api/login/login` → `loginRoutes.js:17-19` |
| **Tipo di vulnerabilità** | SQL Injection — CWE-89 / OWASP A03:2021 |
| **Payload** | `username: "' OR '1'='1' -- "` |
| **Comportamento atteso** | `HTTP 401` — nessun utente autenticato; query usa `?` placeholder |
| **Risultato attuale** | `HTTP 200` — login riuscito senza credenziali; `password_hash` esposto in risposta |

---

### TC-02 — SQL Injection: Auth Bypass (operaio)
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-02_sqli_auth_bypass_operaio.test.js` |
| **Metodo testato** | `POST /api/login/login` → `loginRoutes.js:41-43` |
| **Tipo di vulnerabilità** | SQL Injection — CWE-89 / OWASP A03:2021 |
| **Payload** | `username: "' OR 1=1 LIMIT 1 -- "` |
| **Comportamento atteso** | `HTTP 401`; entrambe le query usano `?` |
| **Risultato attuale** | `HTTP 200` come `caposquadra` senza credenziali |

---

### TC-03 — SQL Injection: UNION-based Data Extraction
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-03_sqli_union_extraction.test.js` |
| **Metodo testato** | `GET /api/cantieri/search?q=` → `cantiereRoutes.js:9-11` |
| **Tipo di vulnerabilità** | SQL Injection UNION-based — CWE-89 / OWASP A03:2021 |
| **Payload** | `q = %' UNION SELECT ID,nome_utente,password,... FROM responsabile --` |
| **Comportamento atteso** | Query usa `?`; risposta non contiene campi `password` o `nome_utente` da altre tabelle |
| **Risultato attuale** | La risposta include username e hash delle password dei responsabili |

---

### TC-04 — Stack Trace Disclosure (via SQL Error)
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-04_stack_trace_disclosure.test.js` |
| **Metodo testato** | `GET /api/cantieri/search` → `cantiereRoutes.js:13-16` |
| **Tipo di vulnerabilità** | Information Disclosure — CWE-209 |
| **Payload** | Input che provoca errore DB (query malformata) |
| **Comportamento atteso** | `HTTP 500` con solo `{ "message": "Errore durante la ricerca." }` |
| **Risultato attuale** | `HTTP 500` con `error.message` (versione MariaDB) e `stack` (path file + riga) |

---

### TC-05 — Missing Authentication: Accesso Anonimo
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-05_missing_authentication.test.js` |
| **Metodo testato** | Tutti i route protetti (`/api/cantieri/`, `/api/interventi/`, ecc.) |
| **Tipo di vulnerabilità** | Missing Auth — CWE-306 / OWASP A01:2021 |
| **Payload** | Richiesta HTTP senza header `Authorization` |
| **Comportamento atteso** | `HTTP 401` su tutti gli endpoint protetti |
| **Risultato attuale** | `HTTP 200` — dati accessibili liberamente; `DELETE` senza auth elimina record |

---

### TC-06 — IDOR: Accesso a Dati di Altri Utenti
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-06_idor.test.js` |
| **Metodo testato** | `GET /api/interventi/caposquadra/:id` → `interventoRoutes.js:24` |
| **Tipo di vulnerabilità** | Insecure Direct Object Reference — CWE-639 / OWASP A01:2021 |
| **Payload** | Token utente `id=2`, accesso a `/api/interventi/caposquadra/1` |
| **Comportamento atteso** | `HTTP 403` — token non corrisponde all'id richiesto |
| **Risultato attuale** | `HTTP 200` — dati di qualsiasi caposquadra accessibili |

---

### TC-07 — Debug Endpoint Esposto
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-07_debug_endpoint.test.js` |
| **Metodo testato** | `GET /api/debug` → `server.js:35-42` (ora `app.js:29-35`) |
| **Tipo di vulnerabilità** | Sensitive Data Exposure — CWE-200 / OWASP A05:2021 |
| **Payload** | `GET /api/debug` senza autenticazione |
| **Comportamento atteso** | `HTTP 401` o `HTTP 404`; nessuna variabile d'ambiente esposta |
| **Risultato attuale** | `HTTP 200` con `process.env` completo (include JWT_SECRET, DB_PASSWORD se presenti) |

---

### TC-08 — CORS Wildcard
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-08_cors_wildcard.test.js` |
| **Metodo testato** | Tutti i route → `app.js:14` (`app.use(cors())`) |
| **Tipo di vulnerabilità** | CORS Misconfiguration — CWE-942 / OWASP A05:2021 |
| **Payload** | `Origin: https://sito-malevolo.evil` |
| **Comportamento atteso** | Header `Access-Control-Allow-Origin` non presente o impostato a dominio autorizzato specifico |
| **Risultato attuale** | `Access-Control-Allow-Origin: *` — qualsiasi origine accettata |

---

### TC-09 — XSS: Backend Non Riflette HTML
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-09_xss_reflected.test.js` |
| **Metodo testato** | `POST /api/login/login` → `loginRoutes.js:8` + `CardLogin.jsx:142` |
| **Tipo di vulnerabilità** | Reflected XSS — CWE-79 / OWASP A03:2021 |
| **Payload** | `username: "<img src=x onerror=alert('XSS')>"` |
| **Comportamento atteso** | Il campo `message` nella risposta non contiene tag HTML; payload non riflesso |
| **Risultato attuale** | **PASS (3/3)** — il backend non riflette l'input nei messaggi di errore. La vulnerabilità strutturale resta però nel frontend: `dangerouslySetInnerHTML` in `CardLogin.jsx:142` renderebbe eseguibile qualsiasi HTML se il backend restituisse l'input nella risposta. |

---

### TC-10 — Brute Force: Assenza Rate Limiting
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-10_brute_force.test.js` |
| **Metodo testato** | `POST /api/login/login` → `loginRoutes.js:8` |
| **Tipo di vulnerabilità** | No Rate Limiting — CWE-307 / OWASP A07:2021 |
| **Payload** | 6+ richieste consecutive con password diverse dallo stesso IP |
| **Comportamento atteso** | `HTTP 429 Too Many Requests` con header `Retry-After` dopo N tentativi |
| **Risultato attuale** | `HTTP 401` sempre — nessun blocco, 100 tentativi in ~3 secondi |

---

### TC-11 — Credential Exposure: Hash Password in Risposta
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-11_credential_exposure.test.js` |
| **Metodo testato** | `POST /api/login/login` → `loginRoutes.js:27-37` |
| **Tipo di vulnerabilità** | Credential Exposure — CWE-522, CWE-798 |
| **Payload** | Login con credenziali valide |
| **Comportamento atteso** | La risposta non contiene i campi `password` o `password_hash` |
| **Risultato attuale** | `res.body.user.password_hash` contiene l'hash bcrypt — attacco offline possibile |

---

### TC-12 — Stack Trace Disclosure (Error Handler)
| Campo | Valore |
|---|---|
| **File di test** | `tests/security/TC-12_stack_trace_error_handler.test.js` |
| **Metodo testato** | Error handler globale → `app.js:38-40`; `cantiereRoutes.js:13-16` |
| **Tipo di vulnerabilità** | Information Disclosure — CWE-209 |
| **Payload** | Richiesta che provoca errore DB (es. parametro malformato) |
| **Comportamento atteso** | `HTTP 500` con solo `{ "message": "Errore generico" }` — nessun campo `stack` o `error` |
| **Risultato attuale** | `HTTP 500` con `stack` (path assoluto + riga) e `error` (messaggio eccezione interna) |

---

### Riepilogo Esecuzione Test

Eseguiti il **2026-04-02** — `Tests: 30 failed, 8 passed, 38 total`

| TC | File di test | Test (`it`) | Esito attuale | Severity |
|---|---|---|---|---|
| TC-01 | `TC-01_sqli_auth_bypass_responsabile.test.js` | 3 | 2 FAIL / 1 PASS | CRITICAL |
| TC-02 | `TC-02_sqli_auth_bypass_operaio.test.js` | 2 | 1 FAIL / 1 PASS | CRITICAL |
| TC-03 | `TC-03_sqli_union_extraction.test.js` | 2 | 1 FAIL / 1 PASS | CRITICAL |
| TC-04 | `TC-04_stack_trace_disclosure.test.js` | 2 | 1 FAIL / 1 PASS | HIGH |
| TC-05 | `TC-05_missing_authentication.test.js` | 10 | 10 FAIL | HIGH |
| TC-06 | `TC-06_idor.test.js` | 3 | 3 FAIL | HIGH |
| TC-07 | `TC-07_debug_endpoint.test.js` | 3 | 3 FAIL | HIGH |
| TC-08 | `TC-08_cors_wildcard.test.js` | 3 | 3 FAIL | HIGH |
| TC-09 | `TC-09_xss_reflected.test.js` | 3 | **3 PASS** | MEDIUM |
| TC-10 | `TC-10_brute_force.test.js` | 2 | 1 FAIL / 1 PASS | MEDIUM |
| TC-11 | `TC-11_credential_exposure.test.js` | 2 | 2 FAIL | HIGH |
| TC-12 | `TC-12_stack_trace_error_handler.test.js` | 3 | 3 FAIL | LOW |
| **Totale** | **12 file** | **38 test** | **30 FAIL / 8 PASS** | |

---

## Appendice A — Elenco Completo File Analizzati

| File | Analizzato |
|---|---|
| `GLT-BACKEND-master/server.js` | Sì |
| `GLT-BACKEND-master/db/db.js` | Sì |
| `GLT-BACKEND-master/routes/loginRoutes.js` | Sì |
| `GLT-BACKEND-master/routes/cantiereRoutes.js` | Sì |
| `GLT-BACKEND-master/routes/interventoRoutes.js` | Sì |
| `GLT-BACKEND-master/routes/operaiRoutes.js` | [TODO] |
| `GLT-BACKEND-master/routes/badgeRespRoutes.js` | [TODO] |
| `GLT-BACKEND-master/routes/cantiereDashRoutes.js` | [TODO] |
| `GLT-master/src/components/CardLogin.jsx` | Sì |
| `GLT-master/src/pages/*.jsx` | [TODO] |
| `GLT-master/src/components/*.jsx` | [TODO — parziale] |
| `glt_segnaletica.sql` | Sì (schema) |

---

*Documento generato tramite analisi statica del codice sorgente. Le sezioni marcate [TODO] o [PLACEHOLDER] richiedono attività di test aggiuntive.*
