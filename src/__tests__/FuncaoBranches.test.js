/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Funções de 1º e 2º grau: explicações para cada caso (avaliação, raízes, casos degenerados).
import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent } from '@testing-library/react';
import { saveHistorico } from '../infrastructure/api/historicoClient';
import { runCalculatorScenario, renderPage, submit } from '../testUtils/calculatorHarness';
import Funcao from '../presentation/pages/Funcao';

const mockMath = { calcularFuncao: jest.fn() };
jest.mock('../infrastructure/api/MathApiRepository', () => function MathRepo() { return mockMath; });
jest.mock('../infrastructure/api/historicoClient', () => ({ saveHistorico: jest.fn(async () => []) }));
let mockUser = null;
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../presentation/context/FavoritesContext', () => ({ useFavorites: () => ({ isFavorited: () => false, toggleFavorite: jest.fn() }) }));

const setUser = (u) => { mockUser = u; };
afterEach(() => { jest.restoreAllMocks(); mockUser = null; });

test('roteiro comum', async () => {
  await runCalculatorScenario({
    Component: Funcao, calculate: mockMath.calcularFuncao, saveHistorico, setUser,
    state: { subtype: 'funcao2', initialValues: { a: 1, b: 2, c: 3, x: 4 } },
  });
});

async function explain(tipo, values, result) {
  const view = renderPage(<Funcao />);
  const { container } = view;
  fireEvent.change(container.querySelector('select'), { target: { value: tipo } });
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(container.querySelector(`input[aria-label="${label}"]`), { target: { value } });
  }
  mockMath.calcularFuncao.mockResolvedValueOnce(result);
  await submit(container);
  const text = container.textContent;
  view.unmount();
  return text;
}

test.each([
  ['funcao1', { 'Coeficiente a': '2', 'Coeficiente b': '1', 'Valor de x': '3' }, 7, 'Função Linear — Avaliação'],
  ['funcao1', { 'Coeficiente a': '0', 'Coeficiente b': '0' }, null, 'infinitas soluções'],
  ['funcao1', { 'Coeficiente a': '0', 'Coeficiente b': '1' }, null, 'Sem solução (a = 0 e b ≠ 0)'],
  ['funcao1', { 'Coeficiente a': '3', 'Coeficiente b': '1' }, -0.3333, '-0.3333'],
  ['funcao2', { 'Coeficiente a': '1', 'Coeficiente b': '1', 'Coeficiente c': '1', 'Valor de x': '2' }, 7, 'Função Quadrática — Avaliação'],
  ['funcao2', { 'Coeficiente a': '0', 'Coeficiente b': '0', 'Coeficiente c': '0' }, null, 'infinitas soluções'],
  ['funcao2', { 'Coeficiente a': '0', 'Coeficiente b': '0', 'Coeficiente c': '1' }, null, 'Sem solução (a=0 e b=0 e c≠0)'],
  ['funcao2', { 'Coeficiente a': '0', 'Coeficiente b': '2', 'Coeficiente c': '4' }, null, 'x = -c / b'],
  ['funcao2', { 'Coeficiente a': '1', 'Coeficiente b': '0', 'Coeficiente c': '1' }, { delta: -4, raizes: [{ real: 0, imag: -1 }, { real: 0, imag: 1 }, 2.5, '7', null] }, '0-1i, 0+1i, 2.5000, 7, '],
  ['funcao2', { 'Coeficiente a': '1', 'Coeficiente b': '0', 'Coeficiente c': '1' }, { raizes: 'nenhuma' }, 'nenhuma'],
  ['funcao2', { 'Coeficiente a': '1', 'Coeficiente b': '0', 'Coeficiente c': '1' }, null, '0-1i, 0+1i'],
  ['funcao2', { 'Coeficiente a': '1', 'Coeficiente b': '2', 'Coeficiente c': '1' }, {}, 'Raízes: -1'],
  ['funcao2', { 'Coeficiente a': '1', 'Coeficiente b': '-3', 'Coeficiente c': '2' }, 0, '1, 2'],
])('%s %p', async (tipo, values, result, expected) => {
  expect(await explain(tipo, values, result)).toContain(expected);
});

test('explicação indisponível quando o resultado não pode ser lido', async () => {
  const broken = Object.defineProperty({}, 'real', { get() { throw new Error('quebrado'); } });
  expect(await explain('funcao2', { 'Coeficiente a': '1', 'Coeficiente b': '0', 'Coeficiente c': '1' }, { raizes: [broken] })).toContain('Explicação indisponível');
});

test.each([
  [[{ real: 1, imag: -1 }, { real: 1, imag: 2 }, 3], '1-1i, 1+2i, 3'],
  [{ value: 5 }, 'Resultado: 5'],
  [{ result: 6 }, 'Resultado: 6'],
])('exibe resultado %p', async (result, expected) => {
  expect(await explain('funcao1', { 'Coeficiente a': '1', 'Coeficiente b': '1', 'Valor de x': '1' }, result)).toContain(expected);
});

test('valores do histórico sem subtipo', async () => {
  const { container } = renderPage(<Funcao />, { initialValues: { a: 7 } });
  expect(container.querySelector('input[aria-label="Coeficiente a"]')).toHaveValue(7);
});

test('tipo desconhecido vindo do histórico não gera explicação', async () => {
  const { container } = renderPage(<Funcao />, { subtype: 'funcao9', initialValues: {} });
  mockMath.calcularFuncao.mockResolvedValueOnce(1);
  await submit(container);
  expect(container.textContent).not.toContain('Fórmula:');
});
