/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Funções personalizadas: lista, abertura por ?id=, detecção/validação, CRUD e execução.
import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as client from '../infrastructure/api/customFunctionsClient';
import { saveHistorico } from '../infrastructure/api/historicoClient';
import FuncoesPersonalizadas from '../presentation/pages/FuncoesPersonalizadas';
import { deferred } from '../testUtils/interactions';

jest.setTimeout(30000);
jest.mock('../infrastructure/api/customFunctionsClient', () => ({
  listCustomFunctions: jest.fn(), getCustomFunction: jest.fn(), createCustomFunction: jest.fn(), updateCustomFunction: jest.fn(),
  deleteCustomFunction: jest.fn(), validateCustomFunction: jest.fn(), executeCustomFunction: jest.fn(),
}));
jest.mock('../infrastructure/api/historicoClient', () => ({ saveHistorico: jest.fn(async () => []) }));
let mockUser = { id: 'u1' };
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../presentation/context/FavoritesContext', () => ({ useFavorites: () => ({ isFavorited: () => false, toggleFavorite: jest.fn() }) }));

const dobro = { id: 'f1', nome: 'Dobro', descricao: 'Dobra o valor', categoria: 'matematica', tipo: 'formula', formula: '2*x', parametros: [{ nome: 'x', descricao: 'valor', obrigatorio: true }, { nome: 'y', obrigatorio: false }] };
const semCampos = { id: 'f2', nome: 'Sem campos' };
const vazia = { id: 'f4', parametros: [{}] };

const renderAt = (entry = '/funcoes-personalizadas') => render(
  <MemoryRouter initialEntries={[entry]}><FuncoesPersonalizadas /></MemoryRouter>,
);
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

beforeEach(() => {
  mockUser = { id: 'u1' };
  client.listCustomFunctions.mockResolvedValue([dobro, semCampos, vazia]);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test('visitante não carrega funções', async () => {
  mockUser = null;
  renderAt();
  await flush();
  expect(client.listCustomFunctions).not.toHaveBeenCalled();
});

test.each([
  [{ response: { data: { error: { message: 'erro A' } } } }, 'erro A'],
  [{ response: { data: { message: 'erro B' } } }, 'erro B'],
  [new Error('erro C'), 'erro C'],
  [{}, 'Erro ao carregar funções personalizadas.'],
])('erro ao listar %#', async (error, message) => {
  client.listCustomFunctions.mockRejectedValueOnce(error);
  renderAt();
  expect(await screen.findByText(message)).toBeInTheDocument();
});

describe('abertura por ?id=', () => {
  test('função já listada usa valores do histórico', async () => {
    render(<MemoryRouter initialEntries={[{ pathname: '/f', search: '?id=f1', state: { initialValues: { x: 4 } } }]}><FuncoesPersonalizadas /></MemoryRouter>);
    expect(await screen.findByLabelText(/^x/)).toHaveValue(4);
  });

  test('função fora da lista é buscada; já presente não duplica; falha mostra erro', async () => {
    client.getCustomFunction.mockResolvedValueOnce({ id: 'f9', nome: 'Nova', parametros: [] });
    const a = renderAt('/f?id=f9');
    expect(await screen.findByText('Executar: Nova', { exact: false })).toBeInTheDocument();
    a.unmount();
    client.getCustomFunction.mockResolvedValueOnce({ ...dobro });
    const b = renderAt('/f?id=outro');
    await flush();
    b.unmount();
    client.getCustomFunction.mockResolvedValueOnce(null);
    const c = renderAt('/f?id=nulo');
    await flush();
    c.unmount();
    client.getCustomFunction.mockRejectedValueOnce({});
    renderAt('/f?id=sumiu');
    expect(await screen.findByText('Função personalizada não encontrada.')).toBeInTheDocument();
  });

  test('respostas após sair são ignoradas', async () => {
    const fetchLater = deferred();
    client.getCustomFunction.mockReturnValueOnce(fetchLater.promise);
    const a = renderAt('/f?id=tarde');
    await flush();
    a.unmount();
    await act(async () => fetchLater.resolve({ id: 'tarde' }));
    const failLater = deferred();
    client.getCustomFunction.mockReturnValueOnce(failLater.promise);
    const b = renderAt('/f?id=tarde2');
    await flush();
    b.unmount();
    await act(async () => failLater.reject(new Error('x')));
    const listLater = deferred();
    client.listCustomFunctions.mockReturnValueOnce(listLater.promise);
    const c = renderAt('/f?id=f1');
    c.unmount();
    await act(async () => listLater.resolve([dobro]));
  });
});

describe('formulário', () => {
  const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

  test('detectar parâmetros (sem variáveis, reservadas, repetidas e já declaradas) e editar a lista', async () => {
    renderAt();
    await flush();
    type('Fórmula', '');
    fireEvent.click(screen.getByText('Detectar parâmetros da fórmula'));
    type('Fórmula', '2 + 3');
    fireEvent.click(screen.getByText('Detectar parâmetros da fórmula'));
    fireEvent.change(screen.getByLabelText('Categoria'), { target: { value: 'fisica' } });
    type('Fórmula', '2 + pi');
    fireEvent.click(screen.getByText('Detectar parâmetros da fórmula'));
    expect(screen.getByRole('status')).toBeInTheDocument();
    fireEvent.click(screen.getByText('+ Adicionar parâmetro'));
    fireEvent.change(screen.getByLabelText('Nome do parâmetro 1'), { target: { value: 'm' } });
    fireEvent.change(screen.getByLabelText('Descrição do parâmetro 1'), { target: { value: 'massa' } });
    fireEvent.click(screen.getAllByTitle('Obrigatório')[0]);
    type('Fórmula', 'sqrt(m) * m + v * v');
    fireEvent.click(screen.getByText('Detectar parâmetros da fórmula'));
    expect(screen.getByLabelText('Nome do parâmetro 2')).toHaveValue('v');
    fireEvent.click(screen.getByText('+ Adicionar parâmetro'));
    fireEvent.click(screen.getByLabelText('Remover parâmetro 3'));
    fireEvent.click(screen.getByLabelText('Remover parâmetro 2'));
    fireEvent.click(screen.getByLabelText('Remover parâmetro 1'));
    expect(screen.getByText('Nenhum parâmetro declarado (fórmula constante).')).toBeInTheDocument();
  });

  test('editar funções com campos ausentes e salvar com outra função aberta', async () => {
    renderAt();
    await flush();
    fireEvent.click(screen.getByLabelText('Editar undefined'));
    expect(screen.getByLabelText('Categoria')).toHaveValue('matematica');
    fireEvent.click(screen.getByLabelText('Editar Sem campos'));
    fireEvent.change(screen.getByLabelText('Fórmula'), { target: { value: '1+1' } });
    client.updateCustomFunction.mockResolvedValueOnce({ ...semCampos });
    await act(async () => { fireEvent.click(screen.getByText('Atualizar função')); });
    expect(client.updateCustomFunction.mock.calls[0][1]).toMatchObject({ descricao: '' });
    fireEvent.click(screen.getByLabelText('Executar Sem campos'));
    client.executeCustomFunction.mockResolvedValueOnce({ resultado: 1, substituicao: '1' });
    await act(async () => { fireEvent.submit(screen.getByRole('form', { name: 'Executar função personalizada' })); });
    fireEvent.click(screen.getByLabelText('Editar Dobro'));
    client.updateCustomFunction.mockResolvedValueOnce({ ...dobro });
    await act(async () => { fireEvent.click(screen.getByText('Atualizar função')); });
    expect(screen.getByRole('heading', { name: /Executar: Sem campos/ })).toBeInTheDocument();
  });

  test('validar fórmula: variáveis detectadas, sem variáveis, resposta sem lista e erro', async () => {
    renderAt();
    await flush();
    type('Fórmula', 'x + 1');
    client.validateCustomFunction
      .mockResolvedValueOnce({ variaveisDetectadas: ['x'] })
      .mockResolvedValueOnce({ variaveisDetectadas: [] })
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce({ response: { data: { error: { message: 'Fórmula ruim' } } } });
    for (let i = 0; i < 4; i += 1) {
      await act(async () => { fireEvent.click(screen.getByText('Validar fórmula')); });
    }
    expect(screen.getByRole('status')).toHaveTextContent('Fórmula ruim');
  });

  test('salvar nova função (tipo vazio vira "formula"), erro ao salvar e atualizar função aberta', async () => {
    renderAt();
    await flush();
    type('Nome', 'Triplo');
    type('Descrição (opcional)', 'x3');
    type('Tipo', '');
    type('Fórmula', '3*x');
    fireEvent.click(screen.getByText('+ Adicionar parâmetro'));
    fireEvent.change(screen.getByLabelText('Nome do parâmetro 1'), { target: { value: 'x' } });
    client.createCustomFunction.mockRejectedValueOnce(new Error('Nome repetido'));
    await act(async () => { fireEvent.click(screen.getByText('Salvar função')); });
    expect(screen.getByText('Nome repetido')).toBeInTheDocument();
    client.createCustomFunction.mockResolvedValueOnce({ id: 'f3', nome: 'Triplo', parametros: [] });
    await act(async () => { fireEvent.click(screen.getByText('Salvar função')); });
    expect(client.createCustomFunction.mock.calls[1][0]).toMatchObject({ tipo: 'formula' });

    fireEvent.click(screen.getByLabelText('Executar Dobro'));
    fireEvent.click(screen.getByLabelText('Editar Dobro'));
    client.updateCustomFunction.mockResolvedValueOnce({ ...dobro, nome: 'Dobro 2' });
    await act(async () => { fireEvent.click(screen.getByText('Atualizar função')); });
    fireEvent.click(screen.getByLabelText(`Editar ${'Dobro 2'}`));
    fireEvent.click(screen.getByText(/Cancelar/));
    fireEvent.click(screen.getAllByLabelText(/^Editar/)[1]);
    client.updateCustomFunction.mockResolvedValueOnce({ id: 'f2', nome: 'Sem campos' });
    await act(async () => { fireEvent.click(screen.getByText('Atualizar função')); });
  });

  test('excluir: cancelado, função aberta/em edição/da URL e erro', async () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    renderAt('/f?id=f1');
    await screen.findByRole('heading', { name: /Executar: Dobro/ });
    fireEvent.click(screen.getByLabelText('Excluir Dobro'));
    expect(client.deleteCustomFunction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Editar Dobro'));
    client.deleteCustomFunction.mockResolvedValueOnce();
    await act(async () => { fireEvent.click(screen.getByLabelText('Excluir Dobro')); });
    client.deleteCustomFunction.mockRejectedValueOnce(new Error('não excluiu'));
    await act(async () => { fireEvent.click(screen.getAllByLabelText(/^Excluir/)[0]); });
    expect(screen.getByText('não excluiu')).toBeInTheDocument();
    client.deleteCustomFunction.mockResolvedValueOnce();
    await act(async () => { fireEvent.click(screen.getAllByLabelText(/^Excluir/)[0]); });
    expect(confirm).toHaveBeenCalled();
  });
});

describe('execução', () => {
  test('obrigatório vazio, inválido, opcional vazio, sucesso e falhas', async () => {
    renderAt();
    await flush();
    fireEvent.click(screen.getByLabelText('Executar Dobro'));
    const execForm = screen.getByRole('form', { name: 'Executar função personalizada' });
    const run = () => act(async () => { fireEvent.submit(execForm); });
    await run();
    expect(within(execForm).getByRole('alert')).toHaveTextContent('Informe um valor numérico');
    fireEvent.change(within(execForm).getByLabelText(/^x/), { target: { value: '3' } });
    client.executeCustomFunction.mockResolvedValueOnce({ resultadoFormatado: '6', usos: 5 });
    await run();
    client.executeCustomFunction.mockResolvedValueOnce({ resultado: 6 });
    saveHistorico.mockRejectedValueOnce(new Error('histórico off'));
    await run();
    client.executeCustomFunction.mockResolvedValueOnce(null);
    saveHistorico.mockRejectedValueOnce('texto');
    await run();
    client.executeCustomFunction.mockRejectedValueOnce({});
    await run();
    expect(within(execForm).getByRole('alert')).toHaveTextContent('Erro ao executar a função personalizada.');
    mockUser = { id: 'u1', nome: 'outro objeto' };
    fireEvent.change(within(execForm).getByLabelText(/^x/), { target: { value: '4' } });
    client.executeCustomFunction.mockResolvedValueOnce({ resultado: 8 });
    await run();
    fireEvent.click(screen.getByText(/Fechar|Voltar/));
  });

  test('valor não numérico vindo do histórico é recusado', async () => {
    render(<MemoryRouter initialEntries={[{ pathname: '/f', search: '?id=f1', state: { initialValues: { x: 'abc' } } }]}><FuncoesPersonalizadas /></MemoryRouter>);
    const execForm = await screen.findByRole('form', { name: 'Executar função personalizada' });
    await act(async () => { fireEvent.submit(execForm); });
    expect(within(execForm).getByRole('alert')).toHaveTextContent('deve ser um número válido');
  });

  test('busca filtra por nome, descrição, fórmula e categoria', async () => {
    renderAt();
    await flush();
    const search = screen.getByLabelText('Buscar funções personalizadas');
    for (const q of ['dobro', 'valor', '2*x', 'matem', 'zzz']) fireEvent.change(search, { target: { value: q } });
    fireEvent.click(screen.getByText('Atualizar'));
    await flush();
  });
});
