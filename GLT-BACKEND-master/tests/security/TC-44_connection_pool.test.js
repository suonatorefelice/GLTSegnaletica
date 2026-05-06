/**
 * TC-44 — db.js uses createConnection instead of pool: no automatic recovery
 * File: db/db.js
 * Severity: LOW
 */

describe('TC-44 — createConnection instead of pool', () => {
  it('deve usare connection pool (mysql2/promise pool) invece di createConnection', () => {
    const fs = require('fs');
    const path = require('path');
    
    const dbPath = path.join(__dirname, '../../db/db.js');
    const content = fs.readFileSync(dbPath, 'utf-8');

    // Non deve usare createConnection, deve usare createPool
    if (content.includes('mysql')) {
      expect(content).toContain('createPool') || expect(content).toContain('pool');
    }
  });

  it('deve implementare riconnessione automatica', () => {
    const fs = require('fs');
    const path = require('path');
    
    const dbPath = path.join(__dirname, '../../db/db.js');
    const content = fs.readFileSync(dbPath, 'utf-8');

    // Deve avere recovery mechanism
    expect(content).toContain('reconnect') || 
      expect(content).toContain('waitForConnections') ||
      expect(content).toContain('pool');
  });

  it('deve supportare multiple connessioni simultanee', () => {
    const fs = require('fs');
    const path = require('path');
    
    const dbPath = path.join(__dirname, '../../db/db.js');
    const content = fs.readFileSync(dbPath, 'utf-8');

    // Pool permette multiple connessioni
    if (content.includes('pool')) {
      expect(content).toContain('connectionLimit') || expect(content).toContain('max');
    }
  });

  it('deve gestire timeout di connessione', () => {
    const fs = require('fs');
    const path = require('path');
    
    const dbPath = path.join(__dirname, '../../db/db.js');
    const content = fs.readFileSync(dbPath, 'utf-8');

    // Deve avere timeout configuration
    expect(content).toContain('timeout') || 
      expect(content).toContain('acquireTimeout') ||
      expect(content).toContain('waitForConnections');
  });

  it('package.json deve avere mysql2/promise', () => {
    const fs = require('fs');
    const path = require('path');
    
    const packPath = path.join(__dirname, '../../package.json');
    const packageJson = JSON.parse(fs.readFileSync(packPath, 'utf-8'));

    const hasMysqlDep =
      packageJson.dependencies.mysql2 !== undefined ||
      packageJson.dependencies.mysql !== undefined ||
      packageJson.dependencies['mysql2/promise'] !== undefined;
    expect(hasMysqlDep).toBe(true);
  });

  it('app.js o middleware deve gestire errori di connessione', () => {
    const fs = require('fs');
    const path = require('path');
    
    const appPath = path.join(__dirname, '../../app.js');
    const content = fs.readFileSync(appPath, 'utf-8');

    // Deve avere error handling per DB
    expect(content).toContain('error') || 
      expect(content).toContain('catch') ||
      expect(content).toContain('on(.error');
  });

  it('connessione deve essere testata al startup', async () => {
    const fs = require('fs');
    const path = require('path');
    
    const dbPath = path.join(__dirname, '../../db/db.js');
    const appPath = path.join(__dirname, '../../app.js');
    
    const dbContent = fs.readFileSync(dbPath, 'utf-8');
    const appContent = fs.readFileSync(appPath, 'utf-8');

    // Deve validare connessione al boot
    expect(dbContent + appContent).toContain('test') || 
      expect(dbContent + appContent).toContain('ping') ||
      expect(dbContent + appContent).toContain('connect');
  });
});
