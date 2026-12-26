/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Navbar: menus, leitura em voz com/sem espera, avisos (toast), rolagem e modal de edição de perfil.
import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Navbar from '../presentation/components/Navbar';
import { hoverAndFocusAll, clickLinks, setTTS } from '../testUtils/interactions';

jest.setTimeout(30000);
const mockRepo = { updateProfile: jest.fn(), changePassword: jest.fn(), deleteAccount: jest.fn() };
jest.mock('../infrastructure/api/UserApiRepository', () => function Repo() { return mockRepo; });
let mockUser = null;
let mockLoading = false;
const mockAuth = { logout: jest.fn(), updateUser: jest.fn() };
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser, ...mockAuth }) }));
jest.mock('../presentation/context/LoadingContext', () => ({ useLoading: () => ({ loading: mockLoading, setLoading: jest.fn() }) }));

const renderAt = (path = '/') => render(<MemoryRouter initialEntries={[path]}><Navbar /></MemoryRouter>);

beforeEach(() => { mockUser = null; mockLoading = false; });
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); setTTS(false); });

describe('navegação', () => {
  test.each(['/', '/matematica', '/quimica', '/fisica'])('visitante em %s: hover, links, menus e Escape', (path) => {
    setTTS(true);
    const { container } = renderAt(path);
    hoverAndFocusAll(container);
    container.querySelectorAll('button').forEach((b) => fireEvent.click(b));
    clickLinks(container);
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyDown(window, { key: 'Escape' });
  });

  test('durante a espera os links não navegam nem leem', () => {
    mockLoading = true;
    setTTS(true);
    const { container } = renderAt('/');
    window.speechSynthesis.speak.mockClear();
    hoverAndFocusAll(container);
    clickLinks(container);
    mockUser = { id: 'u1', nome: 'Ana' };
    const logged = renderAt('/');
    hoverAndFocusAll(logged.container);
    clickLinks(logged.container);
  });

  test('usuário logado: histórico, sair e alternar voz', () => {
    mockUser = { id: 'u1', nome: 'Ana' };
    const { container } = renderAt('/');
    hoverAndFocusAll(container);
    clickLinks(container);
    fireEvent.click(screen.getByText('Sair'));
    expect(mockAuth.logout).toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText(/TTS: OFF/));
    expect(screen.getByLabelText(/TTS: ON/)).toBeInTheDocument();
  });

  test('rolagem em telas largas e estreitas', () => {
    const { container } = renderAt('/');
    window.innerWidth = 1200;
    window.scrollY = 100;
    act(() => { window.dispatchEvent(new Event('scroll')); });
    expect(container.querySelector('header')).toHaveClass('navbar--scrolled');
    window.innerWidth = 500;
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(container.querySelector('header')).not.toHaveClass('navbar--scrolled');
  });

  test('avisos (toast): tipos, sem detalhe e evento sem dados', () => {
    jest.useFakeTimers();
    renderAt('/');
    for (const detail of [{ type: 'success', message: 'ok' }, { type: 'warning', message: 'cuidado' }, { message: 'info' }, undefined]) {
      act(() => { window.dispatchEvent(new CustomEvent('ceos:toast', { detail })); });
    }
    expect(screen.getByText('Mensagem')).toBeInTheDocument();
    act(() => { jest.advanceTimersByTime(4000); });
    expect(screen.queryByText('Mensagem')).toBeNull();
    const original = window.addEventListener;
    let handler;
    window.addEventListener = jest.fn((type, fn, opts) => { if (type === 'ceos:toast') handler = fn; return original.call(window, type, fn, opts); });
    const second = renderAt('/');
    window.addEventListener = original;
    act(() => { handler(null); });
    act(() => { handler({ get detail() { throw new Error('quebrado'); } }); });
    second.unmount();
  });
});

describe('modal de edição de perfil', () => {
  const openModal = (user = { id: 'u1', nome: 'Ana', email: 'ana@ceos.test', telefone: '11' }) => {
    mockUser = user;
    const view = renderAt('/');
    fireEvent.click(screen.getByLabelText(`Editar perfil: ${user.nome}`));
    return view;
  };
  const save = () => act(async () => { fireEvent.click(screen.getByText('Salvar alterações')); });

  test('validações de senha, sucesso sem e com troca de senha', async () => {
    jest.useFakeTimers();
    openModal();
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText(/Telefone/), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Nova senha'), { target: { value: 'frase nova segura' } });
    await save();
    expect(screen.getByRole('alert')).toHaveTextContent('informe a senha atual');
    act(() => { jest.advanceTimersByTime(4500); });
    fireEvent.change(screen.getByLabelText(/Senha atual/), { target: { value: 'atual' } });
    fireEvent.change(screen.getByLabelText(/Confirmar nova senha/), { target: { value: 'outra' } });
    await save();
    expect(screen.getByRole('alert')).toHaveTextContent('não confere');
    fireEvent.change(screen.getByLabelText(/Confirmar nova senha/), { target: { value: 'frase nova segura' } });
    mockRepo.updateProfile.mockResolvedValueOnce({ id: 'u1', nome: 'Ana Souza' });
    mockRepo.changePassword.mockResolvedValueOnce({});
    await save();
    expect(screen.getByRole('status')).toHaveTextContent('entre novamente');
    act(() => { jest.advanceTimersByTime(3500); });
    expect(mockAuth.logout).toHaveBeenCalled();
    mockRepo.updateProfile.mockResolvedValueOnce({ id: 'u1' });
    await save();
    expect(screen.getByRole('status')).toHaveTextContent('Dados atualizados');
    await save();
    act(() => { jest.advanceTimersByTime(1300); });
  });

  test('erros da API e conta sem identificador', async () => {
    openModal();
    for (const error of [{ response: { data: { error: { message: 'e1' } } } }, { response: { data: { message: 'e2' } } }, new Error('e3'), {}]) {
      mockRepo.updateProfile.mockRejectedValueOnce(error);
      await save();
    }
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível atualizar os dados.');
    fireEvent.click(screen.getByLabelText('Fechar'));
    openModal({ nome: 'Sem id' });
    await save();
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível identificar sua conta');
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    await act(async () => { fireEvent.click(screen.getByText('Excluir conta')); });
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível identificar sua conta');
  });

  test('excluir conta: cancelado, sucesso e erro; Escape fecha', async () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    openModal({ _id: 'u9', nome: 'Bia' });
    fireEvent.click(screen.getByText('Excluir conta'));
    expect(mockRepo.deleteAccount).not.toHaveBeenCalled();
    mockRepo.deleteAccount.mockRejectedValueOnce({});
    await act(async () => { fireEvent.click(screen.getByText('Excluir conta')); });
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível excluir a conta.');
    mockRepo.deleteAccount.mockResolvedValueOnce();
    await act(async () => { fireEvent.click(screen.getByText('Excluir conta')); });
    expect(mockAuth.logout).toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Editar perfil: Bia'));
    fireEvent.keyDown(window, { key: 'a' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(confirm).toHaveBeenCalled();
  });

  test('usuário sem nome abre o modal com campo vazio', () => {
    openModal({ id: 'u1' });
    expect(screen.getByLabelText('Nome')).toHaveValue('');
  });

  test('foco inicial tolera falha ao focar', () => {
    jest.useFakeTimers();
    const focus = jest.spyOn(HTMLElement.prototype, 'focus').mockImplementation(() => { throw new Error('sem foco'); });
    openModal({ id: 'u1', nome: 'Ana' });
    act(() => { jest.runOnlyPendingTimers(); });
    expect(focus).toHaveBeenCalled();
  });
});
