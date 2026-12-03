import { passwordProblem, registrationErrors, phoneProblem, nameProblem, emailProblem } from '../domain/accountRules';

// Mesmos casos de LoginAPICeos/__tests__/AccountRules.test.js: Web, Mobile e API devem concordar.
describe('regras de conta (espelho da API)', () => {
  test.each([
    'uma frase secreta',
    'Correta?Cavalo-2026',
    'pão de queijo mineiro',
    'vT9#qL2$wX8!mN4&',
    'a1'.repeat(32),
  ])('aceita a senha %s', (senha) => {
    expect(passwordProblem(senha)).toBeNull();
  });

  test.each([
    ['abc1234', 'pelo menos 8'],
    ['a'.repeat(65), 'no máximo 64'],
    ['😀'.repeat(19), 'longa demais'],
    ['          ', 'apenas espaços'],
    ['12345678', 'fácil de adivinhar'],
    ['zzzzzzzzzz', 'fácil de adivinhar'],
  ])('recusa a senha %s', (senha, message) => {
    expect(passwordProblem(senha)).toContain(message);
  });

  test('senha igual ao e-mail é recusada', () => {
    expect(passwordProblem('Aluno@Test.invalid', { email: ' aluno@test.invalid ' })).toContain('igual ao e-mail');
  });

  test('nome, e-mail e telefone', () => {
    expect(nameProblem('  Jo  ')).toContain('pelo menos 3');
    expect(nameProblem("João D'Ávila")).toBeNull();
    expect(emailProblem(' Ana@Example.com ')).toBeNull();
    expect(emailProblem('ana@exemplo')).toContain('Email inválido');
    expect(phoneProblem('')).toBeNull();
    expect(phoneProblem('(11) 91234-5678')).toBeNull();
    expect(phoneProblem('123')).toContain('Telefone inválido');
  });

  test('confirmação só é cobrada quando a senha é válida', () => {
    expect(registrationErrors({ nome: 'Ana', email: 'a@b.co', senha: 'curta', confirmarSenha: 'x' })).toEqual({
      senha: 'A senha deve ter pelo menos 8 caracteres.',
    });
    expect(registrationErrors({ nome: 'Ana', email: 'a@b.co', senha: 'frase longa ok', confirmarSenha: 'x' })).toEqual({
      confirmarSenha: 'As senhas não conferem.',
    });
  });
});
