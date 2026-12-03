// Regressão: <input type="number"> sem step usa step=1 e a validação nativa do formulário
// bloqueia valores como 2.5 (stepMismatch). Toda entrada numérica das calculadoras precisa
// de step="any" para aceitar decimais e negativos.
import fs from 'fs';
import path from 'path';

const pagesDir = path.join(__dirname, '..', 'presentation', 'pages');
const pages = fs.readdirSync(pagesDir).filter((file) => file.endsWith('.js'));

// Divide o JSX em elementos <input ...> (a tag termina no primeiro "/>" ou ">" fora de chaves).
function inputTags(source) {
  const tags = [];
  let index = source.indexOf('<input');
  while (index !== -1) {
    let depth = 0;
    let end = index;
    for (; end < source.length; end += 1) {
      const ch = source[end];
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      else if (ch === '>' && depth === 0) break;
    }
    tags.push(source.slice(index, end + 1));
    index = source.indexOf('<input', end);
  }
  return tags;
}

describe('entradas numéricas das calculadoras', () => {
  test('existem páginas com campos numéricos', () => {
    const total = pages.reduce(
      (sum, file) => sum + inputTags(fs.readFileSync(path.join(pagesDir, file), 'utf8')).filter((tag) => /type="number"/.test(tag)).length,
      0,
    );
    expect(total).toBeGreaterThan(50);
  });

  test.each(pages)('%s: todo type="number" aceita decimais (step="any")', (file) => {
    const source = fs.readFileSync(path.join(pagesDir, file), 'utf8');
    const missing = inputTags(source).filter((tag) => /type="number"/.test(tag) && !/step="any"/.test(tag));
    expect(missing).toEqual([]);
  });
});
