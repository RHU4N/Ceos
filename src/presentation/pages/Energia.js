import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FaWandMagicSparkles } from 'react-icons/fa6';
import PhysicsApiRepository from '../../infrastructure/api/PhysicsApiRepository';
import CalcularEnergia from '../../domain/usecases/CalcularEnergia';
import { useLoading } from '../context/LoadingContext';
import { useAuth } from '../context/AuthContext';
import { saveHistorico } from '../../infrastructure/api/historicoClient';
import { speak } from '../../hooks/useTTS';
import ExplanationCard from '../components/ExplanationCard';
import FavoriteButton from '../components/FavoriteButton';
import { formatResult } from '../../domain/formatResult';


// Campos de cada cálculo, como no app: [estado, rótulo, símbolo do exemplo]. A MathAPI usa g = 9,81 m/s² fixo.
// Potência = T / (sf − s0): o trabalho e os instantes inicial e final.
const CAMPOS = {
  trabalho: [['forca', 'Força (F, N)', 'F'], ['desloc', 'Distância (d, m)', 'd']],
  cinetica: [['massa', 'Massa (m, kg)', 'm'], ['vel', 'Velocidade (v, m/s)', 'v']],
  'potencial-gravitacional': [['massa', 'Massa (m, kg)', 'm'], ['x', 'Altura (h, m)', 'h']],
  'potencial-elastica': [['k', 'Constante elástica (k, N/m)', 'k'], ['x', 'Deformação (x, m)', 'x']],
  potencia: [['forca', 'Trabalho (T, J)', 'T'], ['desloc', 'Tempo inicial (s0, s)', 's0'], ['massa', 'Tempo final (sf, s)', 'sf']],
};

function Energia() {
  const [tipo, setTipo] = useState('trabalho');
  const [forca, setForca] = useState('');
  const [desloc, setDesloc] = useState('');
  const [massa, setMassa] = useState('');
  const [vel, setVel] = useState('');
  const [k, setK] = useState('');
  const [x, setX] = useState('');
  const [result, setResult] = useState(null);
  const [erro, setErro] = useState('');
  const { loading, setLoading } = useLoading();
  const valores = { forca, desloc, massa, vel, k, x };
  const alterar = { forca: setForca, desloc: setDesloc, massa: setMassa, vel: setVel, k: setK, x: setX };
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const values = location?.state?.initialValues;
    const subtype = location?.state?.subtype;
    if (values) {
      if (values.F !== undefined) setForca(String(values.F));
      if (values.d !== undefined) setDesloc(String(values.d));
      if (values.m !== undefined) setMassa(String(values.m));
      if (values.v !== undefined) setVel(String(values.v));
      if (values.k !== undefined) setK(String(values.k));
      if (values.x !== undefined) setX(String(values.x));
      if (values.T !== undefined) setForca(String(values.T));
      if (values.s0 !== undefined) setDesloc(String(values.s0));
      if (values.sf !== undefined) setMassa(String(values.sf));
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
      if (t === 'trabalho') data = { F: Number(forca), d: Number(desloc), angulo: 0 };
      if (t === 'cinetica') data = { m: Number(massa), v: Number(vel) };
      if (t === 'potencial-gravitacional') data = { m: Number(massa), h: Number(x) };
      if (t === 'potencial-elastica') data = { k: Number(k), x: Number(x) };
      if (t === 'potencia') data = { T: Number(forca), s0: Number(desloc), sf: Number(massa) };

      const calcular = new CalcularEnergia(new PhysicsApiRepository());
      const res = await calcular.execute({ action: tipo, data });
      setResult(res);
      try {
        if (user) {
          const valores = Object.entries(data).map(([k, v]) => `${k}=${v}`).join(', ');
          const resultadoStr = formatResult(res);
          await saveHistorico({ tipo: `Fisica:Energia:${tipo}`, valores, resultado: resultadoStr });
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

  const handleClear = () => { setTipo('trabalho'); setForca(''); setDesloc(''); setMassa(''); setVel(''); setK(''); setX(''); setResult(null); setErro(''); setLoading(false); speak('Campos limpos'); };

  const examples = {
    trabalho: { forca: 10, desloc: 5, result: '50 J', formula: 'W = F * d' },
    cinetica: { massa: 2, vel: 3, result: '9 J', formula: 'E_k = 1/2 * m * v^2' },
    'potencial-gravitacional': { massa: 2, x: 5, g: 9.81, result: '98.1 J', formula: 'E_p = m * g * h' },
    'potencial-elastica': { k: 200, x: 0.1, result: '1 J', formula: 'E_el = k * x^2 / 2' },
    potencia: { forca: 100, desloc: 0, massa: 4, result: '25 W', formula: 'P = T / (sf − s0)' }
  };

  const fillExample = (key) => {
    const ex = examples[key] || {};
    setTipo(key);
    if (ex.forca !== undefined) setForca(String(ex.forca)); else setForca('');
    if (ex.desloc !== undefined) setDesloc(String(ex.desloc)); else setDesloc('');
    if (ex.massa !== undefined) setMassa(String(ex.massa)); else setMassa('');
    if (ex.vel !== undefined) setVel(String(ex.vel)); else setVel('');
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
          <li className="breadcrumb-item active" aria-current="page">Energia</li>
        </ol>
      </nav>

      <div className="container mt-5">
        <div className="row justify-content-center">
          <div className="d-flex flex-column align-items-center gap-2 mb-4">
            <h1 className="h2 mb-0 text-center">Energia</h1>
            <FavoriteButton
              resourceId="calc:fisica:energia"
              resourceType="calculation"
              nome="Energia"
              descricao="Trabalho, energia cinética e potencial."
            />
          </div>

          <form className="op-card p-4 col-12 col-md-10 col-lg-8" onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="energia-tipo" className="form-label">Tipo</label>
              <select id="energia-tipo" className="form-select" value={tipo} onChange={e => { setTipo(e.target.value); setForca(''); setDesloc(''); setMassa(''); setVel(''); setK(''); setX(''); setResult(null); setErro(''); speak(e.target.value); }} disabled={loading}>
                <option value="trabalho">Trabalho</option>
                <option value="cinetica">Energia cinética</option>
                <option value="potencial-gravitacional">Potencial gravitacional</option>
                <option value="potencial-elastica">Potencial elástica</option>
                <option value="potencia">Potência</option>
              </select>
            </div>

            <div className="row g-2">
              {(CAMPOS[tipo] || []).map(([key, label]) => (
                <div className="col-12 col-sm" key={key}>
                  <label htmlFor={`energia-${key}`} className="form-label small mb-1">{label}</label>
                  <input id={`energia-${key}`} type="number" step="any" className="form-control" value={valores[key]} onChange={(e) => alterar[key](e.target.value)} required disabled={loading} />
                </div>
              ))}
            </div>
            {tipo === 'potencial-gravitacional' && <p className="small text-muted mt-2 mb-0">g = 9,81 m/s² (gravidade padrão)</p>}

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

export default Energia;
