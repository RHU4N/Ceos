import React, { lazy, Suspense } from 'react';
import './App.css';
import './Style.css';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './presentation/components/Navbar';
import Home from './presentation/pages/Home';
import Footer from './presentation/components/Footer';
import RouteTitle from './presentation/components/RouteTitle';
import { AuthProvider } from './presentation/context/AuthContext';
import { FavoritesProvider } from './presentation/context/FavoritesContext';
import { LoadingProvider } from './presentation/context/LoadingContext';
import { IoTNotificationProvider } from './presentation/iot/IoTNotificationProvider';

// Cada página vira um arquivo separado: a página inicial não baixa o código das calculadoras.
const Matematica = lazy(() => import('./presentation/pages/Matematica'));
const Funcao = lazy(() => import('./presentation/pages/Funcao'));
const Matrizes = lazy(() => import('./presentation/pages/Matrizes'));
const AnaliseComb = lazy(() => import('./presentation/pages/AnaliseComb'));
const Estatistica = lazy(() => import('./presentation/pages/Estatistica'));
const MatematicaFinanceira = lazy(() => import('./presentation/pages/MatematicaFinanceira'));
const Fisica = lazy(() => import('./presentation/pages/Fisica'));
const Cinetica = lazy(() => import('./presentation/pages/Cinetica'));
const Dinamica = lazy(() => import('./presentation/pages/Dinamica'));
const Energia = lazy(() => import('./presentation/pages/Energia'));
const Termologia = lazy(() => import('./presentation/pages/Termologia'));
const PontoDeOrvalho = lazy(() => import('./presentation/pages/PontoDeOrvalho'));
const FAQ = lazy(() => import('./presentation/pages/FAQ'));
const Login = lazy(() => import('./presentation/pages/Login'));
const Register = lazy(() => import('./presentation/pages/Register'));
const ForgotPassword = lazy(() => import('./presentation/pages/ForgotPassword'));
const Quimica = lazy(() => import('./presentation/pages/Quimica'));
const Estequiometria = lazy(() => import('./presentation/pages/Estequiometria'));
const Concentracao = lazy(() => import('./presentation/pages/Concentracao'));
const Termoquimica = lazy(() => import('./presentation/pages/Termoquimica'));
const Solucoes = lazy(() => import('./presentation/pages/Solucoes'));
const Historico = lazy(() => import('./presentation/pages/Historico'));
const Favoritos = lazy(() => import('./presentation/pages/Favoritos'));
const FuncoesPersonalizadas = lazy(() => import('./presentation/pages/FuncoesPersonalizadas'));
const CatalogoCalculadoras = lazy(() => import('./presentation/pages/CatalogoCalculadoras'));
const NotFound = lazy(() => import('./presentation/pages/NotFound'));
const IoTDashboard = lazy(() => import('./presentation/iot/IoTDashboard'));

const PageFallback = () => (
  <div className="page-fallback" role="status" aria-live="polite">Carregando…</div>
);

function App() {
  return (
    <AuthProvider>
      <FavoritesProvider>
        <LoadingProvider>
          <Router>
            <IoTNotificationProvider>
            <RouteTitle />
            <Navbar />
            <main>
              <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/iot" element={<IoTDashboard />} />
                <Route path="/" element={<Home />} />
                <Route path="/calculadoras" element={<CatalogoCalculadoras />} />
                <Route path="/favoritos" element={<Favoritos />} />
                <Route path="/funcoes-personalizadas" element={<FuncoesPersonalizadas />} />
                <Route path="/matematica" element={<Matematica />} />
                <Route path="/matematica/funcao" element={<Funcao />} />
                <Route path="/matematica/matrizes" element={<Matrizes />} />
                <Route path="/matematica/analise-combinatoria" element={<AnaliseComb />} />
                <Route path="/matematica/estatistica" element={<Estatistica />} />
                <Route path="/matematica/financeira" element={<MatematicaFinanceira />} />
                <Route path="/fisica" element={<Fisica />} />
                <Route path="/fisica/cinetica" element={<Cinetica />} />
                <Route path="/fisica/dinamica" element={<Dinamica />} />
                <Route path="/fisica/energia" element={<Energia />} />
                <Route path="/fisica/termologia" element={<Termologia />} />
                <Route path="/fisica/termologia/ponto-de-orvalho" element={<PontoDeOrvalho />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/quimica" element={<Quimica />} />
                <Route path="/quimica/estequiometria" element={<Estequiometria />} />
                <Route path="/quimica/concentracao" element={<Concentracao />} />
                <Route path="/quimica/termoquimica" element={<Termoquimica />} />
                <Route path="/solucoes" element={<Solucoes />} />
                <Route path="/historico" element={<Historico />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
            </main>
            <Footer />
            </IoTNotificationProvider>
          </Router>
        </LoadingProvider>
      </FavoritesProvider>
    </AuthProvider>
  );
}

export default App;
