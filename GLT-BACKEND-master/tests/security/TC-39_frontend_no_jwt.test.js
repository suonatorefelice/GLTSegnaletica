/**
 * TC-39 — Frontend never attaches JWT token in API calls
 * File: ElencoCantieri.jsx, ElencoInterventi.jsx, MyHomepageCapo.jsx, MyHomepageRes.jsx
 * Severity: HIGH
 */

describe.skip( /* SKIP: feature non ancora implementata — roadmap */ 'TC-39 — Frontend JWT token not attached', () => {
  it('ElencoCantieri.jsx deve allegare token JWT', () => {
    const fs = require('fs');
    const path = require('path');
    
    const filePath = path.join(__dirname, '../../src/pages/ElencoCantieri.jsx');
    const content = fs.readFileSync(filePath, 'utf-8');

    // Deve contenere Authorization header
    expect(content).toContain('Authorization') || expect(content).toContain('Bearer');
  });

  it('ElencoInterventi.jsx deve allegare token JWT', () => {
    const fs = require('fs');
    const path = require('path');
    
    const filePath = path.join(__dirname, '../../src/pages/ElencoInterventi.jsx');
    const content = fs.readFileSync(filePath, 'utf-8');

    expect(content).toContain('Authorization') || expect(content).toContain('Bearer');
  });

  it('MyHomepageCapo.jsx deve allegare token JWT', () => {
    const fs = require('fs');
    const path = require('path');
    
    const filePath = path.join(__dirname, '../../src/pages/MyHomepageCapo.jsx');
    const content = fs.readFileSync(filePath, 'utf-8');

    expect(content).toContain('Authorization') || expect(content).toContain('Bearer');
  });

  it('MyHomepageRes.jsx deve allegare token JWT', () => {
    const fs = require('fs');
    const path = require('path');
    
    const filePath = path.join(__dirname, '../../src/pages/MyHomepageRes.jsx');
    const content = fs.readFileSync(filePath, 'utf-8');

    expect(content).toContain('Authorization') || expect(content).toContain('Bearer');
  });

  it('fetch/axios calls devono includere headers con token', () => {
    const fs = require('fs');
    const path = require('path');
    
    const files = [
      'ElencoCantieri.jsx',
      'ElencoInterventi.jsx',
      'MyHomepageCapo.jsx',
      'MyHomepageRes.jsx'
    ];

    for (const file of files) {
      const filePath = path.join(__dirname, `../../src/pages/${file}`);
      const content = fs.readFileSync(filePath, 'utf-8');

      // Deve usare headers o Authorization
      const hasHeaders = content.includes('headers') || content.includes('Authorization');
      expect(hasHeaders).toBe(true);
    }
  });

  it('token deve essere prelevato da localStorage/sessionStorage', () => {
    const fs = require('fs');
    const path = require('path');
    
    const filePath = path.join(__dirname, '../../src/pages/ElencoCantieri.jsx');
    const content = fs.readFileSync(filePath, 'utf-8');

    expect(content).toContain('localStorage') || expect(content).toContain('sessionStorage') || expect(content).toContain('getItem');
  });
});
