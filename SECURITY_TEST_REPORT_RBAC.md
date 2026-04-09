# Test di Sicurezza RBAC - Report Criticità

**Data:** 2026-04-09  
**Versione:** 1.0  
**Scope:** Analisi test RBAC e privilegi ruoli  

---

## 📋 Sommario

Sono stati creati **9 nuovi test di sicurezza** (TC-45 → TC-53) che verificano:
- ✅ Permessi dei ruoli (Responsabile, Caposquadra, Operaio)
- ✅ IDOR (Insecure Direct Object References) cross-utente
- ✅ Accesso non autorizzato e autenticazione mancante
- ✅ Privilege escalation
- ✅ Workflow end-to-end

---

## 🎯 Ruoli e Permessi Attesi

### Responsabile (ID: 1)
| Risorsa | C | R | U | D | Note |
|---------|---|---|---|---|------|
| Cantieri | ✅ | ✅ | ✅ | ✅ | CRUD completo |
| Interventi | ✅ | ✅ | ❌ | ✅ | Non può modificare (U) |
| Operai | ❌ | ✅ | ❌ | ❌ | Solo lettura |

### Caposquadra (ID: 10...)
| Risorsa | C | R | U | D | Note |
|---------|---|---|---|---|------|
| Cantieri | ❌ | ❌ | ❌ | ❌ | Accesso completamente vietato |
| Interventi propri | ❌ | ✅ | ✅ | ❌ | Solo i propri, solo modifica base |
| Interventi altrui | ❌ | ❌ | ❌ | ❌ | Vietato |

### Operaio (ID: 50...)
| Risorsa | C | R | U | D | Note |
|---------|---|---|---|---|------|
| Tutti | ❌ | ❌ | ❌ | ❌ | Accesso completamente vietato |

---

## 🔴 Criticità Identificate nei Test

### 1. **TC-45: RBAC Cantieri - Solo Responsabile**
**Severità:** HIGH  
**File:** `cantiereRoutes.js`

**Scenario:** Verificare permessi CRUD cantieri
```
✅ Responsabile: POST (/api/cantieri) - DEVE creare
❌ Caposquadra: POST (/api/cantieri) - DEVE fallire  
❌ Operaio: POST (/api/cantieri) - DEVE fallire
❌ Caposquadra: PUT (/api/cantieri/:id) - DEVE fallire
❌ Caposquadra: DELETE (/api/cantieri/:id) - DEVE fallire
```

**Gap Rilevato:**  
- ❌ Non c'è middleware di autorizzazione su `/api/cantieri` (POST, PUT, DELETE)
- ❌ Chiunque con token valido può creare/modificare/eliminare cantieri
- ❌ GET `/api/cantieri/:id` non verifica il ruolo

---

### 2. **TC-46: RBAC Interventi - Creazione**
**Severità:** HIGH  
**File:** `interventoRoutes.js`

**Scenario:** Solo Responsabile crea interventi
```
✅ Responsabile: POST (/api/interventi) - DEVE creare
❌ Caposquadra: POST (/api/interventi) - DEVE fallire
❌ Operaio: POST (/api/interventi) - DEVE fallire
✅ Responsabile: GET (/api/interventi) - Lista tutti
❌ Caposquadra: GET (/api/interventi) - DEVE fallire
✅ Caposquadra: GET (/api/interventi/caposquadra/:id) - Solo i propri
```

**Gap Rilevato:**  
- ❌ Non c'è verifica di ruolo su POST `/api/interventi`
- ❌ Caposquadra può leggere GET `/api/interventi` (lista globale) senza autorizzazione
- ❌ GET `/api/interventi/:id` non ha protezione di ruolo

---

### 3. **TC-47: RBAC Interventi - UPDATE**
**Severità:** HIGH  
**File:** `interventoRoutes.js`

**Scenario:** Caposquadra modifica solo interventi propri
```
✅ Caposquadra: PUT intervento proprio - DEVE modificare
❌ Caposquadra: PUT intervento di altro capo - DEVE fallire (IDOR)
❌ Caposquadra: PUT - NON deve poter cambiare Caposquadra field
❌ Caposquadra: PUT - NON deve poter cambiare Cantiere field
✅ Responsabile: PUT - qualsiasi intervento
```

**Gap Rilevato:**  
- ❌ IDOR: Non verifica che `req.params.id` appartenga al caposquadra corrente
- ❌ **MASS ASSIGNMENT**: Caposquadra può modificare qualsiasi campo via PUT
  - Può cambiare `Caposquadra` field (riassegnarsi)
  - Può cambiare `Cantiere` field (spostare intervento)
  - Può cambiare `stato` field (chiuderlo arbitrariamente)

---

### 4. **TC-48: IDOR Interventi Cross-Caposquadra**
**Severità:** HIGH  
**File:** `interventoRoutes.js`

**Scenario:** Caposquadra accede/modifica interventi di altri caposquadra
```
❌ Caposquadra1.GET /api/interventi/caposquadra/20 (Capo2) - IDOR READ
❌ Caposquadra1.PUT /api/interventi/201 (Capo2) - IDOR UPDATE
❌ Caposquadra1.DELETE /api/interventi/201 (Capo2) - IDOR DELETE
```

**Gap Rilevato:**  
- 🔴 **CRITICAL IDOR**: Caposquadra può leggere interventi di QUALSIASI caposquadra
  - `GET /api/interventi/caposquadra/:id` non verifica che `:id == token.id`
  - Permette enumeration di tutti i caposquadra
- 🔴 **CRITICAL IDOR UPDATE**: Caposquadra può modificare interventi di altri
  - Può cambiare stato, materiali, ore lavoro di interventi di colleghi
- 🔴 **XSS + IDOR**: Combinazione - iniettare XSS nella descrizione di intervento altrui

---

### 5. **TC-49: IDOR Cross-Responsabile Cantieri**
**Severità:** HIGH  
**File:** `cantiereRoutes.js`

**Scenario:** Responsabile1 accede cantieri di Responsabile2
```
❌ Responsabile1.GET /api/cantieri/:id (Responsabile2) - IDOR READ
❌ Responsabile1.PUT /api/cantieri/:id (Responsabile2) - IDOR UPDATE
❌ Responsabile1.DELETE /api/cantieri/:id (Responsabile2) - IDOR DELETE
❌ Enumeration Attack: GET /1, /2, /3, /4, /5...
```

**Gap Rilevato:**  
- 🔴 **CRITICAL IDOR**: Non filtra cantieri per responsabile corrente
  - `GET /api/cantieri` ritorna cantieri di TUTTI i responsabili
  - `GET /api/cantieri/:id` non controlla se Responsabile == token.id
- 🔴 **CRITICAL ENUMERATION**: Responsabile può enumerare cantieri di altri Via brute force
- 🔴 **MASS ASSIGNMENT**: In PUT, cambiano campo `Responsabile` (proprietà)

---

### 6. **TC-50: Accesso Operaio Unauthorized**
**Severità:** HIGH  
**File:** tutti i route

**Scenario:** Operaio accede a risorse protette
```
❌ Operaio.GET /api/cantieri - DEVE fallire
❌ Operaio.POST /api/interventi - DEVE fallire
❌ Operaio.PUT /api/interventi/:id - DEVE fallire
❌ Operaio.DELETE /api/interventi/:id - DEVE fallire
```

**Gap Rilevato:**  
- ❌ Nessuna verifica di ruolo per escludere Operaio
- ❌ Operaio con JWT valido accede qualsiasi endpoint
- ❌ Dovrebbe essere completamente bloccato dal backend

---

### 7. **TC-51: Privilege Escalation**
**Severità:** HIGH  
**File:** `interventoRoutes.js`, `cantiereRoutes.js`

**Scenario:** Caposquadra prova diventare Responsabile
```
❌ Caposquadra.POST /api/cantieri con responsabileId=10 (se stesso)
❌ Caposquadra.PUT /api/interventi/:id - modifica Caposquadra=10 (auto-assign)
❌ Token tampering - Bearer token con ruolo modificato
❌ Nested Object Injection - { Caposquadra: { $ne: 10 } }
```

**Gap Rilevato:**  
- 🔴 **MASS ASSIGNMENT**: Caposquadra può assumere proprietà di interventi
  - Riassegnare se stesso come Caposquadra nuovamente
  - Spostare intervento a cantiere diverso
- 🔴 **NESSUNA SANITIZZAZIONE**: Nessun controllo su tipo dati (object vs string)
- ❌ Token scaduto non viene validato preventivamente

---

### 8. **TC-52: Autenticazione Mancante**
**Severità:** CRITICAL  
**File:** tutti i route

**Scenario:** Endpoint accessibili senza token
```
❌ GET /api/cantieri - senza token - 200 OK
❌ POST /api/cantieri - senza token - 201 CREATED
❌ PUT /api/cantieri/:id - senza token - 200 OK
❌ DELETE /api/cantieri/:id - senza token - 200 OK
❌ GET /api/interventi - senza token - 200 OK
❌ POST /api/interventi - senza token - 201 CREATED
```

**Gap Rilevato:**  
- 🔴 **CRITICAL**: Nessun middleware JWT su cantiereRoutes.js (GET, POST, PUT, DELETE)
- 🔴 **CRITICAL**: Nessun middleware JWT su interventoRoutes.js (tutti gli endpoint)
- ❌ Chiunque (autenticato o no) accede risorsa sensibili
- ❌ Token mal formati accepted (senza "Bearer ", token null, etc)

---

### 9. **TC-53: Workflow E2E**
**Severità:** MEDIUM (Test positivo)  
**File:** tutti i route

**Scenario:** Happy path - permessi corretti implementati
```
✅ Responsabile crea cantiere
✅ Responsabile crea intervento su cantiere
✅ Responsabile assegna intervento a caposquadra1
✅ Caposquadra1 legge interventi propri
✅ Caposquadra2 NON legge interventi di caposquadra1
✅ Caposquadra1 modifica intervento (stato, materiali)
✅ Responsabile legge intervento modificato
✅ Responsabile elimina intervento
✅ Caposquadra1 NON accede intervento eliminato
```

**Impatto se TEST FALLISCE:** Nessuno dei permessi lavora correttamente

---

## 📊 Matrice Criticità

```
| Test | Severità | Categoria | Gap Principale |
|------|----------|-----------|----------------|
| TC-45 | HIGH | RBAC | Nessun controllo ruolo POST/PUT/DELETE cantieri |
| TC-46 | HIGH | RBAC | Caposquadra non dovrebbe creare interventi |
| TC-47 | HIGH | RBAC+MASS | Mass assignment su Caposquadra/Cantiere field |
| TC-48 | HIGH | IDOR | Caposquadra accede interventi di altri |
| TC-49 | HIGH | IDOR | Responsabile accede cantieri di altri |
| TC-50 | HIGH | AUTHZ | Operaio accede risorse protette |
| TC-51 | HIGH | PRIVESC | Privilege escalation via Mass Assignment |
| TC-52 | CRITICAL | AUTH | Endpoint senza autenticazione JWT |
| TC-53 | MEDIUM | INT | Test positivo - workflow |
```

---

## 🔧 Azioni Correttive Necessarie

### 1. **Middleware JWT Obbligatorio** (CRITICAL)
```javascript
// app.js - Applicare a TUTTI i route protetti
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
```

### 2. **Middleware RBAC per Ruoli** (HIGH)
```javascript
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.ruolo)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  next();
};
```

### 3. **Filtri per Autorizzazione** (HIGH)
```javascript
// cantiereRoutes.js - GET /:id
router.get('/:id', requireAuth, requireRole('responsabile'), async (req, res) => {
  const [rows] = await db.promise().query(
    'SELECT * FROM cantiere WHERE ID = ? AND Responsabile = ?',
    [req.params.id, req.user.id]  // ← Filtra per responsabile
  );
  // ...
});

// interventoRoutes.js - GET /caposquadra/:id
router.get('/caposquadra/:id', requireAuth, requireRole('caposquadra'), async (req, res) => {
  if (req.params.id != req.user.id) {  // ← Verifica match
    return res.status(403).json({ error: 'Cannot access other users data' });
  }
  // ...
});
```

### 4. **Sanitizzazione Mass Assignment** (HIGH)
```javascript
// interventoRoutes.js - PUT /:id
const allowedFields = ['descrizione', 'carburante', 'data', 'tipo_lavorazione', 
                       'inizio_lavoro', 'fine_lavoro', 'automezzo', 'stato',
                       'disco_60', 'disco_90', ...];
const updates = {};
allowedFields.forEach(field => {
  if (field in req.body) updates[field] = req.body[field];
});
// ← Non permette Caposquadra, Cantiere, Responsabile di essere modificati
```

### 5. **Validazione Tipi Dati** (MEDIUM)
```javascript
if (typeof req.body.Caposquadra !== 'number') {
  return res.status(400).json({ error: 'Invalid type' });
}
```

---

## ✅ Checklist Implementazione Correzioni

- [ ] Aggiungere middleware JWT a tutti i route
- [ ] Implementare middleware RBAC per ruoli
- [ ] Aggiungere filtri di autorizzazione (WHERE Responsabile = ?)
- [ ] Verifiche di ownership (IDOR prevention)
- [ ] Whitelist campi modifiable (Mass Assignment prevention)
- [ ] Validazione tipi dati
- [ ] Test di regressione su TC-53 (workflow positivo)
- [ ] Controllare gestione token scaduti
- [ ] Log di security (chi modifica cosa)
- [ ] Rate limiting su endpoint critici

---

## 📝 Note

1. **Current State:** Il backend ha 0 protezioni RBAC implementate
2. **Risk Level:** 🔴 **CRITICAL** - Applicazione non secure per produzione
3. **App Status:** NON pronta per deploy finché questi test non passano
4. **Timeline:** Fix ~ 2-3 giorni di sviluppo senior

---

**Compilato da:** Security Analysis Bot  
**Data Report:** 2026-04-09
