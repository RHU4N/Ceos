/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Calculadoras de Química (soluções/concentração) e Matemática (estatística, financeira, matrizes).
import '@testing-library/jest-dom';
import { saveHistorico } from '../infrastructure/api/historicoClient';
import React from 'react';
import { runCalculatorScenario, renderPage, submit } from '../testUtils/calculatorHarness';
import { fillInputs } from '../testUtils/interactions';
import Concentracao from '../presentation/pages/Concentracao';
import Solucoes from '../presentation/pages/Solucoes';
import Estatistica from '../presentation/pages/Estatistica';
import MatematicaFinanceira from '../presentation/pages/MatematicaFinanceira';
import Matrizes from '../presentation/pages/Matrizes';

const mockChem = { calcular: jest.fn(), calcularEstequiometria: jest.fn(), calcularTermoquimica: jest.fn() };
const mockMath = { calcularEstatistica: jest.fn(), calcularFinanceiro: jest.fn(), calcularMatriz: jest.fn() };
jest.mock('../infrastructure/api/ChemistryApiRepository', () => function ChemRepo() { return mockChem; });
jest.mock('../infrastructure/api/MathApiRepository', () => function MathRepo() { return mockMath; });
jest.mock('../infrastructure/api/historicoClient', () => ({ saveHistorico: jest.fn(async () => []) }));
let mockUser = null;
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../presentation/context/FavoritesContext', () => ({ useFavorites: () => ({ isFavorited: () => false, toggleFavorite: jest.fn() }) }));

const setUser = (u) => { mockUser = u; };
afterEach(() => { jest.restoreAllMocks(); mockUser = null; });

test('Concentração', async () => {
  await runCalculatorScenario({
    Component: Concentracao, calculate: mockChem.calcular, saveHistorico, setUser,
    state: { subtype: 'molaridade', initialValues: { moles: 1, volume: 2, equivalentes: 3, massa_soluto: 4, massa_solucao: 5 } },
  });
});

test('Soluções', async () => {
  await runCalculatorScenario({
    Component: Solucoes, calculate: mockChem.calcular, saveHistorico, setUser,
    state: { subtype: 'molalidade', initialValues: { soluto: 1, volume: 2, solvente: 3, n1: 4, n2: 5, massa: 6 } },
  });
});

test('Estatística', async () => {
  await runCalculatorScenario({
    Component: Estatistica, calculate: mockMath.calcularEstatistica, saveHistorico, setUser,
    state: { subtype: 'moda', initialValues: { numeros: '1, 2, 2' } },
  });
});

test('Matemática financeira', async () => {
  await runCalculatorScenario({
    Component: MatematicaFinanceira, calculate: mockMath.calcularFinanceiro, saveHistorico, setUser,
    state: { subtype: 'juros-simples', initialValues: { c: 100, i: 0.1, n: null, x: 'abc' } },
  });
});

test('Matrizes', async () => {
  const { container } = await runCalculatorScenario({ Component: Matrizes, calculate: mockMath.calcularMatriz, saveHistorico, setUser, result: [[1, 2], [3, 4]], pendingResult: [[1]] });
  const fillCells = () => { fillInputs(container, '2'); fillInputs(container, '2'); };
  mockMath.calcularMatriz.mockReset();
  for (const result of [{ matriz: [['x', 2]] }, [], [[]]]) {
    fillCells();
    mockMath.calcularMatriz.mockResolvedValueOnce(result);
    await submit(container);
  }
  fillCells();
  mockMath.calcularMatriz.mockRejectedValueOnce(null);
  await submit(container);
  expect(container.textContent).toMatch('Erro ao calcular a matriz.');
});

test('Matemática financeira: valores do histórico sem subtipo, texto não numérico e taxa decimal', async () => {
  setUser({ id: 'u' });
  const first = renderPage(<MatematicaFinanceira />, { initialValues: { p: 'abc', v: 5 } });
  mockMath.calcularFinanceiro.mockResolvedValueOnce(1);
  await submit(first.container);
  expect(mockMath.calcularFinanceiro.mock.calls[0][0].data).toEqual({ p: 'abc', v: 5 });
  first.unmount();
  const second = renderPage(<MatematicaFinanceira />, { subtype: 'juros-compostos', initialValues: { c: 100, i: 0.5, t: 2 } });
  mockMath.calcularFinanceiro.mockResolvedValueOnce(1);
  await submit(second.container);
  expect(mockMath.calcularFinanceiro.mock.calls[1][0].data.i).toBe(0.5);
});
