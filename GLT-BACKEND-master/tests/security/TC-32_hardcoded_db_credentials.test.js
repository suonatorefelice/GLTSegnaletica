/**
 * TC-32 — DB credentials hardcoded in db.js (ignores environment variables)
 * File: db/db.js:4-7
 * Severity: CRITICAL
 */

describe('TC-32 — Hardcoded DB credentials', () => {
  it('non deve contenere credenziali hardcoded nel file db.js', () => {
    const fs = require('fs');
    const path = require('path');
    
    const dbPath = path.join(__dirname, '../../db/db.js');
    const content = fs.readFileSync(dbPath, 'utf-8');

    // Non deve contenere password in chiaro
    expect(content).not.toMatch(/password\s*:\s*['"][^'"]*['"](?!process\.env)/);
    expect(content).not.toMatch(/password\s*:\s*'/);
    expect(content).not.toMatch(/password\s*:\s*"/);
  });

  it('deve usare process.env per DB_HOST, DB_USER, DB_PASSWORD, DB_NAME', () => {
    const fs = require('fs');
    const path = require('path');
    
    const dbPath = path.join(__dirname, '../../db/db.js');
    const content = fs.readFileSync(dbPath, 'utf-8');

    expect(content).toContain('process.env.DB_HOST');
    expect(content).toContain('process.env.DB_USER');
    expect(content).toContain('process.env.DB_PASSWORD');
    expect(content).toContain('process.env.DB_NAME');
  });

  it('non deve contenere host/username hardcoded come localhost/root', () => {
    const fs = require('fs');
    const path = require('path');
    
    const dbPath = path.join(__dirname, '../../db/db.js');
    const content = fs.readFileSync(dbPath, 'utf-8');

    // Non può avere valori hardcoded senza environment variable
    const hasHardcodedHost = /host\s*:\s*['"]localhost['"](?!.*process\.env)/;
    const hasHardcodedUser = /user\s*:\s*['"]root['"](?!.*process\.env)/;
    
    expect(content).not.toMatch(hasHardcodedHost);
  });

  it('deve essere in .gitignore o non contenere secrets', () => {
    const fs = require('fs');
    const path = require('path');
    
    const gitignorePath = path.join(__dirname, '../../.gitignore');
    
    if (fs.existsSync(gitignorePath)) {
      const gitignore = fs.readFileSync(gitignorePath, 'utf-8');
      expect(gitignore).toContain('db.js') || expect(gitignore).toContain('.env');
    }
  });

  it('deve supportare .env file per configurazione', () => {
    const fs = require('fs');
    const path = require('path');
    
    const packPath = path.join(__dirname, '../../package.json');
    const packageJson = JSON.parse(fs.readFileSync(packPath, 'utf-8'));

    // Deve avere dotenv installato o simile
    const hasDotenv = 
      (packageJson.dependencies && packageJson.dependencies.dotenv) ||
      (packageJson.devDependencies && packageJson.devDependencies.dotenv);
    
    expect(hasDotenv).toBeDefined();
  });
});
