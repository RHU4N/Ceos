import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaTrash, FaExternalLinkAlt, FaClipboard } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useLoading } from '../context/LoadingContext';
import { fetchHistorico, deleteHistoricoItem, clearHistorico } from '../../infrastructure/api/historicoClient';
import { speak, useTTS } from '../../hooks/useTTS';
import { formatResult } from '../../domain/formatResult';
import { historyTitle, historyValues } from '../../domain/historyLabel';

function Historico() {
  const { user } = useAuth();
  const { loading, setLoading } = useLoading();
  const { enabled } = useTTS();

  useEffect(() => {
    if (!enabled) return;
    try { speak('Histórico de operações'); } catch (e) {}
  }, [enabled]);
  const [historico, setHistorico] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setError('');
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchHistorico();
      if (Array.isArray(data) && data.length > 0) {
        setHistorico(data);
      } else {
        // Fallback: use localStorage copy of the logged user if backend unavailable or empty
        try {
          const stored = localStorage.getItem('ceos_user');
          if (stored) {
            const parsed = JSON.parse(stored);
            const localHist = parsed?.id === user.id && Array.isArray(parsed.historico) ? parsed.historico : [];
            setHistorico(localHist);
          } else {
            setHistorico([]);
          }
        } catch (e) {
          setHistorico([]);
        }
      }
    } catch (err) {
      console.error('Historico: operação falhou', err?.code || 'UNKNOWN');
      // Try to recover from fetch error by using localStorage
      try {
        const stored = localStorage.getItem('ceos_user');
        if (stored) {
          const parsed = JSON.parse(stored);
          const localHist = parsed?.id === user.id && Array.isArray(parsed.historico) ? parsed.historico : [];
          setHistorico(localHist);
        } else {
          setHistorico([]);
        }
      } catch (e) {
        setHistorico([]);
      }
      setError(err?.message || 'Erro ao carregar histórico (fallback para localStorage)');
    } finally {
      setLoading(false);
    }
  };

  const navigate = useNavigate();

  const [exportOpen, setExportOpen] = React.useState(false);
  const [exportPos, setExportPos] = React.useState(null);
  const exportBtnRef = React.useRef(null);
  const downloadFile = (content, filename, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const exportAsJSON = () => {
    try {
      const str = JSON.stringify(historico, null, 2);
      downloadFile(str, 'historico.json', 'application/json;charset=utf-8;');
      speak('Histórico baixado como JSON');
      setExportOpen(false);
    } catch (err) {
      console.error('Historico: operação falhou', err?.code || 'UNKNOWN');
      setError('Erro ao exportar JSON');
    }
  };

  const copyAsJSON = async () => {
    try {
      const str = JSON.stringify(historico, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(str);
      } else {
        const ta = document.createElement('textarea');
        ta.value = str;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      speak('Histórico copiado para a área de transferência');
      setExportOpen(false);
    } catch (err) {
      console.error('Historico: operação falhou', err?.code || 'UNKNOWN');
      setError('Erro ao copiar para área de transferência');
    }
  };

  const escapeCsv = (v) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  };

  const exportAsCSV = () => {
    try {
      // Build dynamic headers from valores keys
      const allKeys = new Set();
      const parsed = historico.map(h => {
        const vals = parseValores(h.valores || '');
        Object.keys(vals).forEach(k => allKeys.add(k));
        return { h, vals };
      });
      const valKeys = Array.from(allKeys);
      const headers = ['tipo', ...valKeys, 'resultado', 'data'];

      const rows = parsed.map(({ h, vals }) => {
        const row = [];
        row.push(escapeCsv(h.tipo));
        for (const k of valKeys) {
          row.push(escapeCsv(vals[k] !== undefined ? vals[k] : ''));
        }
        row.push(escapeCsv(formatResult(h.resultado)));
        row.push(escapeCsv(h.data || h.date || h.createdAt || ''));
        return row;
      });

      const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      downloadFile(csv, 'historico.csv', 'text/csv;charset=utf-8;');
      speak('Histórico baixado como CSV');
      setExportOpen(false);
    } catch (err) {
      console.error('Historico: operação falhou', err?.code || 'UNKNOWN');
      setError('Erro ao exportar CSV');
    }
  };

  const parseValores = (valores) => {
    // valores stored as 'k=v, k2=v2' — parse into object
    if (!valores || typeof valores !== 'string') return {};
    return valores.split(',').map(s => s.trim()).filter(Boolean).reduce((acc, pair) => {
      const [k, ...rest] = pair.split('=');
      if (!k) return acc;
      const v = rest.join('=');
      // try to convert to number when appropriate
      const num = Number(v);
      acc[k.trim()] = (!Number.isNaN(num) && v !== '') ? num : v;
      return acc;
    }, {});
  };

  const handleOpen = (item) => {
    // determine route based on item.tipo
    const tipo = item.tipo || '';
    const parts = tipo.split(':').map(p => p.trim());
    const allParts = parts.map(p => String(p).toLowerCase());
    let route = null;
    let state = { historicoEntry: item };
    // parse valores into object
    state.initialValues = parseValores(item.valores || '');

    // mapping common prefixes to routes
    const key = parts[0] ? parts[0].toLowerCase() : '';
    // check all parts for more robust matching (e.g. 'Quimica:Solucoes:...')
    const has = (s) => allParts.includes(s.toLowerCase());
    // As calculadoras salvam "Grande área:Calculadora:subtipo" (ex.: "Fisica:Cinetica:mru"):
    // nesse formato a calculadora está no segundo segmento e o subtipo no terceiro.
    const grouped = ['matematica', 'fisica', 'quimica'].includes(key) && Boolean(parts[1]);
    const area = grouped ? parts[1].toLowerCase() : key;
    const groupedSubtype = () => { if (grouped && parts[2]) state.subtype = parts[2]; };

    if (key.includes('matematicafinanceira') || has('matematicafinanceira')) {
      route = '/matematica/financeira';
      // subtype in parts[1] may be operation like 'variacao' -> pass it
      if (parts[1]) state.subtype = parts[1];
    } else if ((key === 'matematica' && parts[1] && parts[1].toLowerCase() === 'funcao') || has('funcao')) {
      route = '/matematica/funcao';
      if (parts[2]) state.subtype = parts[2];
    } else if (key.includes('funcao') && !key.includes('funcaopersonalizada')) {
      route = '/matematica/funcao';
      if (parts[1]) state.subtype = parts[1];
    } else if (has('analise') || has('analisecomb') || area.includes('analise')) {
      route = '/matematica/analise-combinatoria';
      groupedSubtype();
    } else if (area.includes('estatistica')) {
      route = '/matematica/estatistica';
      groupedSubtype();
    } else if (area.includes('cinetica')) {
      route = '/fisica/cinetica';
      groupedSubtype();
    } else if (area.includes('dinamica')) {
      route = '/fisica/dinamica';
      groupedSubtype();
    } else if (area.includes('energia')) {
      route = '/fisica/energia';
      groupedSubtype();
    } else if (
      key.includes('termologia') ||
      has('termologia') ||
      key.includes('ponto-de-orvalho') ||
      has('ponto-de-orvalho') ||
      has('pontodeorvalho')
    ) {
      route = '/fisica/termologia/ponto-de-orvalho';
    } else if (area.includes('concentracao')) {
      route = '/quimica/concentracao';
      groupedSubtype();
    } else if (key.includes('estequiometria') || has('estequiometria')) {
      route = '/quimica/estequiometria';
      if (parts[2]) state.subtype = parts[2];
    } else if (key.includes('termoquimica') || has('termoquimica')) {
      route = '/quimica/termoquimica';
      if (parts[2]) state.subtype = parts[2];
    } else if (key.includes('solucoes') || has('solucoes')) {
      route = '/solucoes';
      if (parts[2]) state.subtype = parts[2];
    } else if (key.includes('funcaopersonalizada') || has('funcaopersonalizada')) {
      const fnId = state.initialValues?.id;
      route = fnId
        ? `/funcoes-personalizadas?id=${encodeURIComponent(String(fnId))}`
        : '/funcoes-personalizadas';
    }

    if (route) {
      navigate(route, { state });
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleDelete = async (id) => {
    if (!window.confirm('Remover este item do histórico?')) return;
    setBusy(true);
    try {
      await deleteHistoricoItem(id);
      setHistorico(prev => prev.filter(i => (i._id || i.id) !== id));
      speak('Item removido do histórico');
    } catch (err) {
      console.error('Historico: operação falhou', err?.code || 'UNKNOWN');
      setError(err?.message || 'Erro ao remover item');
    } finally {
      setBusy(false);
    }
  };

  const [copiedId, setCopiedId] = useState(null);

  const copyCard = async (item) => {
    try {
      const text = `valores: ${item.valores || ''}\nresultado: ${formatResult(item.resultado)}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopiedId(item._id || item.id || item._key || Date.now());
      speak('Conteúdo copiado');
      setTimeout(() => setCopiedId(null), 1800);
    } catch (err) {
      console.error('Historico: operação falhou', err?.code || 'UNKNOWN');
      setError('Erro ao copiar');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Remover todo o histórico? Esta ação não pode ser desfeita.')) return;
    setBusy(true);
    try {
      await clearHistorico();
      setHistorico([]);
      speak('Histórico limpo');
    } catch (err) {
      console.error('Historico: operação falhou', err?.code || 'UNKNOWN');
      setError(err?.message || 'Erro ao limpar histórico');
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="container mt-5">
        <div className="row justify-content-center">
          <div className="col-12 col-md-8 text-center">
            <h1 className="h3 mb-3">Histórico</h1>
            <div className="alert alert-info">
              Você precisa estar logado para ver seu histórico.{' '}
              <Link to="/login" className="fw-bold">Ir para Login</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-12 col-md-10">
          <div className="historico-header mb-3">
            <h1>Histórico de operações</h1>
            <div className="historico-actions">
              <div style={{ position: 'relative' }}>
                <button ref={exportBtnRef} className="btn btn-outline-secondary me-2" onClick={e => {
                  try {
                    const rect = exportBtnRef.current && exportBtnRef.current.getBoundingClientRect();
                    if (rect) setExportPos({ top: rect.bottom + 8, left: rect.left });
                  } catch (err) {}
                  setExportOpen(o => !o);
                }} disabled={busy || loading || historico.length === 0}>Exportar</button>
                {exportOpen && (
                  <div className="export-menu card p-2" style={{ position: 'fixed', top: exportPos?.top || 100, left: exportPos?.left || '50%', zIndex: 1050, minWidth: 220 }}>
                    <button className="btn btn-sm btn-light w-100 mb-1" onClick={copyAsJSON}>Copiar JSON (área de transferência)</button>
                    <button className="btn btn-sm btn-light w-100 mb-1" onClick={exportAsJSON}>Baixar JSON</button>
                    <button className="btn btn-sm btn-light w-100" onClick={exportAsCSV}>Baixar CSV</button>
                  </div>
                )}
              </div>
              <button className="btn btn-outline-secondary me-2" onClick={load} disabled={loading || busy}>Atualizar</button>
              <button className="btn btn-danger" onClick={handleClearAll} disabled={busy || loading || historico.length === 0}>Limpar tudo</button>
            </div>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          {historico.length === 0 ? (
            <div className="card p-4 text-center">
              <div className="card-body">Nenhuma operação registrada ainda.</div>
            </div>
          ) : (
            <div className="list-group">
              {historico.map(item => {
                const id = item._id || item.id || item._key || '';
                const when = item.data || item.date || item.createdAt || item.created_at || null;
                const dateText = when ? new Date(when).toLocaleString() : '';
                return (
                  <div key={id} className="list-group-item d-flex justify-content-between align-items-start">
                    <div className="historico-item-content">
                      <div className="fw-bold">{historyTitle(item.tipo)}</div>
                      <div className="text-muted small">{historyValues(item.valores)}</div>
                      <div className="mt-1">Resultado: <strong>{formatResult(item.resultado)}</strong></div>
                      {dateText && <div className="text-muted small mt-1">{dateText}</div>}
                    </div>
                    <div className="historico-item-actions">
                      <button type="button" className="btn btn-sm historico-btn historico-copy" title="Copiar valores e resultado" aria-label={`Copiar valores e resultado: ${historyTitle(item.tipo)}`} onClick={() => copyCard(item)}>
                        <FaClipboard aria-hidden="true" />
                      </button>
                      <button type="button" className="btn btn-sm historico-btn historico-open" title="Abrir (duplo clique também funciona)" aria-label={`Abrir calculadora com estes valores: ${historyTitle(item.tipo)}`} onClick={() => handleOpen(item)} onDoubleClick={() => handleOpen(item)}>
                        <FaExternalLinkAlt aria-hidden="true" />
                      </button>
                      <button type="button" className="btn btn-sm historico-btn historico-delete" title="Remover" aria-label={`Remover do histórico: ${historyTitle(item.tipo)}${dateText ? `, ${dateText}` : ''}`} onClick={() => handleDelete(id)} disabled={busy}>
                        <FaTrash aria-hidden="true" />
                      </button>
                      {copiedId && copiedId === (item._id || item.id || item._key) && (
                        <span className="text-success small ms-2">Copiado!</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Historico;
