/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Termoquímica: roteiro comum, modos de cada cálculo, listas de formação e cartão de resultado.
import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, screen, cleanup } from '@testing-library/react';
import { saveHistorico } from '../infrastructure/api/historicoClient';
import { runCalculatorScenario, renderPage, submit } from '../testUtils/calculatorHarness';
import { fillInputs } from '../testUtils/interactions';
import Termoquimica from '../presentation/pages/Termoquimica';

const mockChem = { calcularTermoquimica: jest.fn() };
jest.mock('../infrastructure/api/ChemistryApiRepository', () => function ChemRepo() { return mockChem; });
jest.mock('../infrastructure/api/historicoClient', () => ({ saveHistorico: jest.fn(async () => []) }));
let mockUser = null;
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../presentation/context/FavoritesContext', () => ({ useFavorites: () => ({ isFavorited: () => false, toggleFavorite: jest.fn() }) }));

const setUser = (u) => { mockUser = u; };
afterEach(() => { jest.restoreAllMocks(); mockUser = null; });

const rich = { resultado: '8360 J', formula: 'Q = m·c·ΔT', variaveis: { massa: 200, desconhecida: 1, reagentes: [{ coeficiente: 1, substancia: 'CH4', entalpiaFormacao: -74.8 }] }, substituicao: '200·4,18·10', unidade: 'J', unidadeAlternativa: 'kJ', processo: 'exotermico', passos: ['passo'], interpretacao: 'Libera calor' };

test('roteiro comum com resultado completo', async () => {
  await runCalculatorScenario({
    Component: Termoquimica, calculate: mockChem.calcularTermoquimica, saveHistorico, setUser, result: rich,
    state: { subtype: 'calor', initialValues: { massa: 1, calorEspecifico: 2, temperaturaInicial: 3, temperaturaFinal: 4, deltaT: 5, calor: 6, unidadeCalor: 'kJ', entalpiaProdutos: 7, entalpiaReagentes: 8, entalpiaMolar: 9, moles: 10, deltaH: 11 } },
  });
});

const selectWith = (container, value) => [...container.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.value === value));

async function run(action, setup, result = { resultado: 1, processo: 'outro', unidade: 'J' }) {
  setUser({ id: 'u' });
  const { container } = renderPage(<Termoquimica />);
  fireEvent.change(selectWith(container, 'calor-sensivel'), { target: { value: action } });
  setup(container);
  fillInputs(container, '3');
  mockChem.calcularTermoquimica.mockResolvedValueOnce(result);
  await submit(container);
  const call = mockChem.calcularTermoquimica.mock.calls.at(-1)[0];
  cleanup();
  return call;
}

test('modos alternativos de cada cálculo', async () => {
  expect((await run('calor-sensivel', (c) => fireEvent.change(selectWith(c, 'delta-t'), { target: { value: 'delta-t' } }))).data).toHaveProperty('deltaT', 3);
  expect((await run('variacao-temperatura', (c) => fireEvent.change(selectWith(c, 'kJ'), { target: { value: 'kJ' } }))).data).toMatchObject({ unidadeCalor: 'kJ', temperaturaInicial: 3 });
  const semTi = await run('variacao-temperatura', () => {});
  expect(semTi.data).toHaveProperty('calor');
  expect((await run('entalpia-reacao', (c) => fireEvent.change(selectWith(c, 'molar'), { target: { value: 'molar' } }))).data).toEqual({ entalpiaMolar: 3, moles: 3 });
  expect((await run('classificar-processo', (c) => fireEvent.change(selectWith(c, 'calor'), { target: { value: 'calor' } }))).data).toEqual({ calor: 3 });
});

test('variação de temperatura sem temperatura inicial', async () => {
  setUser({ id: 'u' });
  const { container } = renderPage(<Termoquimica />, { subtype: 'var-temp', initialValues: { calor: 10, massa: 2, calor_especifico: 4 } });
  mockChem.calcularTermoquimica.mockResolvedValueOnce({ resultado: 1 });
  await submit(container);
  expect(mockChem.calcularTermoquimica.mock.calls[0][0].data).not.toHaveProperty('temperaturaInicial');
});

test('listas de formação: adicionar, remover e manter ao menos um item', async () => {
  setUser({ id: 'u' });
  const { container } = renderPage(<Termoquimica />, { subtype: 'entalpia-formacao', initialValues: { delta_t: 2, entalpia_molar: 3 } });
  const buttons = (re) => screen.getAllByRole('button').filter((b) => re.test(b.textContent + (b.getAttribute('aria-label') || '')));
  buttons(/Remover/i).forEach((b) => fireEvent.click(b));
  buttons(/Adicionar/i).forEach((b) => fireEvent.click(b));
  fireEvent.change(screen.getByLabelText('Substância do reagente 2'), { target: { value: ' O2 ' } });
  fireEvent.change(screen.getByLabelText('Substância do produto 2'), { target: { value: 'CO2' } });
  buttons(/Remover/i).slice(0, 1).forEach((b) => fireEvent.click(b));
  buttons(/Remover/i).slice(-1).forEach((b) => fireEvent.click(b));
  fillInputs(container, '1');
  mockChem.calcularTermoquimica.mockResolvedValueOnce({ resultado: 1 });
  await submit(container);
  const { data } = mockChem.calcularTermoquimica.mock.calls[0][0];
  expect(data.reagentes).toHaveLength(1);
  expect(data.produtos).toHaveLength(1);
});

test('subtipo do histórico inválido mantém o cálculo padrão', () => {
  const { container } = renderPage(<Termoquimica />, { subtype: 'xyz' });
  expect(selectWith(container, 'calor-sensivel')).toHaveValue('calor-sensivel');
});
