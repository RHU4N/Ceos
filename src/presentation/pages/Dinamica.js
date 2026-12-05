import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FaWandMagicSparkles } from 'react-icons/fa6';
import PhysicsApiRepository from '../../infrastructure/api/PhysicsApiRepository';
import CalcularDinamica from '../../domain/usecases/CalcularDinamica';
import { useLoading } from '../context/LoadingContext';
import { useAuth } from '../context/AuthContext';
import { saveHistorico } from '../../infrastructure/api/historicoClient';
import { speak } from '../../hooks/useTTS';
import ExplanationCard from '../components/ExplanationCard';
import FavoriteButton from '../components/FavoriteButton';
import { formatResult } from '../../domain/formatResult';


// Campos de cada cálculo, como no app: [estado, rótulo, símbolo do exemplo]. A MathAPI usa g = 9,81 m/s² fixo.
const CAMPOS = {
  'forca-resultante': [['m', 'Massa (m, kg)', 'm'], ['a', 'Aceleração (a, m/s²)', 'a']],
  peso: [['m', 'Massa (m, kg)', 'm']],
  'forca-atrito': [['mu', 'Coeficiente de atrito (μ)', 'μ'], ['N', 'Força normal (N, em newtons)', 'N']],
  'forca-elastica': [['k', 'Constante elástica (k, N/m)', 'k'], ['x', 'Deformação (x, m)', 'x']],
};

function Dinamica() {
  const [tipo, setTipo] = useState('forca-resultante');
  const [m, setM] = useState('');
  const [mu, setMu] = useState('');
  const [N, setN] = useState('');
  const [a, setA] = useState('');
  const [k, setK] = useState('');
  const [x, setX] = useState('');
  const [result, setResult] = useState(null);
  const [erro, setErro] = useState('');
  const { loading, setLoading } = useLoading();
  const valores = { m, mu, N, a, k, x };
  const alterar = { m: setM, mu: setMu, N: setN, a: setA, k: setK, x: setX };
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const values = location?.state?.initialValues;
    const subtype = location?.state?.subtype;
    if (values) {
      if (values.m !== undefined) setM(String(values.m));
      if (values.mu !== undefined) setMu(String(values.mu));
      if (values.N !== undefined) setN(String(values.N));
      if (values.a !== undefined) setA(String(values.a));
      if (values.k !== undefined) setK(String(values.k));
      if (values.x !== undefined) setX(String(values.x));
    }
    if (subtype) setTipo(subtype);
  }, [location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    setResult(null);
    const faltando = (CAMPOS[String(tipo).toLowerCase()] || []).find(([key]) => String(valores[key] ?? '').trim() === '');
    if (faltando) {
      setErro(`Informe ${faltando[1].toLowerCase()}.`);
      speak(`Informe ${faltando[1]}`);
      return;
    }
    setLoading(true);
    document.body.classList.add('loading-global');
    try {
      let data = {};
      const t = String(tipo).toLowerCase();
      if (t === 'forca-resultante') data = { m: Number(m), a: Number(a) };
      if (t === 'peso') data = { m: Number(m) };
      if (t === 'forca-atrito') data = { mu: Number(mu), N: Number(N) };
      if (t === 'forca-elastica') data = { k: Number(k), x: Number(x) };

      const calcular = new CalcularDinamica(new PhysicsApiRepository());
      const res = await calcular.execute({ action: tipo, data });
      setResult(res);
      try {
        if (user) {
          const valores = Object.entries(data).map(([k, v]) => `${k}=${v}`).join(', ');
          const resultadoStr = formatResult(res);
          await saveHistorico({ tipo: `Fisica:Dinamica:${tipo}`, valores, resultado: resultadoStr });
        }
      } catch (err) {
        console.warn('Não foi possível salvar histórico:', err?.message || err);
      }
      speak(`Resultado: ${formatResult(res)}`);
    } catch (err) {
      setErro(err.message || 'Erro ao calcular');
      speak('Erro ao calcular');
    } finally {
      setLoading(false);
      document.body.classList.remove('loading-global');
    }
  };

  const handleClear = () => { setTipo('forca-resultante'); setM(''); setMu(''); setN(''); setA(''); setK(''); setX(''); setResult(null); setErro(''); setLoading(false); speak('Campos limpos'); };

  const examples = {
    'forca-resultante': { m: 10, a: 2, result: '20 N', formula: 'F = m * a' },
    'peso': { m: 10, g: 9.81, result: '98.1 N', formula: 'P = m * g' },
    'forca-atrito': { mu: 0.3, N: 50, result: '15 N', formula: 'F_atrito = μ * N' },
    'forca-elastica': { k: 200, x: 0.1, result: '20 N', formula: 'F = k * x' }
  };

  const fillExample = (key) => {
    const ex = examples[key] || {};
    setTipo(key);
    if (ex.m !== undefined) setM(String(ex.m)); else setM('');
    if (ex.a !== undefined) setA(String(ex.a)); else setA('');
    if (ex.mu !== undefined) setMu(String(ex.mu)); else setMu('');
    if (ex.N !== undefined) setN(String(ex.N)); else setN('');
    if (ex.k !== undefined) setK(String(ex.k)); else setK('');
    if (ex.x !== undefined) setX(String(ex.x)); else setX('');
    speak('Exemplo copiado. ' + (ex.formula || ''));
  };

  const renderExplanation = (key) => {
    const ex = examples[key];
    if (!ex) return null;
    const pairs = (CAMPOS[key] || []).map(([campo, , simbolo]) => `${simbolo}=${ex[campo]}`).concat(ex.g ? [`g=${ex.g}`] : []);
    return (
      <ExplanationCard
        formula={ex.formula}
        examplePairs={pairs}
        exampleText={pairs.join(', ') + (ex.result ? ` → ${ex.result}` : '')}
        onCopyExample={() => fillExample(key)}
      />
    );
  };

  return (
    <>
      <nav aria-label="breadcrumb" className="nav justify-content-center">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><a href="/">Home</a></li>
          <li className="breadcrumb-item"><a href="/fisica">Física</a></li>
          <li className="breadcrumb-item active" aria-current="page">Dinâmica</li>
        </ol>
      </nav>

      <div className="container mt-5">
        <div className="row justify-content-center">
          <div className="d-flex flex-column align-items-center gap-2 mb-4">
            <h1 className="h2 mb-0 text-center">Dinâmica</h1>
            <FavoriteButton
              resourceId="calc:fisica:dinamica"
              resourceType="calculation"
              nome="Dinâmica"
              descricao="Forças, leis de Newton e aplicações."
            />
          </div>

          <form className="op-card p-4 col-12 col-md-10 col-lg-8" onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="dinamica-tipo" className="form-label">Tipo</label>
              <select id="dinamica-tipo" className="form-select" value={tipo} onChange={e => { setTipo(e.target.value); setM(''); setMu(''); setN(''); setA(''); setK(''); setX(''); setResult(null); setErro(''); speak(e.target.value); }} disabled={loading}>
                <option value="forca-resultante">Força resultante</option>
                <option value="peso">Peso</option>
                <option value="forca-atrito">Força de atrito</option>
                <option value="forca-elastica">Força elástica</option>
              </select>
            </div>

            <div className="row g-2">
              {(CAMPOS[tipo] || []).map(([key, label]) => (
                <div className="col-12 col-sm" key={key}>
                  <label htmlFor={`dinamica-${key}`} className="form-label small mb-1">{label}</label>
                  <input id={`dinamica-${key}`} type="number" step="any" className="form-control" value={valores[key]} onChange={(e) => alterar[key](e.target.value)} required disabled={loading} />
                </div>
              ))}
            </div>
            {tipo === 'peso' && <p className="small text-muted mt-2 mb-0">g = 9,81 m/s² (gravidade padrão)</p>}

            <button className="btn btn-primary mt-3" type="submit" disabled={loading}>{loading ? 'Calculando...' : 'Calcular'}</button>

            <div className="d-flex justify-content-center">
              <button type="button" className="btn btn-secondary mt-3 ms-2" onClick={handleClear}>
                <FaWandMagicSparkles aria-hidden="true" style={{ fontSize: 22, color: "var(--color-magic)" }} />
                <span style={{ fontSize: 15, marginLeft: 8 }}>Limpar</span>
              </button>
            </div>

            {result !== null && (<div className="alert alert-success mt-3">{formatResult(result)}</div>)}
            {erro && (<div className="alert alert-danger mt-3">{erro}</div>)}
            {renderExplanation(tipo)}
          </form>

          <div className="mt-3 text-muted small text-center">Preencha os campos e clique em Calcular para ver o resultado.</div>
        </div>
      </div>
    </>
  );
}

export default Dinamica;
