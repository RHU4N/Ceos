import React from 'react';
import { Link } from 'react-router-dom';

// Endereço inexistente: explica o que houve e oferece caminhos, em vez de uma página vazia.
export default function NotFound() {
  return (
    <section className="not-found" aria-labelledby="not-found-title">
      <h1 id="not-found-title">Página não encontrada</h1>
      <p>O endereço pode ter sido digitado errado ou a página mudou de lugar.</p>
      <nav aria-label="Sugestões" className="not-found-links">
        <Link to="/" className="btn btn-primary">Ir para o início</Link>
        <Link to="/calculadoras" className="btn btn-outline-primary">Ver as calculadoras</Link>
        <Link to="/faq" className="btn btn-outline-primary">Central de Ajuda</Link>
      </nav>
    </section>
  );
}
