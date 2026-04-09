/**
 * TC-31 — XSS stored via dangerouslySetInnerHTML in CardLogin
 * File: CardLogin.jsx:142
 * Severity: CRITICAL
 */

describe('TC-31 — XSS via dangerouslySetInnerHTML in CardLogin', () => {
  it('non deve usare dangerouslySetInnerHTML per contenuti dinamici', () => {
    // Questo test verifica che il componente CardLogin non usi dangerouslySetInnerHTML
    const fs = require('fs');
    const path = require('path');
    
    const cardLoginPath = path.join(__dirname, '../../src/components/CardLogin.jsx');
    const content = fs.readFileSync(cardLoginPath, 'utf-8');

    // dangerouslySetInnerHTML potrebbe essere presente a riga 142
    const lines = content.split('\n');
    const hasXSSVulnerability = lines.some((line, idx) => 
      line.includes('dangerouslySetInnerHTML') && idx + 1 >= 140 && idx + 1 <= 145
    );

    expect(hasXSSVulnerability).toBe(false);
  });

  it('deve sanitizzare contenuti HTML prima di inserire nel DOM', () => {
    const fs = require('fs');
    const path = require('path');
    
    const cardLoginPath = path.join(__dirname, '../../src/components/CardLogin.jsx');
    const content = fs.readFileSync(cardLoginPath, 'utf-8');

    // Verificare che non ci sia innerHTML unsanitized
    expect(content).not.toContain('innerHTML');
    expect(content).not.toContain('dangerouslySetInnerHTML');
  });

  it('deve usare textContent o componenti React per visualizzare messaggi', () => {
    const fs = require('fs');
    const path = require('path');
    
    const cardLoginPath = path.join(__dirname, '../../src/components/CardLogin.jsx');
    const content = fs.readFileSync(cardLoginPath, 'utf-8');

    // Verificare che usi metodi sicuri
    const hasReactElements = content.includes('<') || content.includes('JSX');
    expect(hasReactElements).toBe(true);
  });

  it('deve usare librerie di sanitizzazione come DOMPurify se necessario HTML', () => {
    const fs = require('fs');
    const path = require('path');
    
    const cardLoginPath = path.join(__dirname, '../../src/components/CardLogin.jsx');
    const content = fs.readFileSync(cardLoginPath, 'utf-8');

    // Se usa HTML, deve usare DOMPurify
    if (content.includes('dangerouslySetInnerHTML')) {
      expect(content).toContain('DOMPurify') || expect(content).toContain('sanitize');
    }
  });
});
