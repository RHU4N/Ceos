/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Estequiometria: roteiro comum, modos (conversão, massa teórica, limitante), reagentes e resultado completo.
import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, screen, cleanup } from '@testing-library/react';
import { saveHistorico } from '../infrastructure/api/historicoClient';
import { runCalculatorScenario, renderPage, submit } from '../testUtils/calculatorHarness';
import { fillInputs } from '../testUtils/interactions';
import Estequiometria from '../presentation/pages/Estequiometria';

const mockChem = { calcularEstequiometria: jest.fn() };
jest.mock('../infrastructure/api/ChemistryApiRepository', () => function ChemRepo() { return mockChem; });
jest.mock('../infrastructure/api/historicoClient', () => ({ saveHistorico: jest.fn(async () => []) }));
let mockUser = null;
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../presentation/context/FavoritesContext', () => ({ useFavorites: () => ({ isFavorited: () => false, toggleFavorite: jest.fn() }) }));

const setUser = (u) => { mockUser = u; };
afterEach(() => { jest.restoreAllMocks(); mockUser = null; });

const rich = {
  resultado: '2 H2 + O2 -> 2 H2O', equacaoBalanceada: '2 H2 + O2 -> 2 H2O', formula: 'n = m/M', substituicao: 's',
  reagentes: [{ formula: 'H2', coeficiente: 2 }], produtos: [{ formula: 'H2O', coeficiente: 2 }],
  conservacao: { H: { reagentes: 4, produtos: 4 } }, composicao: [{ elemento: 'H', quantidade: 2 }],
  massaTeoricaG: 36, molsProduto: 2, produto: 'H2O', razaoMolar: 2, molsOrigem: 1, especieOrigem: 'O2', especieDestino: 'H2O',
  analiseReagentes: [{ formula: 'H2', limitante: true }, { formula: 'O2', limitante: false }],
  produtosGerados: [{ formula: 'H2O', molsGerados: 2, massaGeradaG: 36 }], passos: ['p'], interpretacao: 'i',
};

test('roteiro comum com resultado completo', async () => {
  await runCalculatorScenario({
    Component: Estequiometria, calculate: mockChem.calcularEstequiometria, saveHistorico, setUser, result: rich,
    state: { subtype: 'conversao', initialValues: { equacao: 'A -> B', formula: 'H2O', direcao: 'mols-para-gramas', massaMolar: 18, massa: 1, mols: 2, especieOrigem: 'A', especieDestino: 'B', quantidadeMols: 3, reagente: 'A', produto: 'B', massaReagente: 4, molsReagente: 5, produtoAlvo: 'B' } },
  });
});

const selectWith = (container, value) => [...container.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.value === value));

async function run(action, setup) {
  setUser({ id: 'u' });
  const view = renderPage(<Estequiometria />);
  fireEvent.change(selectWith(view.container, 'balanceamento'), { target: { value: action } });
  setup(view.container);
  mockChem.calcularEstequiometria.mockResolvedValueOnce({ resultado: 'ok' });
  await submit(view.container);
  const call = mockChem.calcularEstequiometria.mock.calls.at(-1)[0];
  cleanup();
  return call;
}

test('conversão: mols→gramas, sem fórmula e com massa molar', async () => {
  const call = await run('conversao', (c) => {
    fireEvent.change(selectWith(c, 'mols-para-gramas'), { target: { value: 'mols-para-gramas' } });
    fireEvent.change(screen.getByPlaceholderText('Ex: H2O'), { target: { value: '  ' } });
    fireEvent.change(screen.getByPlaceholderText('Ex: 18.015'), { target: { value: '18' } });
    fireEvent.change(screen.getByPlaceholderText('Ex: 2'), { target: { value: '2' } });
  });
  expect(call.data).toEqual({ direcao: 'mols-para-gramas', massaMolar: 18, mols: 2 });
});

test('massa teórica por massa e por mols', async () => {
  const porMassa = await run('massa-teorica', () => fireEvent.change(screen.getByPlaceholderText('Ex: 4.032'), { target: { value: '4' } }));
  expect(porMassa.data).toHaveProperty('massaReagente', 4);
  const porMols = await run('massa-teorica', (c) => {
    fireEvent.change(selectWith(c, 'mols'), { target: { value: 'mols' } });
    fireEvent.change(screen.getByPlaceholderText('Ex: 2'), { target: { value: '3' } });
  });
  expect(porMols.data).toHaveProperty('molsReagente');
});

test('reagente limitante: preencher pela equação, adicionar, remover, unidades e produto alvo', async () => {
  const call = await run('reagente-limitante', (c) => {
    fireEvent.click(screen.getByRole('button', { name: /Preencher/i }));
    fireEvent.click(screen.getByRole('button', { name: /Adicionar/i }));
    fireEvent.change(screen.getByLabelText('Fórmula do reagente 3'), { target: { value: 'N2' } });
    fireEvent.change(screen.getByLabelText('Unidade do reagente 1'), { target: { value: 'mols' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Remover/i })[2]);
    fillInputs(c, '2');
  });
  expect(call.data.reagentes[0]).toHaveProperty('mols', 2);
  expect(call.data.reagentes[1]).toHaveProperty('massa', 2);
  expect(call.data).toHaveProperty('produtoAlvo');
  const semAlvo = await run('reagente-limitante', () => {});
  expect(semAlvo.data).not.toHaveProperty('produtoAlvo');
});

test('preencher reagentes com equação inválida mostra erro', async () => {
  const { container } = renderPage(<Estequiometria />);
  fireEvent.change(selectWith(container, 'balanceamento'), { target: { value: 'reagente-limitante' } });
  for (const eq of ['H2 + O2', '']) {
    fireEvent.change(screen.getAllByPlaceholderText(/^Ex: H2 \+ O2/)[0], { target: { value: eq } });
    fireEvent.click(screen.getByRole('button', { name: /Preencher/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível detectar reagentes');
  }
});

test('valores do histórico com "equation", subtipo inválido e resultado sem listas', async () => {
  const { container } = renderPage(<Estequiometria />, { subtype: 'xyz', initialValues: { equation: 'C + O2 -> CO2' } });
  expect(screen.getAllByPlaceholderText(/^Ex: H2 \+ O2/)[0]).toHaveValue('C + O2 -> CO2');
  mockChem.calcularEstequiometria.mockResolvedValueOnce({ resultado: 1, reagentes: [], passos: [] });
  await submit(container);
});
