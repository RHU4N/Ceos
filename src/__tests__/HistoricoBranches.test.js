/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Histórico: carregamento (API e cache local), exportações, cópia, abertura na calculadora e remoção.
import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import * as historicoClient from '../infrastructure/api/historicoClient';
import { LoadingProvider } from '../presentation/context/LoadingContext';
import Historico from '../presentation/pages/Historico';
import { setTTS } from '../testUtils/interactions';

jest.setTimeout(30000);
jest.mock('../infrastructure/api/historicoClient', () => ({ fetchHistorico: jest.fn(), deleteHistoricoItem: jest.fn(), clearHistorico: jest.fn() }));
let mockUser = { id: 'u1' };
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));

const Destination = () => {
  const location = useLocation();
  return <p data-testid="dest">{location.pathname}{location.search}|{location.state?.subtype || ''}|{JSON.stringify(location.state?.initialValues || {})}</p>;
};

const renderPage = () => render(
  <MemoryRouter initialEntries={['/historico']}>
    <LoadingProvider>
      <Routes>
        <Route path="/historico" element={<Historico />} />
        <Route path="*" element={<Destination />} />
      </Routes>
    </LoadingProvider>
  </MemoryRouter>,
);
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

beforeEach(() => {
  mockUser = { id: 'u1' };
  localStorage.clear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { jest.restoreAllMocks(); setTTS(false); });

test('visitante vê convite para entrar', async () => {
  mockUser = null;
  renderPage();
  expect(screen.getByText(/precisa estar logado/)).toBeInTheDocument();
  expect(historicoClient.fetchHistorico).not.toHaveBeenCalled();
});

describe('carregamento', () => {
  test.each([
    ['API vazia sem cache', () => historicoClient.fetchHistorico.mockResolvedValue([]), null],
    ['API vazia com cache do mesmo usuário', () => historicoClient.fetchHistorico.mockResolvedValue(null), { id: 'u1', historico: [{ id: 'l1', tipo: 'Cache', resultado: 1 }] }],
    ['API vazia com cache de outro usuário', () => historicoClient.fetchHistorico.mockResolvedValue([]), { id: 'u2', historico: [{ id: 'x' }] }],
    ['API vazia com cache sem lista', () => historicoClient.fetchHistorico.mockResolvedValue([]), { id: 'u1' }],
    ['API vazia com cache corrompido', () => historicoClient.fetchHistorico.mockResolvedValue([]), '{quebrado'],
    ['falha com cache do mesmo usuário', () => historicoClient.fetchHistorico.mockRejectedValue(Object.assign(new Error('API fora'), { code: 'E1' })), { id: 'u1', historico: [{ id: 'l2', tipo: 'Cache 2' }] }],
    ['falha com cache de outro usuário', () => historicoClient.fetchHistorico.mockRejectedValue({}), { id: 'u2', historico: [] }],
    ['falha com cache sem lista', () => historicoClient.fetchHistorico.mockRejectedValue({}), { id: 'u1' }],
    ['falha sem cache', () => historicoClient.fetchHistorico.mockRejectedValue(new Error('sem rede')), null],
    ['falha com cache corrompido', () => historicoClient.fetchHistorico.mockRejectedValue(new Error('x')), '{quebrado'],
  ])('%s', async (_, arrange, cache) => {
    arrange();
    if (cache !== null) localStorage.setItem('ceos_user', typeof cache === 'string' ? cache : JSON.stringify(cache));
    setTTS(true);
    renderPage();
    await flush();
    expect(screen.getByRole('heading', { name: 'Histórico de operações' })).toBeInTheDocument();
  });
});

const items = [
  { _id: 'a', tipo: 'MatematicaFinanceira:juros-simples', valores: 'c=100, i=0.1, n=2, nome="x,y"', resultado: 4, data: '2026-01-01T00:00:00Z' },
  { id: 'b', tipo: 'Matematica:Funcao:funcao2', valores: 'a=1, b=, =3, c=x', resultado: [1, 2], date: '2026-01-02T00:00:00Z' },
  { _key: 'c', tipo: 'funcao1', valores: '', resultado: { raizes: [] }, createdAt: '2026-01-03T00:00:00Z' },
  { tipo: 'Analise:combinacao', valores: 'n=5', resultado: '10\n"x"', created_at: '2026-01-04T00:00:00Z' },
  { _id: 'e', resultado: 0 },
];

async function loadItems(list = items) {
  historicoClient.fetchHistorico.mockResolvedValue(list);
  const view = renderPage();
  await flush();
  return view;
}

describe('ações', () => {
  test('exportar JSON/CSV e copiar JSON (com e sem Clipboard API) e falhas', async () => {
    await loadItems();
    const exportButton = screen.getByText('Exportar');
    const open = () => { if (!screen.queryByText('Baixar JSON')) fireEvent.click(exportButton); };
    const rect = jest.spyOn(exportButton, 'getBoundingClientRect');
    rect.mockImplementationOnce(() => { throw new Error('layout'); });
    open();
    fireEvent.click(screen.getByText('Baixar JSON'));
    expect(screen.getByText('Erro ao exportar JSON')).toBeInTheDocument();
    fireEvent.click(exportButton);
    rect.mockReturnValueOnce(null);
    open();
    fireEvent.click(screen.getByText('Baixar CSV'));
    expect(screen.getByText('Erro ao exportar CSV')).toBeInTheDocument();

    URL.createObjectURL = jest.fn(() => 'blob:x');
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    open();
    fireEvent.click(screen.getByText('Baixar JSON'));
    open();
    fireEvent.click(screen.getByText('Baixar CSV'));
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);

    navigator.clipboard = { writeText: jest.fn().mockResolvedValueOnce().mockRejectedValueOnce(new Error('negado')) };
    open();
    await act(async () => { fireEvent.click(screen.getByText(/Copiar JSON/)); });
    open();
    await act(async () => { fireEvent.click(screen.getByText(/Copiar JSON/)); });
    expect(screen.getByText('Erro ao copiar para área de transferência')).toBeInTheDocument();
    navigator.clipboard = undefined;
    document.execCommand = jest.fn();
    open();
    await act(async () => { fireEvent.click(screen.getByText(/Copiar JSON/)); });
    expect(document.execCommand).toHaveBeenCalledWith('copy');
  });

  test('copiar cartões (vários tipos de id) com e sem Clipboard API e falha', async () => {
    jest.useFakeTimers();
    await loadItems();
    const copyButtons = screen.getAllByLabelText(/^Copiar valores e resultado/);
    navigator.clipboard = { writeText: jest.fn().mockResolvedValue() };
    await act(async () => { fireEvent.click(copyButtons[0]); });
    expect(screen.getByText('Copiado!')).toBeInTheDocument();
    for (const b of copyButtons.slice(1)) await act(async () => { fireEvent.click(b); });
    act(() => { jest.advanceTimersByTime(2000); });
    navigator.clipboard = undefined;
    document.execCommand = jest.fn();
    await act(async () => { fireEvent.click(copyButtons[0]); });
    document.execCommand = jest.fn(() => { throw new Error('bloqueado'); });
    await act(async () => { fireEvent.click(copyButtons[1]); });
    expect(screen.getByText('Erro ao copiar')).toBeInTheDocument();
    jest.useRealTimers();
  });

  test('remover item e limpar tudo (confirmado, cancelado e com erro)', async () => {
    const confirm = jest.spyOn(window, 'confirm');
    await loadItems();
    confirm.mockReturnValueOnce(false);
    fireEvent.click(screen.getAllByLabelText(/^Remover do histórico/)[0]);
    confirm.mockReturnValue(true);
    historicoClient.deleteHistoricoItem.mockResolvedValueOnce().mockRejectedValueOnce({}).mockRejectedValueOnce(new Error('não removeu'));
    await act(async () => { fireEvent.click(screen.getAllByLabelText(/^Remover do histórico/)[0]); });
    await act(async () => { fireEvent.click(screen.getAllByLabelText(/^Remover do histórico/)[0]); });
    expect(screen.getByText('Erro ao remover item')).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getAllByLabelText(/^Remover do histórico/)[0]); });
    expect(screen.getByText('não removeu')).toBeInTheDocument();
    confirm.mockReturnValueOnce(false);
    fireEvent.click(screen.getByText('Limpar tudo'));
    historicoClient.clearHistorico.mockRejectedValueOnce({}).mockRejectedValueOnce(new Error('não limpou')).mockResolvedValueOnce();
    await act(async () => { fireEvent.click(screen.getByText('Limpar tudo')); });
    expect(screen.getByText('Erro ao limpar histórico')).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByText('Limpar tudo')); });
    await act(async () => { fireEvent.click(screen.getByText('Limpar tudo')); });
    expect(screen.getByText('Nenhuma operação registrada ainda.')).toBeInTheDocument();
    historicoClient.fetchHistorico.mockResolvedValue(items);
    await act(async () => { fireEvent.click(screen.getByText('Atualizar')); });
  });
});

describe('abrir na calculadora', () => {
  test.each([
    ['MatematicaFinanceira:juros-simples', 'c=1', '/matematica/financeira|juros-simples'],
    ['MatematicaFinanceira', '', '/matematica/financeira|'],
    ['Matematica:Funcao:funcao2', 'a=1', '/matematica/funcao|funcao2'],
    ['Matematica:Funcao', '', '/matematica/funcao|'],
    ['Fisica:funcao', '', '/matematica/funcao|'],
    ['funcao1', '', '/matematica/funcao|'],
    ['FuncaoX:linear', '', '/matematica/funcao|linear'],
    ['Matematica:AnaliseCombinatoria:arranjo', 'n=5', '/matematica/analise-combinatoria|arranjo'],
    ['Matematica:Estatistica:media', 'numeros=1', '/matematica/estatistica|media'],
    ['Fisica:Cinetica:mru', 's0=1', '/fisica/cinetica|mru'],
    ['Fisica:Dinamica:peso', 'm=1', '/fisica/dinamica|peso'],
    ['Fisica:Energia:cinetica', 'm=1', '/fisica/energia|cinetica'],
    ['Quimica:Concentracao:molaridade', 'moles=1', '/quimica/concentracao|molaridade'],
    ['Fisica:Dinamica', '', '/fisica/dinamica|'],
    ['Analise', '', '/matematica/analise-combinatoria|'],
    ['x:analisecomb', '', '/matematica/analise-combinatoria|'],
    ['Estatistica:media', '', '/matematica/estatistica|'],
    ['Cinetica', '', '/fisica/cinetica|'],
    ['Dinamica', '', '/fisica/dinamica|'],
    ['Energia', '', '/fisica/energia|'],
    ['Termologia', '', '/fisica/termologia/ponto-de-orvalho|'],
    ['Fisica:Termologia:PontoDeOrvalho', 'T=1', '/fisica/termologia/ponto-de-orvalho|'],
    ['ponto-de-orvalho', '', '/fisica/termologia/ponto-de-orvalho|'],
    ['x:ponto-de-orvalho', '', '/fisica/termologia/ponto-de-orvalho|'],
    ['x:pontodeorvalho', '', '/fisica/termologia/ponto-de-orvalho|'],
    ['Concentracao', '', '/quimica/concentracao|'],
    ['Quimica:Estequiometria:balanceamento', '', '/quimica/estequiometria|balanceamento'],
    ['Estequiometria', '', '/quimica/estequiometria|'],
    ['Quimica:Termoquimica:calor-sensivel', '', '/quimica/termoquimica|calor-sensivel'],
    ['Termoquimica', '', '/quimica/termoquimica|'],
    ['Quimica:Solucoes:molaridade', '', '/solucoes|molaridade'],
    ['Solucoes', '', '/solucoes|'],
    ['FuncaoPersonalizada:Dobro', 'x=2,id=f1', '/funcoes-personalizadas?id=f1|'],
    ['x:funcaopersonalizada', 'x=2', '/funcoes-personalizadas|'],
  ])('%s', async (tipo, valores, expected) => {
    await loadItems([{ id: 'i', tipo, valores, resultado: 1 }]);
    fireEvent.doubleClick(screen.getByLabelText(/^Abrir calculadora/));
    expect(screen.getByTestId('dest').textContent.startsWith(expected)).toBe(true);
  });

  test('tipo desconhecido ou ausente não navega', async () => {
    await loadItems([{ id: 'i', tipo: 'Desconhecido', resultado: 1 }, { id: 'j', resultado: 2 }]);
    for (const b of screen.getAllByLabelText(/^Abrir calculadora/)) fireEvent.click(b);
    expect(screen.getByRole('heading', { name: 'Histórico de operações' })).toBeInTheDocument();
  });
});
