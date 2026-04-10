# Security Report — GLT Segnaletica
**Versione:** 2.0
**Data:** 2026-04-10
**Classificazione:** RISERVATO — USO INTERNO
**Autore:** [TODO: inserire nome analista]
**Revisore:** [TODO: inserire nome revisore]

> **Nota di versione:** questo documento unifica il precedente `SECURITY_REPORT.md v1.0` (2026-04-02, SAST) e `SECURITY_TEST_REPORT_RBAC.md` (2026-04-09, RBAC/IDOR) in un unico report. Vedi **Appendice B — Cronologia revisioni**.

---

## 1. Executive Summary

L'applicazione **GLT Segnaletica** è una web application full-stack per la gestione di cantieri stradali e interventi di segnaletica temporanea. L'analisi statica del codice sorgente (SAST), combinata con i test di sicurezza dinamici su RBAC/IDOR e copertura dei route minori, ha identificato **20 vulnerabilità** distribuite come segue:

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
- **SAST (Static Application Security Testing):** revisione manuale del codice sorgente.
- **Threat Modeling:** analisi degli entry point e dei flussi di dati.
- **Unit security testing:** suite Jest + Supertest in `GLT-BACKEND-master/tests/security/` (TC-01…TC-74).
- **Reference:** OWASP Top 10 2021, CWE/SANS Top 25.

### Metodologia da completare
- [TODO] DAST — test dinamici con strumenti come OWASP ZAP o Burp Suite.
- [TODO] SCA — analisi delle dipendenze npm per CVE note (`npm audit`).
- [TODO] Pentest infrastrutturale.
- [TODO] Revisione policy IAM e configurazione cloud (se applicabile).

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
npm test -- --testPathPattern=TC-5   # foto / badge
npm test -- --testPathPattern=TC-6   # dashboard / operai
npm test -- --testPathPattern=TC-7   # error handler / app hardening
```

**Convenzione:** ogni test verifica il **comportamento sicuro atteso**. I test **falliscono** sul codice attuale (sistema vulnerabile) e **passeranno** dopo le correzioni.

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
| TC-11 | `TC-11_credential_exposure.test.js` | hash exposure | HIGH |
| TC-12 | `TC-12_stack_trace_error_handler.test.js` | V-10 | LOW |
| TC-13 | `TC-13_jwt_edge_cases.test.js` | V-06 | HIGH |
| TC-14 | `TC-14_sqli_post_body.test.js` | V-01 | CRITICAL |
| TC-15 | `TC-15_authorization_header.test.js` | V-06 | HIGH |
| TC-16 | `TC-16_password_hash_exposure.test.js` | hash exposure | HIGH |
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
| TC-31 | `TC-31_xss_cardlogin.test.js` | V-07 | MEDIUM |
| TC-32 | `TC-32_hardcoded_db_credentials.test.js` | V-03 | HIGH |
| TC-33 | `TC-33_get_cantieri_interventi_no_auth.test.js` | V-19 | CRITICAL |
| TC-34 | `TC-34_cantieriDash_no_auth.test.js` | V-19 | HIGH |
| TC-35 | `TC-35_id_parameter_validation.test.js` | input validation | MEDIUM |
| TC-36 | `TC-36_logout_no_invalidation.test.js` | session | MEDIUM |
| TC-37 | `TC-37_operai_password_hash.test.js` | V-20 | HIGH |
| TC-38 | `TC-38_badge_enumeration.test.js` | V-20 | MEDIUM |
| TC-39 | `TC-39_frontend_no_jwt.test.js` | V-06 | HIGH |
| TC-40 | `TC-40_localStorage_secrets.test.js` | V-08 | MEDIUM |
| TC-41 | `TC-41_n_plus_one_queries.test.js` | perf | LOW |
| TC-42 | `TC-42_date_validation.test.js` | input validation | LOW |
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

#### Gruppo D — Copertura route minori e app hardening (TC-54..TC-74, nuovi in v2.0)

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

### 8.2 Risultato di esecuzione (snapshot)

- **2026-04-02 (v1.0):** 12 suite, 38 test → 30 FAIL / 8 PASS.
- **2026-04-09 (v1.1, +RBAC):** 53 suite totali (TC-45..TC-53 aggiunti come red test).
- **2026-04-10 (v2.0, +copertura route minori):** 74 suite totali. I 21 nuovi TC (TC-54..TC-74) hanno restituito 38 PASS / 36 FAIL nell'esecuzione isolata — i fail sono tutti red test che documentano V-12..V-20 e la mancanza strutturale del montaggio di `fotoRoutes` in `app.js`.

---

## 9. Sezioni da Completare [PLACEHOLDER]

### 9.1 [TODO] Analisi Dipendenze (SCA)
```
Eseguire: npm audit --audit-level=moderate
          npm audit --json > audit-report.json
Verificare CVE note su: express, mysql2, jsonwebtoken, bcryptjs, axios, react, multer
```

### 9.2 [TODO] Test Dinamici (DAST)
```
Tool: OWASP ZAP, Burp Suite Community, sqlmap
Endpoint prioritari:
  - POST /api/login/login → SQLi, brute force
  - GET  /api/cantieri/search?q= → SQLi, XSS
  - GET  /api/debug → accessibilità
  - POST /api/foto/upload/:id → file bomb, MIME spoofing
```

### 9.3 [TODO] Revisione Infrastruttura Cloud
Security Groups, IAM, cifratura at-rest/in-transit, logging, backup.

### 9.4 [TODO] Compliance & GDPR
I dati degli operai (nome, cognome, credenziali) sono dati personali — valutare DPIA, privacy policy, data retention.

### 9.5 [TODO] Autenticazione — Revisione Post-Fix
Algoritmo firma JWT (HS256 con secret ≥ 32 byte), `exp`, refresh token rotation, revoca, validazione ruolo server-side.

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
| `GLT-master/src/pages/*.jsx` | [TODO] |
| `GLT-master/src/components/*.jsx` | [TODO — parziale] |
| `glt_segnaletica.sql` | v1.0 (schema) |

---

## Appendice B — Cronologia Revisioni

| Versione | Data | Autore | Modifiche |
|---|---|---|---|
| 1.0 | 2026-04-02 | Security team | SAST iniziale — 11 findings (V-01..V-11), 12 TC (TC-01..TC-12). |
| 1.1 | 2026-04-09 | Security team | Aggiunta analisi RBAC/IDOR — +9 TC (TC-45..TC-53), +9 findings V-12..V-20. Documento separato `SECURITY_TEST_REPORT_RBAC.md`. |
| 2.0 | 2026-04-10 | Security team | **Merge** di `SECURITY_REPORT.md` v1.1 e `SECURITY_TEST_REPORT_RBAC.md` in un unico documento. Aggiunta copertura route minori (foto, badge, dashboard, operai) + app hardening (error handler, CORS preflight, body size) → nuovi TC-54..TC-74. Aggiornata matrice ruoli e snippet middleware RBAC. Totale: 20 findings, 74 TC. |

---

*Documento generato tramite analisi statica del codice sorgente + suite di security testing Jest/Supertest. Le sezioni marcate [TODO] o [PLACEHOLDER] richiedono attività aggiuntive (DAST, SCA, infrastructure review).*
