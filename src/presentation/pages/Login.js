import React from "react";
import "../components/Style.css"; // <-- ajuste para importar o CSS de componentes globais
import { useState, useEffect } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LoginUser from "../../domain/usecases/LoginUser";
import UserApiRepository from "../../infrastructure/api/UserApiRepository";
import { FaEnvelope } from "react-icons/fa";
import PasswordInput from "../components/PasswordInput";
import { useLoading } from "../context/LoadingContext";
import { speak, useTTS } from "../../hooks/useTTS";

const Login = () => {
  const location = useLocation();
  const vindoDoCadastro = Boolean(location.state?.cadastro);
  const [email, setEmail] = useState(location.state?.email || "");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const { loading, setLoading } = useLoading();
  const navigate = useNavigate();
  const { login } = useAuth();

  const { enabled } = useTTS();

  useEffect(() => {
    if (!enabled) return;
    try { speak('Entrar na sua conta'); } catch (e) {}
  }, [enabled]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    document.body.classList.add("loading-global");
    const userRepository = new UserApiRepository();
    const loginUser = new LoginUser(userRepository);
    try {
      const { user, token } = await loginUser.execute({ email, senha });
      login(user, token);
      navigate("/");
    } catch (err) {
      setErro(err.message || "Erro ao fazer login.");
    } finally {
      setLoading(false);
      document.body.classList.remove("loading-global");
    }
  };

  return (
    <div className="centered-auth-container">
      <div
        className="card p-4 shadow login-card col-12 col-sm-10 col-md-8 col-lg-5"
        style={{ maxWidth: 400, width: "100%" }}
      >
        <h1
          className="h3 mb-3 text-center"
          style={{ fontWeight: 700, letterSpacing: 1 }}
          onMouseEnter={() => speak("Entrar na sua conta")}
          onFocus={() => speak("Entrar na sua conta")}
        >
          Entrar na sua conta
        </h1>
        <form onSubmit={handleSubmit}>
            <label htmlFor="email" className="form-label fw-bold">
              E-mail
            </label>
            <div className="input-group mb-2">
              <span className="input-group-text bg-light" aria-hidden="true">
                <FaEnvelope />
              </span>
              <input
                type="email"
                id="email"
                name="email"
                autoComplete="username"
                inputMode="email"
                autoCapitalize="none"
                spellCheck="false"
                placeholder="Digite seu e-mail"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                onMouseEnter={() => speak("Campo e-mail")}
                onFocus={() => speak("Campo e-mail")}
              />
            </div>
            <label htmlFor="senha" className="form-label fw-bold">
              Senha
            </label>
            <PasswordInput
              id="senha"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              required
              disabled={loading}
              onSpeak={() => speak("Campo senha")}
            />
            {vindoDoCadastro && !erro && (
              <div className="alert alert-success mt-2 mb-2" role="status">
                Conta criada! Agora entre com sua senha.
              </div>
            )}
            <button
              type="submit"
              className="btn btn-primary w-100 mt-2 fw-bold"
              disabled={loading}
              onMouseEnter={() => speak("Entrar")}
              onFocus={() => speak("Entrar")}
            >
              {loading ? "Entrando..." : "Entrar"}
            </button>
          {erro && (
            <div
              className="alert alert-danger mt-2"
              role="alert"
              onMouseEnter={() => speak("Erro ao fazer login")}
              onFocus={() => speak("Erro ao fazer login")}
            >
              {erro}
            </div>
          )}
        </form>
        <div className="mt-3 text-center small">
          <button
            type="button"
            className="btn btn-link text-decoration-none p-0"
            tabIndex={loading ? -1 : 0}
            onClick={(e) => {
              e.preventDefault();
              if (!loading) {
                speak("Esqueci minha senha");
                navigate('/forgot-password');
              }
            }}
            onMouseEnter={() => !loading && speak("Esqueci minha senha")}
            onFocus={() => !loading && speak("Esqueci minha senha")}
          >
            Esqueci minha senha
          </button>
          <span className="mx-2">|</span>
          <Link
            to="/register"
            className="text-decoration-none"
            tabIndex={loading ? -1 : 0}
            style={{
              pointerEvents: loading ? "none" : undefined,
              opacity: loading ? 0.6 : undefined,
            }}
            onClick={(e) => loading && e.preventDefault()}
            onMouseEnter={() => !loading && speak("Não tem conta? Cadastre-se")}
            onFocus={() => !loading && speak("Não tem conta? Cadastre-se")}
          >
            Não tem conta? Cadastre-se
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
