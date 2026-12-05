// Ensaio de 05/12 (favoritos, conta nova e funções do usuário): achar e usar sem ajuda.
import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import ScrollToTop from '../presentation/components/ScrollToTop';
import Login from '../presentation/pages/Login';
import Register from '../presentation/pages/Register';
import Favoritos from '../presentation/pages/Favoritos';
import FuncoesPersonalizadas from '../presentation/pages/FuncoesPersonalizadas';
import Navbar from '../presentation/components/Navbar';
import AccountShortcuts from '../presentation/components/AccountShortcuts';
import CatalogoCalculadoras from '../presentation/pages/CatalogoCalculadoras';
import { LoadingProvider } from '../presentation/context/LoadingContext';
import apiClient from '../infrastructure/api/apiClient';

jest.mock('../infrastructure/api/apiClient', () => ({ __esModule: true, default: { post: jest.fn(), get: jest.fn() } }));
let mockUser = null;
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser, login: jest.fn(), logout: jest.fn() }) }));
jest.mock('../presentation/context/FavoritesContext', () => ({
  useFavorites: () => ({ favorites: [], loading: false, error: '', isFavorited: () => false, toggleFavorite: jest.fn(), removeFavorite: jest.fn(), refresh: jest.fn() }),
}));

afterEach(() => { jest.clearAllMocks(); mockUser = null; });

test('trocar de página volta ao topo; âncora (#planos) não', () => {
  const scroll = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  let go;
  const Nav = () => { go = useNavigate(); return null; };
  render(<MemoryRouter initialEntries={['/calculadoras']}><ScrollToTop /><Nav /></MemoryRouter>);
  scroll.mockClear();
  React.act(() => go('/favoritos'));
  expect(scroll).toHaveBeenCalledWith(0, 0);
  scroll.mockClear();
  React.act(() => go('/faq#planos'));
  expect(scroll).not.toHaveBeenCalled();
});

test('depois do cadastro, o login abre com o e-mail preenchido e confirma que a conta foi criada', async () => {
  apiClient.post.mockResolvedValue({ data: { success: true } });
  render(
    <MemoryRouter initialEntries={['/register']}>
      <LoadingProvider>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </LoadingProvider>
    </MemoryRouter>,
  );
  const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  type('Nome *', 'Ana Souza'); type('E-mail *', ' Ana@Exemplo.com '); type('Senha *', 'minha frase secreta'); type('Confirmar senha *', 'minha frase secreta');
  fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
  expect(await screen.findByText('Conta criada! Agora entre com sua senha.', {}, { timeout: 3000 })).toBeInTheDocument();
  expect(screen.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com');
});

test('login aberto direto não mostra a mensagem de conta criada', () => {
  render(<MemoryRouter initialEntries={['/login']}><LoadingProvider><Login /></LoadingProvider></MemoryRouter>);
  expect(screen.queryByText(/Conta criada!/)).not.toBeInTheDocument();
  expect(screen.getByLabelText('E-mail')).toHaveValue('');
});

test.each([
  ['Favoritos', <Favoritos />],
  ['Funções Personalizadas', <FuncoesPersonalizadas />],
])('%s sem sessão oferece Entrar e criar conta', (_, page) => {
  render(<MemoryRouter>{page}</MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
  expect(screen.getByRole('link', { name: 'criar uma conta grátis' })).toHaveAttribute('href', '/register');
});

test('menu chama as funções do usuário de "Minhas funções"', () => {
  render(<MemoryRouter><LoadingProvider><Navbar /></LoadingProvider></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Minhas funções' })).toHaveAttribute('href', '/funcoes-personalizadas');
  expect(screen.queryByRole('link', { name: /^Funções$/ })).not.toBeInTheDocument();
});

test('início sem sessão: Criar conta grátis e Entrar', () => {
  render(<MemoryRouter><AccountShortcuts /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Criar conta grátis' })).toHaveAttribute('href', '/register');
  expect(screen.getByRole('link', { name: 'Já tenho conta: entrar' })).toHaveAttribute('href', '/login');
});

test('início com sessão: atalhos para Favoritos, Minhas funções e Histórico', () => {
  mockUser = { id: 'u-1', nome: 'Ana' };
  render(<MemoryRouter><AccountShortcuts /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'Acesso rápido' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^Favoritos:/ })).toHaveAttribute('href', '/favoritos');
  expect(screen.getByRole('link', { name: /^Minhas funções:/ })).toHaveAttribute('href', '/funcoes-personalizadas');
  expect(screen.getByRole('link', { name: /^Histórico:/ })).toHaveAttribute('href', '/historico');
});

test('catálogo de calculadoras mostra Minhas funções e Favoritos no topo', () => {
  render(<MemoryRouter><CatalogoCalculadoras /></MemoryRouter>);
  const nav = screen.getByRole('navigation', { name: 'Seus itens' });
  expect(nav).toContainElement(screen.getByRole('link', { name: 'ƒ(x) Minhas funções' }));
  expect(screen.getByRole('link', { name: '★ Favoritos' })).toHaveAttribute('href', '/favoritos');
});
