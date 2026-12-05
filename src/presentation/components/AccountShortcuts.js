import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Atalhos da conta na página inicial (mesmos do app): sem sessão, criar conta ou entrar; com sessão, favoritos,
// funções criadas pelo usuário e histórico a um clique.
const SHORTCUTS = [
  { icon: '★', label: 'Favoritos', detail: 'Calculadoras e funções marcadas', to: '/favoritos' },
  { icon: 'ƒ(x)', label: 'Minhas funções', detail: 'Fórmulas criadas por você', to: '/funcoes-personalizadas' },
  { icon: '↺', label: 'Histórico', detail: 'Seus cálculos salvos', to: '/historico' },
];

export default function AccountShortcuts() {
  const { user } = useAuth();
  if (!user) {
    return (
      <section className="container my-4" aria-labelledby="conta-ceos-titulo">
        <div className="card shadow-sm border-0 border-top border-4 border-primary">
          <div className="card-body d-flex flex-column flex-md-row align-items-md-center gap-3">
            <div className="flex-grow-1">
              <h2 id="conta-ceos-titulo" className="h5 fw-bold mb-1">Sua conta no Céos</h2>
              <p className="mb-0 text-secondary">Crie uma conta grátis para salvar o histórico, favoritar calculadoras e criar suas próprias funções.</p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/register" className="btn btn-primary fw-bold">Criar conta grátis</Link>
              <Link to="/login" className="btn btn-outline-primary fw-bold">Já tenho conta: entrar</Link>
            </div>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="container my-4" aria-labelledby="acesso-rapido-titulo">
      <h2 id="acesso-rapido-titulo" className="h5 fw-bold mb-3">Acesso rápido</h2>
      <div className="row g-3">
        {SHORTCUTS.map((item) => (
          <div key={item.to} className="col-12 col-md-4">
            <Link to={item.to} aria-label={`${item.label}: ${item.detail}`} className="card h-100 text-decoration-none shadow-sm border-primary">
              <div className="card-body d-flex align-items-center gap-3">
                <span aria-hidden="true" className="fs-3 fw-bold text-primary">{item.icon}</span>
                <span>
                  <span className="d-block fw-bold text-body">{item.label}</span>
                  <span className="d-block small text-secondary">{item.detail}</span>
                </span>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
