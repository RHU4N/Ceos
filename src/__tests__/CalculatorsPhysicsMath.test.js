/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Calculadoras de Física e Análise Combinatória com o roteiro comum.
import '@testing-library/jest-dom';
import { saveHistorico } from '../infrastructure/api/historicoClient';
import { runCalculatorScenario } from '../testUtils/calculatorHarness';
import Cinetica from '../presentation/pages/Cinetica';
import Dinamica from '../presentation/pages/Dinamica';
import Energia from '../presentation/pages/Energia';
import AnaliseComb from '../presentation/pages/AnaliseComb';

const mockPhysics = { calcularCinetica: jest.fn(), calcularDinamica: jest.fn(), calcularEnergia: jest.fn() };
const mockMath = { calcularAnaliseComb: jest.fn() };
jest.mock('../infrastructure/api/PhysicsApiRepository', () => function PhysicsRepo() { return mockPhysics; });
jest.mock('../infrastructure/api/MathApiRepository', () => function MathRepo() { return mockMath; });
jest.mock('../infrastructure/api/historicoClient', () => ({ saveHistorico: jest.fn(async () => []) }));
let mockUser = null;
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../presentation/context/FavoritesContext', () => ({ useFavorites: () => ({ isFavorited: () => false, toggleFavorite: jest.fn() }) }));

const setUser = (u) => { mockUser = u; };
afterEach(() => { jest.restoreAllMocks(); mockUser = null; });

test('Cinemática', async () => {
  await runCalculatorScenario({
    Component: Cinetica, calculate: mockPhysics.calcularCinetica, saveHistorico, setUser,
    state: { subtype: 'mru', initialValues: { s0: 1, sf: 2, t0: 3, tf: 4, v0: 5, vf: 6, v: 7, a: 8 } },
  });
  expect(saveHistorico).toHaveBeenCalled();
});

test('Dinâmica', async () => {
  await runCalculatorScenario({
    Component: Dinamica, calculate: mockPhysics.calcularDinamica, saveHistorico, setUser,
    state: { subtype: 'peso', initialValues: { m: 1, mu: 2, N: 3, a: 4, k: 5, x: 6 } },
  });
});

test('Energia', async () => {
  await runCalculatorScenario({
    Component: Energia, calculate: mockPhysics.calcularEnergia, saveHistorico, setUser,
    state: { subtype: 'cinetica', initialValues: { F: 1, d: 2, m: 3, v: 4, k: 5, x: 6, T: 7, s0: 8, sf: 9 } },
  });
});

test('Análise combinatória', async () => {
  await runCalculatorScenario({
    Component: AnaliseComb, calculate: mockMath.calcularAnaliseComb, saveHistorico, setUser,
    state: { subtype: 'combinacao', initialValues: { n: 5, k: 2 } },
  });
});
