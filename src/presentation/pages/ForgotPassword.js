import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Style.css';
import { speak, useTTS } from '../../hooks/useTTS';

const ForgotPassword = () => {
  const { enabled } = useTTS();

  useEffect(() => {
    if (!enabled) return;
    try { speak('Recuperar senha'); } catch (e) {}
  }, [enabled]);

  return (
    <div className="centered-auth-container">
      <div className="card p-4 shadow login-card" style={{ maxWidth: 420, width: '100%' }}>
        <h1
          className="h3 mb-3 text-center"
          style={{ fontWeight: 700, letterSpacing: 1 }}
          onMouseEnter={() => speak('Recuperar senha')}
          onFocus={() => speak('Recuperar senha')}
        >
          Recuperar Senha
        </h1>
        {/* Sem envio de e-mail na API, não há formulário: só o caminho real para recuperar o acesso. */}
        <p>A recuperação automática por e-mail ainda não está disponível.</p>
        <ul className="mb-0">
          <li className="mb-2">
            <strong>Lembra a senha atual?</strong> Entre e altere-a em <strong>Editar perfil</strong>.
          </li>
          <li>
            <strong>Não consegue entrar?</strong> Escreva para{' '}
            <a href="mailto:ceoscalculadora.suporte@gmail.com" className="fw-semibold">
              ceoscalculadora.suporte@gmail.com
            </a>{' '}
            usando o e-mail da sua conta.
          </li>
        </ul>
        <div className="mt-3 text-center small d-flex justify-content-center flex-wrap gap-2">
          <Link to="/login" className="text-decoration-none">Voltar para o login</Link>
          <span aria-hidden="true">|</span>
          <Link to="/faq" className="text-decoration-none">Central de Ajuda</Link>
          <span aria-hidden="true">|</span>
          <Link to="/register" className="text-decoration-none">Criar conta</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
