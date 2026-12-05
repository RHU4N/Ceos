// Regressões dos problemas da homologação pré-banca de 04/12/2026 (P2-1, P2-2, P2-4, P2-5) e das melhorias
// de entrada nas calculadoras (lista com ponto e vírgula, campos por tipo, exemplo de matrizes).
import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Estatistica from '../presentation/pages/Estatistica';
import Dinamica from '../presentation/pages/Dinamica';
import Energia from '../presentation/pages/Energia';
import Matrizes from '../presentation/pages/Matrizes';
import ExplanationCard from '../presentation/components/ExplanationCard';
import { LoadingProvider } from '../presentation/context/LoadingContext';
import MathApiRepository from '../infrastructure/api/MathApiRepository';
import PhysicsApiRepository from '../infrastructure/api/PhysicsApiRepository';
import { parseNumberList } from '../domain/numberList';
import { historyTitle, historyValues } from '../domain/historyLabel';

jest.mock('../presentation/context/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

jest.mock('../presentation/context/FavoritesContext', () => ({
  useFavorites: () => ({ favorites: [], isFavorited: () => false, toggleFavorite: jest.fn() }),
}));

jest.mock('../infrastructure/api/historicoClient', () => ({
  saveHistorico: jest.fn().mockResolvedValue([]),
}));

const renderPage = (ui) => render(<MemoryRouter><LoadingProvider>{ui}</LoadingProvider></MemoryRouter>);

afterEach(() => jest.restoreAllMocks());

describe('lista de números (Estatística)', () => {
  test('vírgula separa valores; ponto e vírgula permite decimais com vírgula; itens vazios são ignorados', () => {
    expect(parseNumberList('1, 2, 3')).toEqual([1, 2, 3]);
    expect(parseNumberList('2,5; 3,5; 6')).toEqual([2.5, 3.5, 6]);
    expect(parseNumberList('1.5, -2')).toEqual([1.5, -2]);
    expect(parseNumberList('2, 4,')).toEqual([2, 4]);
    expect(parseNumberList('2, x')).toBeNull();
    expect(parseNumberList('  ')).toBeNull();
  });

  test('envia os decimais corretos e mostra o resultado com vírgula', async () => {
    const spy = jest.spyOn(MathApiRepository.prototype, 'calcularEstatistica').mockResolvedValue(4.25);
    renderPage(<Estatistica />);
    fireEvent.change(screen.getByLabelText('Números para estatística'), { target: { value: '2,5; 3,5; 6,75' } });
    fireEvent.click(screen.getByRole('button', { name: /^Calcular/ }));
    await waitFor(() => expect(spy).toHaveBeenCalledWith({ tipo: 'media', data: { numeros: [2.5, 3.5, 6.75] } }));
    expect(await screen.findByText('Resultado: 4,25')).toBeInTheDocument();
  });

  test('lista inválida mostra mensagem e não chama a API', async () => {
    const spy = jest.spyOn(MathApiRepository.prototype, 'calcularEstatistica');
    renderPage(<Estatistica />);
    fireEvent.change(screen.getByLabelText('Números para estatística'), { target: { value: '2, abc' } });
    fireEvent.click(screen.getByRole('button', { name: /^Calcular/ }));
    expect(await screen.findByText(/Informe números válidos/)).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('campos obrigatórios por tipo (P2-2)', () => {
  test('Dinâmica: campo vazio não vira 0 e a API não é chamada', async () => {
    const spy = jest.spyOn(PhysicsApiRepository.prototype, 'calcularDinamica');
    const { container } = renderPage(<Dinamica />);
    fireEvent.submit(container.querySelector('form'));
    expect(await screen.findByText('Informe massa (m, kg).')).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });

  test('Dinâmica: só os campos do tipo escolhido aparecem; g é fixo', () => {
    renderPage(<Dinamica />);
    fireEvent.change(screen.getByLabelText('Tipo'), { target: { value: 'peso' } });
    expect(screen.getAllByRole('spinbutton').map((input) => input.getAttribute('id'))).toEqual(['dinamica-m']);
    expect(screen.getByText(/g = 9,81 m\/s²/)).toBeInTheDocument();
  });

  test('Energia: potência usa trabalho e os tempos inicial e final (não a massa)', async () => {
    const spy = jest.spyOn(PhysicsApiRepository.prototype, 'calcularEnergia').mockResolvedValue('Potência = T / Δt = 100 / 4 = 25');
    renderPage(<Energia />);
    fireEvent.change(screen.getByLabelText('Tipo'), { target: { value: 'potencia' } });
    fireEvent.change(screen.getByLabelText('Trabalho (T, J)'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('Tempo inicial (s0, s)'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('Tempo final (sf, s)'), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Calcular' }));
    await waitFor(() => expect(spy).toHaveBeenCalledWith({ action: 'potencia', data: { T: 100, s0: 0, sf: 4 } }));
  });

  test('Energia: trocar o tipo limpa os valores do tipo anterior', () => {
    renderPage(<Energia />);
    fireEvent.change(screen.getByLabelText('Força (F, N)'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Tipo'), { target: { value: 'potencia' } });
    expect(screen.getByLabelText('Trabalho (T, J)')).toHaveValue(null);
  });
});

describe('Matrizes', () => {
  test('célula vazia é recusada com mensagem (não vira 0)', async () => {
    const spy = jest.spyOn(MathApiRepository.prototype, 'calcularMatriz');
    renderPage(<Matrizes />);
    fireEvent.click(screen.getByRole('button', { name: 'Calcular' }));
    expect(await screen.findByText(/Preencha todas as células/)).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });

  test('"Copiar exemplo" preenche as matrizes 2×2 do app e calcula a soma', async () => {
    const spy = jest.spyOn(MathApiRepository.prototype, 'calcularMatriz').mockResolvedValue({ matriz: [[6, 8], [10, 12]] });
    renderPage(<Matrizes />);
    fireEvent.click(screen.getByRole('button', { name: 'Copiar exemplo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Calcular' }));
    await waitFor(() => expect(spy).toHaveBeenCalledWith({ operacao: 'soma', a: [[1, 2], [3, 4]], b: [[5, 6], [7, 8]] }));
  });
});

describe('exemplos e histórico legíveis (P2-1, P2-5)', () => {
  test('o exemplo mostra vírgula decimal', () => {
    render(<ExplanationCard formula="P = m * g" exampleText="m=10, g=9.81 → 98.1 N" examplePairs={['m=10', 'g=9.81']} />);
    expect(screen.getByText('m=10, g=9,81 → 98,1 N')).toBeInTheDocument();
    expect(screen.getByText('m=10; g=9,81')).toBeInTheDocument();
  });

  test.each([
    ['Matematica:Funcao:funcao1', 'Função · 1º grau'],
    ['Funções: funcao1', 'Função · 1º grau'],
    ['FuncaoPersonalizada:Area do retangulo', 'Função personalizada · Area do retangulo'],
    ['Fisica:Termologia:PontoDeOrvalho', 'Ponto de orvalho'],
    ['MatematicaFinanceira:juros-simples', 'Matemática financeira · Juros simples'],
    ['Quimica:Termoquimica:calor-sensivel', 'Termoquímica · Calor sensível'],
    ['Matrizes: soma', 'Matrizes · Soma'],
  ])('tipo %s → %s', (tipo, esperado) => {
    expect(historyTitle(tipo)).toBe(esperado);
  });

  test('valores sem o id interno e com vírgula decimal', () => {
    expect(historyValues('id=6b134cc569412f53ebba4174, b=2, h=3')).toBe('b=2; h=3');
    expect(historyValues('m=100, c=4.18')).toBe('m=100; c=4,18');
    expect(historyValues('1,2,3')).toBe('1,2,3');
  });
});
