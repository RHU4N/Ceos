// Regras de conta: espelho de LoginAPICeos/src/application/validators/AccountRules.js.
// Servem para dar retorno imediato no formulário; a API continua sendo a fonte da verdade.
// O app Android usa um arquivo igual (src/domain/accountRules.js). Mantenha os três alinhados.
export const RULES = Object.freeze({
  nameMin: 3,
  nameMax: 100,
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 64,
  passwordMaxBytes: 72,
  phoneMinDigits: 10,
  phoneMaxDigits: 13,
});

const COMMON_PASSWORDS = new Set([
  '12345678', '123456789', '1234567890', '87654321', '11111111', '00000000',
  '12341234', 'abc12345', 'abcd1234', 'abcdefgh', 'qwerty12', 'qwerty123',
  'password', 'password1', 'senha123', 'senha1234', 'iloveyou', 'ceos1234',
]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const length = (value) => [...value].length;
// Bytes em UTF-8 (o bcrypt da API considera só os primeiros 72).
const bytes = (value) =>
  [...value].reduce((total, ch) => {
    const cp = ch.codePointAt(0);
    return total + (cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4);
  }, 0);

export const PASSWORD_HINT = `De ${RULES.passwordMin} a ${RULES.passwordMax} caracteres. Pode ser uma frase; espaços, acentos e símbolos são aceitos.`;

export const normalizeName = (value) => String(value || '').normalize('NFC').trim().replace(/\s+/g, ' ');
export const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

export function nameProblem(value) {
  const nome = normalizeName(value);
  if (!nome) return 'Informe seu nome.';
  if (length(nome) < RULES.nameMin) return `O nome deve ter pelo menos ${RULES.nameMin} caracteres.`;
  if (length(nome) > RULES.nameMax) return `O nome deve ter no máximo ${RULES.nameMax} caracteres.`;
  return null;
}

export function emailProblem(value) {
  const email = normalizeEmail(value);
  if (!email) return 'Informe seu e-mail.';
  if (email.length > RULES.emailMax || !EMAIL.test(email)) return 'Email inválido. Use o formato nome@exemplo.com.';
  return null;
}

export function phoneProblem(value) {
  const telefone = String(value || '').trim();
  if (!telefone) return null; // opcional
  const digits = telefone.replace(/\D/g, '');
  if (!/^[\d\s()+.-]+$/.test(telefone) || digits.length < RULES.phoneMinDigits || digits.length > RULES.phoneMaxDigits)
    return 'Telefone inválido. Use DDD e número, por exemplo (11) 91234-5678.';
  return null;
}

export function passwordProblem(senha, { email } = {}) {
  if (typeof senha !== 'string' || senha.length === 0) return 'Informe uma senha.';
  if (length(senha) < RULES.passwordMin) return `A senha deve ter pelo menos ${RULES.passwordMin} caracteres.`;
  if (length(senha) > RULES.passwordMax) return `A senha deve ter no máximo ${RULES.passwordMax} caracteres.`;
  if (bytes(senha) > RULES.passwordMaxBytes) return 'A senha é longa demais. Use menos símbolos especiais ou emojis.';
  if (!senha.trim()) return 'A senha não pode conter apenas espaços.';
  const lower = senha.toLowerCase();
  if (COMMON_PASSWORDS.has(lower) || /^(.)\1+$/.test(senha)) return 'Essa senha é muito fácil de adivinhar. Escolha outra.';
  if (email && lower === normalizeEmail(email)) return 'A senha não pode ser igual ao e-mail.';
  return null;
}

// Erros por campo, na ordem do formulário (o primeiro recebe o foco).
export function registrationErrors({ nome, email, telefone, senha, confirmarSenha }) {
  const errors = {};
  const add = (field, problem) => { if (problem) errors[field] = problem; };
  add('nome', nameProblem(nome));
  add('email', emailProblem(email));
  add('telefone', phoneProblem(telefone));
  add('senha', passwordProblem(senha, { email }));
  if (!errors.senha && senha !== confirmarSenha) errors.confirmarSenha = 'As senhas não conferem.';
  return errors;
}
