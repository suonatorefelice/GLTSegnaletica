# GLT Segnaletica

Web application full-stack per la gestione di cantieri stradali e interventi di segnaletica temporanea.

## Architettura

```
GLT-master/          → Frontend React (SPA)
GLT-BACKEND-master/  → Backend Node.js + Express (REST API)
glt_segnaletica.sql  → Schema database MySQL
```

**Stack:** React · Node.js · Express · MySQL · JWT · bcrypt

---

## Avvio in locale

### Prerequisiti
- Node.js >= 18
- MySQL / MariaDB

### 1. Database
```bash
mysql -u root -p < glt_segnaletica.sql
```

### 2. Backend
```bash
cd GLT-BACKEND-master
cp .env.example .env        # compila con le tue credenziali
npm install
npm start                   # porta 5001
```

### 3. Frontend
```bash
cd GLT-master
npm install
npm run dev                 # porta 5173
```

---

## Test di Sicurezza

```bash
cd GLT-BACKEND-master
npm test
```

15 suite · 49 test · 0 FAIL

---

## Documentazione

- [Security Report](SECURITY_REPORT.md) — analisi SAST, 12 vulnerabilità identificate e risolte
