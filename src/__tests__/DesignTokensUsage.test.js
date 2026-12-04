// Regra dos design tokens: um valor que já tem token não pode aparecer literal fora de tokens.css.
// Também garante que o HTML público não carrega rastreadores de terceiros e que scripts externos têm SRI.
import fs from 'fs';
import path from 'path';

const SRC = path.join(__dirname, '..');
const tokensCss = fs.readFileSync(path.join(SRC, 'styles', 'tokens.css'), 'utf8');

const normalizeHex = (hex) => {
  const h = hex.toLowerCase().slice(1);
  return h.length === 3 ? `#${h.split('').map((c) => c + c).join('')}` : `#${h}`;
};

// Cores definidas diretamente nos tokens (não apelidos var(...)).
const tokenColors = new Map(
  [...tokensCss.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{3,6})\b\s*;/g)].map(([, name, value]) => [normalizeHex(value), name]),
);

function filesUnder(dir, ext) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : filesUnder(full, ext);
    return ext.some((e) => entry.name.endsWith(e)) ? [full] : [];
  });
}

describe('design tokens', () => {
  test('tokens.css define as cores principais', () => {
    expect(tokenColors.size).toBeGreaterThan(30);
    expect(tokenColors.get('#0b5ed7')).toBe('--color-primary');
  });

  const files = filesUnder(SRC, ['.css', '.js']).filter((f) => !f.endsWith(path.join('styles', 'tokens.css')));
  test.each(files.map((f) => [path.relative(SRC, f), f]))('%s usa tokens em vez de cores com token', (_name, file) => {
    const source = fs.readFileSync(file, 'utf8');
    const literal = [...source.matchAll(/#[0-9a-fA-F]{3,6}\b/g)]
      .map(([hex]) => normalizeHex(hex))
      .filter((hex) => tokenColors.has(hex))
      // Atributos SVG (fill/stroke) não aceitam var() em todos os navegadores.
      .filter((hex) => !new RegExp(`(fill|stroke)=["']${hex}`, 'i').test(source));
    expect(literal.map((hex) => `${hex} -> var(${tokenColors.get(hex)})`)).toEqual([]);
  });
});

describe('public/index.html', () => {
  const html = fs.readFileSync(path.join(SRC, '..', 'public', 'index.html'), 'utf8');

  test('não carrega rastreadores de terceiros', () => {
    expect(html).not.toMatch(/clarity\.ms|googletagmanager|google-analytics|hotjar|facebook\.net/i);
  });

  test('todo script ou CSS externo tem integridade (SRI) e crossorigin', () => {
    const external = [...html.matchAll(/<(script|link)\b[^>]*(?:src|href)="https?:\/\/[^"]+"[^>]*>/g)].map(([tag]) => tag);
    const missing = external.filter((tag) => !/rel="(?:preconnect|dns-prefetch)"/.test(tag) && !(/integrity="sha(256|384|512)-/.test(tag) && /crossorigin=/.test(tag)));
    expect(missing).toEqual([]);
  });
});
