/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Login, cadastro e contextos de sessão/favoritos: estados de espera, erros e respostas atrasadas.
import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import apiClient from '../infrastructure/api/apiClient';
import * as favoritesClient from '../infrastructure/api/favoritesClient';
import { AuthProvider, useAuth } from '../presentation/context/AuthContext';
import { FavoritesProvider, useFavorites } from '../presentation/context/FavoritesContext';
import { LoadingProvider } from '../presentation/context/LoadingContext';
import Login from '../presentation/pages/Login';
import Register from '../presentation/pages/Register';
import { hoverAndFocusAll, setTTS } from '../testUtils/interactions';

jest.mock('../infrastructure/api/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), delete: jest.fn(), patch: jest.fn() } }));
jest.mock('../infrastructure/api/favoritesClient', () => ({ listFavorites: jest.fn(), addFavorite: jest.fn(), removeFavorite: jest.fn() }));

const deferred = () => { let resolve; let reject; const promise = new Promise((res, rej) => { resolve = res; reject = rej; }); return { promise, resolve, reject }; };

afterEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  setTTS(false);
});

function renderAuthPages(entry = '/login') {
  apiClient.get.mockRejectedValue(new Error('anônimo'));
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthProvider>
        <LoadingProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<p>Início</p>} />
            <Route path="/forgot-password" element={<p>Recuperar</p>} />
          </Routes>
        </LoadingProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Login', () => {
  test('voz ligada, hover durante a espera e login com sucesso', async () => {
    setTTS(true);
    const pending = deferred();
    apiClient.post.mockReturnValueOnce(pending.promise);
    const { container } = renderAuthPages();
    hoverAndFocusAll(container);
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'ana@ceos.test' } });
    fireEvent.change(container.querySelector('input[type="password"]'), { target: { value: 'frase segura' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    hoverAndFocusAll(container);
    fireEvent.click(screen.getByText('Esqueci minha senha'));
    fireEvent.click(screen.getByText(/Cadastre-se/));
    expect(screen.queryByText('Recuperar')).toBeNull();
    await act(async () => pending.resolve({ data: { data: { user: { id: 'u1', nome: 'Ana' } } } }));
    expect(await screen.findByText('Início')).toBeInTheDocument();
  });

  test('erro sem mensagem usa texto padrão e "Esqueci minha senha" navega', async () => {
    apiClient.post.mockRejectedValueOnce(new Error(''));
    renderAuthPages();
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Erro ao fazer login.')).toBeInTheDocument();
    hoverAndFocusAll();
    fireEvent.click(screen.getByText('Esqueci minha senha'));
    expect(await screen.findByText('Recuperar')).toBeInTheDocument();
  });
});

describe('Register', () => {
  const fill = (values) => {
    for (const [label, value] of Object.entries(values)) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  };
  const valid = { 'Nome *': 'Ana Souza', 'E-mail *': 'ana@ceos.test', 'Senha *': 'frase bem segura', 'Confirmar senha *': 'frase bem segura' };

  test('voz ligada, hover em espera, envio repetido ignorado e erro de campo da API', async () => {
    setTTS(true);
    const pending = deferred();
    apiClient.post.mockReturnValueOnce(pending.promise);
    const { container } = renderAuthPages('/register');
    hoverAndFocusAll(container);
    fill({ ...valid, 'Telefone (opcional)': '(11) 91234-5678' });
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    hoverAndFocusAll(container);
    fireEvent.submit(container.querySelector('form'));
    fireEvent.click(screen.getByText(/Já tem conta/));
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    await act(async () => pending.reject(Object.assign(new Error('Senhas diferentes'), { response: { data: { error: { field: 'confirmaSenha' } } } })));
    expect(await screen.findByText('Senhas diferentes')).toBeInTheDocument();
    fill({ 'Confirmar senha *': 'frase bem segura!' });
    expect(screen.queryByText('Senhas diferentes')).toBeNull();
  });

  test('erros locais em nome/telefone e erro geral sem mensagem', async () => {
    renderAuthPages('/register');
    fill({ 'Nome *': 'A', 'Telefone (opcional)': 'abc' });
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText(/pelo menos/)).toBeInTheDocument();
    fill({ 'Nome *': 'Ana Souza' });
    fill(valid);
    fill({ 'Telefone (opcional)': '' });
    apiClient.post.mockRejectedValueOnce(new Error(''));
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText('Não foi possível criar a conta. Tente novamente.')).toBeInTheDocument();
  });
});

describe('AuthContext', () => {
  const Probe = () => {
    const { user, login, updateUser, logout } = useAuth();
    return (
      <div>
        <p data-testid="user">{user ? `${user.nome}:${(user.historico || []).length}` : 'ninguém'}</p>
        <button onClick={() => login({ id: 'u2', nome: 'Bia' })}>login</button>
        <button onClick={() => updateUser({ id: 'u2', nome: 'Beatriz' })}>update</button>
        <button onClick={() => logout()}>logout</button>
      </div>
    );
  };

  test('restaura sessão, ignora resposta antiga, atualiza histórico e encerra sessão', async () => {
    const me = deferred();
    apiClient.get.mockReturnValueOnce(me.promise);
    render(<AuthProvider><Probe /></AuthProvider>);
    act(() => { window.dispatchEvent(new CustomEvent('ceos:historicoUpdated', { detail: [1] })); });
    expect(screen.getByTestId('user')).toHaveTextContent('ninguém');
    fireEvent.click(screen.getByText('login'));
    await act(async () => me.resolve({ data: { data: { id: 'u1', nome: 'Ana' } } }));
    expect(screen.getByTestId('user')).toHaveTextContent('Bia:0');
    act(() => { window.dispatchEvent(new CustomEvent('ceos:historicoUpdated', { detail: [1, 2] })); });
    expect(screen.getByTestId('user')).toHaveTextContent('Bia:2');
    act(() => { window.dispatchEvent(new CustomEvent('ceos:historicoUpdated', { detail: 'x' })); });
    expect(screen.getByTestId('user')).toHaveTextContent('Bia:0');
    fireEvent.click(screen.getByText('update'));
    expect(screen.getByTestId('user')).toHaveTextContent('Beatriz');
    const location = window.location;
    delete window.location;
    window.location = { href: '' };
    apiClient.post.mockRejectedValueOnce(new Error('offline'));
    await act(async () => { fireEvent.click(screen.getByText('logout')); });
    expect(window.location.href).toBe('/login');
    expect(screen.getByTestId('user')).toHaveTextContent('ninguém');
    window.location = location;
  });

  test('falha atrasada após login não derruba a nova sessão; desmontar ignora respostas', async () => {
    const me = deferred();
    apiClient.get.mockReturnValueOnce(me.promise);
    render(<AuthProvider><Probe /></AuthProvider>);
    fireEvent.click(screen.getByText('login'));
    await act(async () => me.reject(new Error('expirada')));
    expect(screen.getByTestId('user')).toHaveTextContent('Bia');
    const late = deferred();
    apiClient.get.mockReturnValueOnce(late.promise);
    const { unmount } = render(<AuthProvider><span /></AuthProvider>);
    unmount();
    await act(async () => late.resolve({ data: { data: { id: 'x' } } }));
    const lateFail = deferred();
    apiClient.get.mockReturnValueOnce(lateFail.promise);
    const second = render(<AuthProvider><span /></AuthProvider>);
    second.unmount();
    await act(async () => lateFail.reject(new Error('x')));
  });
});

describe('FavoritesContext', () => {
  let ctx;
  const Probe = () => { ctx = useFavorites(); return <p data-testid="fav">{ctx.favorites.map((f) => f.id).join(',')}|{ctx.error}|{String(ctx.loading)}</p>; };
  const withUser = (user) => {
    apiClient.get.mockResolvedValue({ data: { data: user } });
    return render(<AuthProvider><FavoritesProvider><Probe /></FavoritesProvider></AuthProvider>);
  };

  test('contexto padrão sem provedor', async () => {
    render(<Probe />);
    await expect(ctx.refreshFavorites()).resolves.toEqual([]);
    expect(ctx.isFavorited()).toBe(false);
    expect(ctx.getFavorite()).toBeNull();
    await expect(ctx.toggleFavorite({})).resolves.toEqual({ favorited: false });
    await expect(ctx.removeFavoriteById('x')).resolves.toEqual({ removed: false });
  });

  test('visitante não carrega e não favorita', async () => {
    apiClient.get.mockRejectedValue(new Error('anônimo'));
    render(<AuthProvider><FavoritesProvider><Probe /></FavoritesProvider></AuthProvider>);
    await act(async () => {});
    await expect(ctx.refreshFavorites()).resolves.toEqual([]);
    await expect(ctx.toggleFavorite({ resourceId: 'a' })).resolves.toEqual({ requiresAuth: true, favorited: false });
    expect(favoritesClient.listFavorites).not.toHaveBeenCalled();
  });

  test('carrega, alterna, remove e trata erros (usuário com _id)', async () => {
    favoritesClient.listFavorites.mockResolvedValue([{ id: 'f1', resourceId: 'a', resourceType: 'calculation' }]);
    withUser({ _id: 'u1' });
    await waitFor(() => expect(screen.getByTestId('fav')).toHaveTextContent('f1|'));
    expect(ctx.getFavorite('a')).toMatchObject({ id: 'f1' });
    expect(ctx.getFavorite('')).toBeNull();
    expect(ctx.isFavorited('a', 'custom-function')).toBe(false);

    favoritesClient.addFavorite.mockResolvedValueOnce({ id: 'f9', resourceId: 'z' });
    await act(async () => { await ctx.toggleFavorite({ resourceId: 'z' }); });
    favoritesClient.removeFavorite.mockResolvedValueOnce();
    await act(async () => { await ctx.toggleFavorite({ resourceId: 'z' }); });
    favoritesClient.removeFavorite.mockRejectedValueOnce({ response: { status: 404 } });
    await act(async () => { expect(await ctx.toggleFavorite({ resourceId: 'a', resourceType: 'calculation' })).toEqual({ favorited: false }); });

    favoritesClient.addFavorite.mockResolvedValueOnce({ id: 'f2', resourceId: 'b' });
    await act(async () => { await ctx.toggleFavorite({ resourceId: 'b' }); });
    favoritesClient.removeFavorite.mockRejectedValueOnce({ response: { data: { message: 'remoção falhou' } } });
    await act(async () => { expect(await ctx.toggleFavorite({ resourceId: 'b' })).toEqual({ favorited: true, error: 'remoção falhou' }); });
    favoritesClient.removeFavorite.mockResolvedValueOnce();
    await act(async () => { expect(await ctx.toggleFavorite({ resourceId: 'b' })).toEqual({ favorited: false }); });

    favoritesClient.addFavorite.mockRejectedValueOnce({ response: { data: { error: { code: 'DUPLICATE_FAVORITE' } } } });
    await act(async () => { expect(await ctx.toggleFavorite({ resourceId: 'c' })).toEqual({ favorited: true, synced: true }); });
    favoritesClient.addFavorite.mockRejectedValueOnce({ response: { status: 409 } });
    await act(async () => { await ctx.toggleFavorite({ resourceId: 'c' }); });
    favoritesClient.addFavorite.mockRejectedValueOnce({});
    await act(async () => { expect(await ctx.toggleFavorite({ resourceId: 'c' })).toEqual({ favorited: false, error: 'Não foi possível salvar o favorito.' }); });

    await act(async () => { expect(await ctx.removeFavoriteById()).toEqual({ removed: false }); });
    favoritesClient.removeFavorite.mockResolvedValueOnce();
    await act(async () => { expect(await ctx.removeFavoriteById('f1')).toEqual({ removed: true }); });
    favoritesClient.removeFavorite.mockRejectedValueOnce(new Error('sem rede'));
    await act(async () => { expect(await ctx.removeFavoriteById('f1')).toEqual({ removed: false, error: 'sem rede' }); });

    favoritesClient.listFavorites.mockRejectedValueOnce({ response: { data: { error: { message: 'lista falhou' } } } });
    await act(async () => { await ctx.refreshFavorites(); });
    expect(screen.getByTestId('fav')).toHaveTextContent('lista falhou');
  });

  test('respostas antigas de carregamento são descartadas', async () => {
    const first = deferred();
    const second = deferred();
    favoritesClient.listFavorites.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    withUser({ id: 'u1' });
    await waitFor(() => expect(favoritesClient.listFavorites).toHaveBeenCalledTimes(1));
    let p;
    act(() => { p = ctx.refreshFavorites(); });
    await act(async () => first.resolve([{ id: 'velho' }]));
    await act(async () => second.resolve([{ id: 'novo' }]));
    await act(async () => p);
    expect(screen.getByTestId('fav')).toHaveTextContent('novo');
    const third = deferred();
    const fourth = deferred();
    favoritesClient.listFavorites.mockReturnValueOnce(third.promise).mockReturnValueOnce(fourth.promise);
    let a;
    let b;
    act(() => { a = ctx.refreshFavorites(); b = ctx.refreshFavorites(); });
    await act(async () => third.reject(new Error('velho')));
    await act(async () => fourth.resolve([]));
    await expect(a).resolves.toEqual([]);
    await b;
  });
});
