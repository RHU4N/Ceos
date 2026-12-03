import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Register from '../presentation/pages/Register';
import { LoadingProvider } from '../presentation/context/LoadingContext';
import '@testing-library/jest-dom';
import apiClient from '../infrastructure/api/apiClient';

jest.mock('../infrastructure/api/apiClient', () => ({ __esModule: true, default: { post: jest.fn() } }));
afterEach(() => jest.clearAllMocks());

const renderForm = () =>
  render(
    <MemoryRouter>
      <LoadingProvider>
        <Register />
      </LoadingProvider>
    </MemoryRouter>,
  );
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

test('mostra o erro no campo e leva o foco ao primeiro campo inválido, sem enviar', () => {
  renderForm();
  type('Nome *', 'Ana Souza');
  type('E-mail *', 'ana@exemplo');
  type('Senha *', 'curta');
  submit();
  const email = screen.getByLabelText('E-mail *');
  expect(email).toHaveFocus();
  expect(email).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByText(/Email inválido/)).toHaveAttribute('id', 'email-erro');
  expect(email.getAttribute('aria-describedby')).toContain('email-erro');
  expect(screen.getByText('A senha deve ter pelo menos 8 caracteres.')).toBeInTheDocument();
  expect(apiClient.post).not.toHaveBeenCalled();
});

test('telefone é opcional e uma frase sem maiúsculas ou símbolos é aceita', async () => {
  apiClient.post.mockResolvedValue({ data: { success: true } });
  renderForm();
  type('Nome *', '  Ana   Souza ');
  type('E-mail *', ' Ana@Exemplo.com ');
  type('Senha *', 'minha frase secreta');
  type('Confirmar senha *', 'minha frase secreta');
  submit();
  expect(await screen.findByRole('status')).toHaveTextContent('Conta criada!');
  expect(apiClient.post).toHaveBeenCalledWith(
    expect.stringMatching(/\/users$/),
    expect.objectContaining({ nome: 'Ana Souza', email: 'ana@exemplo.com', telefone: '', senha: 'minha frase secreta', confirmaSenha: 'minha frase secreta' }),
  );
});

test('erro da API com campo aparece no campo certo e os dados digitados são mantidos', async () => {
  const error = Object.assign(new Error('Este e-mail já está cadastrado.'), {
    response: { data: { error: { code: 'DUPLICATE_EMAIL', field: 'email' } } },
  });
  apiClient.post.mockRejectedValue(error);
  renderForm();
  type('Nome *', 'Ana Souza');
  type('E-mail *', 'ana@exemplo.com');
  type('Senha *', 'minha frase secreta');
  type('Confirmar senha *', 'minha frase secreta');
  submit();
  await waitFor(() => expect(screen.getByLabelText('E-mail *')).toHaveFocus());
  expect(screen.getByText('Este e-mail já está cadastrado.')).toHaveAttribute('id', 'email-erro');
  expect(screen.getByLabelText('Nome *')).toHaveValue('Ana Souza');
});

test('botão mostra e oculta a senha, com estado anunciado e autocomplete de nova senha', () => {
  renderForm();
  const senha = screen.getByLabelText('Senha *');
  expect(senha).toHaveAttribute('type', 'password');
  expect(senha).toHaveAttribute('autocomplete', 'new-password');
  const [toggle] = screen.getAllByRole('button', { name: 'Mostrar senha' });
  fireEvent.click(toggle);
  expect(senha).toHaveAttribute('type', 'text');
  expect(screen.getAllByRole('button', { name: 'Ocultar senha' })[0]).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('E-mail *')).toHaveAttribute('autocomplete', 'email');
});
