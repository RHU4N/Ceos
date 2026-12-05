import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Ao trocar de página, volta ao topo: sem isso, quem vinha rolado (ex.: Calculadoras → Favoritos) caía no meio da
// página nova, com o título escondido. Links com âncora (#planos) mantêm o próprio comportamento.
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return;
    try {
      window.scrollTo(0, 0);
    } catch (e) {
      // ambiente sem rolagem (testes)
    }
  }, [pathname, hash]);
  return null;
}
