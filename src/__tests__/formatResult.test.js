import { formatResult, localizeDecimals } from '../domain/formatResult';

test('resultados da API aparecem como texto legível, nunca JSON cru', () => {
  expect(formatResult({ raizes: [-167] })).toBe('Raízes: -167');
  expect(formatResult({ raizes: [] })).toBe('Raízes: nenhuma raiz real');
  expect(formatResult({ resultado: 2.5 })).toBe('2,5');
  expect(formatResult([[1, 2], [3, 4]])).toBe('[ 1   2 ]\n[ 3   4 ]');
  for (const sample of [{ raizes: [1, 2] }, { a: { b: [1] } }, { x: true }])
    expect(formatResult(sample)).not.toMatch(/[{}"]/);
});

test('textos prontos da API usam vírgula decimal, como os números', () => {
  expect(formatResult('16.65 °C')).toBe('16,65 °C');
  expect(formatResult({ resultado: 'Variação = 0.1' })).toBe('Variação = 0,1');
  expect(formatResult(16.65)).toBe('16,65');
  expect(localizeDecimals('2 * 3.14 / 5 = 1.2566')).toBe('2 * 3,14 / 5 = 1,2566');
  // Sem decimal entre dígitos, nada muda: listas, unidades, fim de frase e fórmulas químicas.
  for (const text of ['C, H, O', 'Resultado: 8.', 'C6H12O6', '1, 2, 3', 'g/mL']) expect(localizeDecimals(text)).toBe(text);
});
