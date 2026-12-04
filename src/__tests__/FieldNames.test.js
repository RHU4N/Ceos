import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Cinetica from '../presentation/pages/Cinetica';
import Dinamica from '../presentation/pages/Dinamica';
import Energia from '../presentation/pages/Energia';
import Concentracao from '../presentation/pages/Concentracao';
import MatematicaFinanceira from '../presentation/pages/MatematicaFinanceira';
import FavoriteButton from '../presentation/components/FavoriteButton';
import { LoadingProvider } from '../presentation/context/LoadingContext';

jest.mock('../presentation/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1', nome: 'Tester' } }),
}));

jest.mock('../presentation/context/FavoritesContext', () => ({
  useFavorites: () => ({ favorites: [], isFavorited: () => false, toggleFavorite: jest.fn() }),
}));

jest.mock('../infrastructure/api/historicoClient', () => ({
  saveHistorico: jest.fn().mockResolvedValue([]),
}));

const renderPage = (ui) => render(<MemoryRouter><LoadingProvider>{ui}</LoadingProvider></MemoryRouter>);

// Campos numéricos que só tinham placeholder: o nome acessível agora descreve a grandeza.
describe('nomes acessíveis dos campos das calculadoras', () => {
  test.each([
    ['Cinemática', Cinetica, ['s0: posição inicial (m)', 'v0: velocidade inicial (m/s)', 'a / raio / ângulo: aceleração, raio ou ângulo']],
    ['Dinâmica', Dinamica, ['massa (kg)', 'μ: coeficiente de atrito', 'g: aceleração da gravidade (m/s²)']],
    ['Energia', Energia, ['massa (kg)', 'velocidade (m/s)']],
    ['Concentração', Concentracao, ['moles do soluto (mol)', 'volume da solução (L)']],
    ['Matemática financeira', MatematicaFinanceira, ['p: porcentagem', 'v: valor']],
  ])('%s', (_, Page, labels) => {
    renderPage(<Page />);
    for (const label of labels) expect(screen.getByRole('spinbutton', { name: label })).toBeInTheDocument();
    for (const input of screen.queryAllByRole('spinbutton')) expect(input).toHaveAccessibleName();
  });

  test('Favoritar inclui o nome do item, para distinguir os botões do catálogo', () => {
    renderPage(<><FavoriteButton resourceId="a" nome="Função" /><FavoriteButton resourceId="b" nome="Matrizes" /></>);
    expect(screen.getByRole('button', { name: 'Favoritar: Função' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Favoritar: Matrizes' })).toBeInTheDocument();
  });
});
