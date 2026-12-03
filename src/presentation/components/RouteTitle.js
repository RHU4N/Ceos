import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Título da aba por página (WCAG 2.4.2): ajuda a navegar entre abas, no histórico e com leitores de tela.
const TITLES = {
  '/': 'Início',
  '/calculadoras': 'Calculadoras',
  '/favoritos': 'Favoritos',
  '/funcoes-personalizadas': 'Funções personalizadas',
  '/matematica': 'Matemática',
  '/matematica/funcao': 'Função',
  '/matematica/matrizes': 'Matrizes',
  '/matematica/analise-combinatoria': 'Análise combinatória',
  '/matematica/estatistica': 'Estatística',
  '/matematica/financeira': 'Matemática financeira',
  '/fisica': 'Física',
  '/fisica/cinetica': 'Cinemática',
  '/fisica/dinamica': 'Dinâmica',
  '/fisica/energia': 'Energia',
  '/fisica/termologia': 'Termologia',
  '/fisica/termologia/ponto-de-orvalho': 'Ponto de orvalho',
  '/faq': 'Central de Ajuda',
  '/quimica': 'Química',
  '/quimica/estequiometria': 'Estequiometria',
  '/quimica/concentracao': 'Concentração',
  '/quimica/termoquimica': 'Termoquímica',
  '/solucoes': 'Soluções',
  '/historico': 'Histórico',
  '/login': 'Entrar',
  '/register': 'Criar conta',
  '/forgot-password': 'Recuperar senha',
  '/iot': 'Meu IoT',
};

export const titleFor = (pathname) => {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const page = TITLES[path] || 'Página não encontrada';
  return `${page} | Céos`;
};

export default function RouteTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = titleFor(pathname);
  }, [pathname]);
  return null;
}
