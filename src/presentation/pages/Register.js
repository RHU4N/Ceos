import React, { useEffect, useRef, useState } from 'react';
import '../components/Style.css'; // estilos dos formulários de autenticação
import { useNavigate, Link } from 'react-router-dom';
import { FaEnvelope, FaUser, FaPhone } from 'react-icons/fa';
import RegisterUser from '../../domain/usecases/RegisterUser';
import UserApiRepository from '../../infrastructure/api/UserApiRepository';
import { PASSWORD_HINT, normalizeEmail, normalizeName, registrationErrors } from '../../domain/accountRules';
import PasswordInput from '../components/PasswordInput';
import { useLoading } from '../context/LoadingContext';
import { speak, useTTS } from '../../hooks/useTTS';

const FIELDS = ['nome', 'email', 'telefone', 'senha', 'confirmarSenha'];
// A API usa confirmaSenha; o formulário, confirmarSenha.
const apiField = (field) => (field === 'confirmaSenha' ? 'confirmarSenha' : field);

function FieldError({ id, message }) {
  if (!message) return null;
  return <div id={id} className="invalid-feedback d-block">{message}</div>;
}

const Register = () => {
  const [form, setForm] = useState({ nome: '', email: '', telefone: '', senha: '', confirmarSenha: '' });
  const [errors, setErrors] = useState({});
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const { loading, setLoading } = useLoading();
  const navigate = useNavigate();
  const refs = useRef({});
  const { enabled } = useTTS();

  useEffect(() => {
    if (!enabled) return;
    try { speak('Criar nova conta'); } catch (e) {}
  }, [enabled]);

  const update = (field) => (e) => {
    const value = e.target.value;
    setForm((current) => ({ ...current, [field]: value }));
    // O erro do campo some quando a pessoa começa a corrigir.
    if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest);
  };

  // O foco vai para o primeiro campo inválido só depois que o formulário é reabilitado
  // (um campo desabilitado durante o envio não recebe foco).
  const [focusField, setFocusField] = useState(null);
  useEffect(() => {
    if (!focusField || loading) return;
    refs.current[focusField]?.focus();
    setFocusField(null);
  }, [focusField, loading]);
  // `found` sempre tem ao menos um campo de FIELDS (validação local ou campo devolvido pela API).
  const focusFirst = (found) => setFocusField(FIELDS.find((field) => found[field]));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErro('');
    setSucesso('');
    const found = registrationErrors(form);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirst(found);
      return;
    }
    setLoading(true);
    document.body.classList.add('loading-global');
    try {
      await new RegisterUser(new UserApiRepository()).execute({
        nome: normalizeName(form.nome),
        email: normalizeEmail(form.email),
        telefone: form.telefone.trim(),
        senha: form.senha,
        confirmarSenha: form.confirmarSenha,
      });
      setSucesso('Conta criada! Redirecionando para o login...');
      // O login abre com o e-mail preenchido e a confirmação de que a conta foi criada.
      setTimeout(() => navigate('/login', { state: { email: normalizeEmail(form.email), cadastro: true } }), 1200);
    } catch (err) {
      // Os dados digitados são mantidos; se a API indicar o campo, o erro aparece nele.
      const field = apiField(err?.response?.data?.error?.field);
      if (FIELDS.includes(field)) {
        const fromApi = { [field]: err.message };
        setErrors(fromApi);
        focusFirst(fromApi);
      } else {
        setErro(err.message || 'Não foi possível criar a conta. Tente novamente.');
      }
    } finally {
      setLoading(false);
      document.body.classList.remove('loading-global');
    }
  };

  const describedBy = (field, hint) =>
    [hint, errors[field] ? `${field}-erro` : null].filter(Boolean).join(' ') || undefined;
  const fieldProps = (field) => ({
    id: field,
    name: field,
    value: form[field],
    onChange: update(field),
    disabled: loading,
    ref: (el) => { refs.current[field] = el; },
    'aria-invalid': errors[field] ? 'true' : undefined,
  });

  return (
    <div className="centered-auth-container">
      <div className="card p-4 shadow register-card" style={{ maxWidth: 440, width: '100%' }}>
        <h1 className="h3 mb-2 text-center auth-title" onMouseEnter={() => speak('Criar nova conta')} onFocus={() => speak('Criar nova conta')}>Criar nova conta</h1>
        <p className="text-center small text-body-secondary mb-3">Campos com * são obrigatórios.</p>
        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="nome" className="form-label fw-bold">Nome *</label>
          <div className="input-group mb-1">
            <span className="input-group-text bg-light" aria-hidden="true"><FaUser /></span>
            <input type="text" {...fieldProps('nome')} className={`form-control${errors.nome ? ' is-invalid' : ''}`} autoComplete="name" autoCapitalize="words" placeholder="Ex.: Ana Souza" required aria-describedby={describedBy('nome')} onMouseEnter={() => speak('Campo nome')} onFocus={() => speak('Campo nome')} />
          </div>
          <FieldError id="nome-erro" message={errors.nome} />

          <label htmlFor="email" className="form-label fw-bold mt-2">E-mail *</label>
          <div className="input-group mb-1">
            <span className="input-group-text bg-light" aria-hidden="true"><FaEnvelope /></span>
            <input type="email" {...fieldProps('email')} className={`form-control${errors.email ? ' is-invalid' : ''}`} autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck="false" placeholder="nome@exemplo.com" required aria-describedby={describedBy('email')} onMouseEnter={() => speak('Campo e-mail')} onFocus={() => speak('Campo e-mail')} />
          </div>
          <FieldError id="email-erro" message={errors.email} />

          <label htmlFor="telefone" className="form-label fw-bold mt-2">Telefone <span className="fw-normal">(opcional)</span></label>
          <div className="input-group mb-1">
            <span className="input-group-text bg-light" aria-hidden="true"><FaPhone /></span>
            <input type="tel" {...fieldProps('telefone')} className={`form-control${errors.telefone ? ' is-invalid' : ''}`} autoComplete="tel" inputMode="tel" placeholder="(11) 91234-5678" aria-describedby={describedBy('telefone')} onMouseEnter={() => speak('Campo telefone, opcional')} onFocus={() => speak('Campo telefone, opcional')} />
          </div>
          <FieldError id="telefone-erro" message={errors.telefone} />

          <label htmlFor="senha" className="form-label fw-bold mt-2">Senha *</label>
          <PasswordInput {...fieldProps('senha')} autoComplete="new-password" placeholder="Crie uma senha" invalid={Boolean(errors.senha)} describedBy={describedBy('senha', 'senha-dica')} required onSpeak={() => speak('Campo senha')} />
          <div id="senha-dica" className="form-text">{PASSWORD_HINT}</div>
          <FieldError id="senha-erro" message={errors.senha} />

          <label htmlFor="confirmarSenha" className="form-label fw-bold mt-2">Confirmar senha *</label>
          <PasswordInput {...fieldProps('confirmarSenha')} autoComplete="new-password" placeholder="Repita a senha" invalid={Boolean(errors.confirmarSenha)} describedBy={describedBy('confirmarSenha')} required onSpeak={() => speak('Campo confirmar senha')} />
          <FieldError id="confirmarSenha-erro" message={errors.confirmarSenha} />

          <button type="submit" className="btn btn-primary w-100 mt-3 fw-bold" disabled={loading} aria-busy={loading} onMouseEnter={() => speak('Criar conta')} onFocus={() => speak('Criar conta')}>{loading ? 'Criando conta...' : 'Criar conta'}</button>
          {sucesso && <div className="alert alert-success mt-2" role="status">{sucesso}</div>}
          {erro && <div className="alert alert-danger mt-2" role="alert">{erro}</div>}
        </form>
        <div className="mt-3 text-center small">
          <Link
            to="/login"
            className="text-decoration-none"
            tabIndex={loading ? -1 : 0}
            style={{ pointerEvents: loading ? 'none' : undefined, opacity: loading ? 0.6 : undefined }}
            onClick={(e) => loading && e.preventDefault()}
            onMouseEnter={() => !loading && speak('Já tem conta? Entrar')}
            onFocus={() => !loading && speak('Já tem conta? Entrar')}
          >
            Já tem conta? Entrar
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
