/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Ramos da camada não visual (domínio, configuração e clientes HTTP).
import { resolveApiConfig } from '../config/resolveApiConfig';
import { getCalculatorByResourceId, getCalculatorByKey, getCalculatorRoute } from '../constants/calculatorCatalog';
import * as accountRules from '../domain/accountRules';
import { formatResult } from '../domain/formatResult';
import { historyTitle, historyValues } from '../domain/historyLabel';
import { parseDecimal, parseNumberList } from '../domain/numberList';
import { isMeasurementStale, validateDewPointInputs, groupMeasurementsByEvent, pairDewPointFromEvent } from '../domain/iot/dewPointPairing';
import ChemistryRepository from '../domain/repositories/ChemistryRepository';
import MathRepository from '../domain/repositories/MathRepository';
import PhysicsRepository from '../domain/repositories/PhysicsRepository';
import UserRepository from '../domain/repositories/UserRepository';
import CalcularAnaliseComb from '../domain/usecases/CalcularAnaliseComb';
import CalcularCinetica from '../domain/usecases/CalcularCinetica';
import CalcularDinamica from '../domain/usecases/CalcularDinamica';
import CalcularFuncao from '../domain/usecases/CalcularFuncao';
import RegisterUser from '../domain/usecases/RegisterUser';
import * as tts from '../hooks/useTTS';
import apiClient from '../infrastructure/api/apiClient';
import mathApiClient from '../infrastructure/api/mathApiClient';
import ChemistryApiRepository from '../infrastructure/api/ChemistryApiRepository';
import PhysicsApiRepository from '../infrastructure/api/PhysicsApiRepository';
import MathApiRepository from '../infrastructure/api/MathApiRepository';
import UserApiRepository from '../infrastructure/api/UserApiRepository';
import * as customFunctions from '../infrastructure/api/customFunctionsClient';
import * as favorites from '../infrastructure/api/favoritesClient';
import * as historico from '../infrastructure/api/historicoClient';
import { httpErrorMessage } from '../infrastructure/api/httpErrorMessage';
import { iotApi } from '../infrastructure/api/iotApi';
import { getApiError, unwrapMathData } from '../infrastructure/api/mathApiResponse';
import { readUserCache, cacheUser, syncHistory } from '../infrastructure/api/userCache';

const ok = (data) => ({ status: 200, data });

afterEach(() => {
  jest.restoreAllMocks();
  localStorage.clear();
});

describe('configuração e catálogo', () => {
  test('resolveApiConfig sem ambiente e com URL inválida', () => {
    expect(resolveApiConfig()).toEqual({ mathApiUrl: 'http://localhost:8080', loginApiUrl: 'http://localhost:8081' });
    expect(() => resolveApiConfig({ REACT_APP_API_MATH_URL: 'nao url' })).toThrow('URL inválida em REACT_APP_API_MATH_URL.');
  });

  test('catálogo sem chave ou com chave inexistente', () => {
    expect(getCalculatorByResourceId('')).toBeNull();
    expect(getCalculatorByKey('')).toBeNull();
    expect(getCalculatorByKey('nao-existe')).toBeNull();
    expect(getCalculatorRoute('nao-existe')).toBeNull();
  });
});

describe('domínio', () => {
  test('accountRules', () => {
    expect(accountRules.normalizeName()).toBe('');
    expect(accountRules.normalizeEmail()).toBe('');
    expect(accountRules.nameProblem('')).toBe('Informe seu nome.');
    expect(accountRules.nameProblem('a'.repeat(101))).toMatch('no máximo');
    expect(accountRules.emailProblem('')).toBe('Informe seu e-mail.');
    expect(accountRules.passwordProblem(undefined)).toBe('Informe uma senha.');
    expect(accountRules.passwordProblem('é'.repeat(40))).toMatch('longa demais');
    expect(accountRules.passwordProblem('€'.repeat(30))).toMatch('longa demais');
    expect(accountRules.passwordProblem('😀'.repeat(20))).toMatch('longa demais');
  });

  test('formatResult', () => {
    expect(formatResult(Infinity)).toBe('infinito');
    expect(formatResult(-Infinity)).toBe('−infinito');
    expect(formatResult(NaN)).toBe('indefinido');
    expect(formatResult('')).toBe('—');
    expect(formatResult(false)).toBe('Não');
    expect(formatResult([])).toBe('nenhum valor');
    expect(formatResult({})).toBe('—');
    expect(formatResult(Symbol.for('x'))).toBe('Symbol(x)');
    expect(formatResult(10n)).toBe('10');
  });

  test('historyLabel', () => {
    expect(historyTitle('')).toBe('Cálculo');
    expect(historyTitle()).toBe('Cálculo');
    expect(historyTitle('FuncaoPersonalizada:')).toBe('Função personalizada · sem nome');
    expect(historyTitle('funcao1')).toMatch(/^Função · /);
    expect(historyTitle('alguma_coisaNova')).toBe('Alguma coisa nova');
    expect(historyTitle('Fisica:Termologia:Ponto de orvalho')).toBe('Ponto de orvalho');
    expect(historyTitle('desconhecida:sub_tipo')).toBe('Desconhecida · Sub tipo');
    expect(historyTitle('x::-')).toBe('X · ');
    expect(historyTitle(':-:a')).toBe(' · A');
    expect(historyValues('')).toBe('');
    expect(historyValues()).toBe('');
  });

  test('numberList', () => {
    expect(parseDecimal(1)).toBeNull();
    expect(parseDecimal('1e999')).toBeNull();
    expect(parseNumberList()).toBeNull();
    expect(parseNumberList(null)).toBeNull();
  });

  test('dewPointPairing', () => {
    expect(isMeasurementStale(Date.now())).toBe(false);
    expect(validateDewPointInputs('abc', 50).reason).toMatch('finita');
    expect(validateDewPointInputs(20, null).reason).toMatch('umidade relativa numérica válida');
    const base = { deviceId: 'd', timestamp: new Date().toISOString() };
    const temp = (extra = {}) => ({ ...base, sensorId: 't', sensorTipo: 'temperatura', unidade: 'C', valor: 20, metadata: { eventId: 'e1' }, ...extra });
    const hum = (extra = {}) => ({ ...base, sensorId: 'h', sensorTipo: 'umidade', unidade: '%', valor: 60, metadata: { eventId: 'e1' }, ...extra });
    expect(pairDewPointFromEvent([temp({ unidade: undefined }), hum()], 'd').reason).toMatch('(ausente)');
    expect(pairDewPointFromEvent([temp(), hum({ unidade: 'g' })], 'd').reason).toMatch('Unidade de umidade inválida (g)');
    expect(pairDewPointFromEvent([temp(), hum({ unidade: undefined })], 'd').reason).toMatch('Unidade de umidade inválida (ausente)');
    expect(pairDewPointFromEvent([temp(), hum({ unidade: 5 })], 'd').reason).toMatch('Unidade de umidade');
    expect(pairDewPointFromEvent([temp({ timestamp: undefined }), hum()], 'd').ageMinutes).toBeGreaterThanOrEqual(0);
    expect(pairDewPointFromEvent([temp({ timestamp: undefined }), hum({ timestamp: undefined })], 'd').ageMinutes).toBeNull();
    expect(pairDewPointFromEvent([temp({ timestamp: undefined, sensorTipo: undefined, sensorId: 'dht22-temperatura' }), hum({ timestamp: 'x', sensorTipo: undefined, sensorId: 'dht22-umidade' })], 'd').ageMinutes).toBeNull();
    expect(pairDewPointFromEvent([temp({ metadata: { eventId: 'e1', requestId: 'r' } }), hum()], 'd').origin).toBe('READ_ONCE');
    expect(pairDewPointFromEvent([temp(), hum({ metadata: { eventId: 'e1', requestId: 'r' } })], 'd').origin).toBe('READ_ONCE');
    expect(pairDewPointFromEvent([temp(), hum()], 'd', null).valid).toBe(true);
    expect(pairDewPointFromEvent([temp(), hum()], 'd', { eventId: 'outro' }).reason).toMatch('não encontrado');
    const groups = groupMeasurementsByEvent([
      null,
      temp({ metadata: { eventId: ' ' } }),
      temp({ metadata: {} }),
      { ...temp(), timestamp: undefined },
      { ...hum(), timestamp: 'invalido' },
      temp({ metadata: { eventId: 'e2' }, timestamp: undefined }),
      hum({ metadata: { eventId: 'e2' }, timestamp: '2026-01-01T00:00:00Z' }),
    ], 'd');
    expect(groups.map((g) => g.eventId).sort()).toEqual(['e1', 'e2']);
    expect(groups.find((g) => g.eventId === 'e1').timestamp).toBe('invalido');
  });
});

describe('repositórios e casos de uso', () => {
  test('interfaces lançam "Not implemented"', async () => {
    const calls = [
      () => new ChemistryRepository().calcular(),
      () => new MathRepository().calcularFuncao(), () => new MathRepository().calcularEstatistica(),
      () => new MathRepository().calcularAnaliseComb(), () => new MathRepository().calcularMatriz(),
      () => new PhysicsRepository().calcularCinetica(), () => new PhysicsRepository().calcularDinamica(),
      () => new PhysicsRepository().calcularEnergia(),
      () => new UserRepository().register(), () => new UserRepository().login(),
      () => new UserRepository().updateProfile(), () => new UserRepository().changePassword(),
    ];
    for (const call of calls) await expect(call()).rejects.toThrow('Not implemented');
  });

  test('casos de uso delegam ao repositório', async () => {
    const repo = { calcularAnaliseComb: async () => 1, calcularCinetica: async () => 2, calcularDinamica: async () => 3, calcularFuncao: async () => 4, register: async () => 5 };
    await expect(new CalcularAnaliseComb(repo).execute({})).resolves.toBe(1);
    await expect(new CalcularCinetica(repo).execute({})).resolves.toBe(2);
    await expect(new CalcularDinamica(repo).execute({})).resolves.toBe(3);
    await expect(new CalcularFuncao(repo).execute({})).resolves.toBe(4);
    await expect(new RegisterUser(repo).execute({ senha: 'a', confirmarSenha: 'b' })).rejects.toThrow('não coincidem');
    await expect(new RegisterUser(repo).execute({ senha: 'a', confirmarSenha: 'a' })).resolves.toBe(5);
  });
});

describe('useTTS', () => {
  test('fala com opções, sem suporte e com erro no localStorage', () => {
    const speak = jest.fn();
    const cancel = jest.fn(() => { throw new Error('x'); });
    window.speechSynthesis = { speak, cancel };
    window.SpeechSynthesisUtterance = function Utter(text) { this.text = text; };
    global.SpeechSynthesisUtterance = window.SpeechSynthesisUtterance;
    if (tts.isEnabled()) tts.toggleTTS();
    tts.speak('nada');
    expect(speak).not.toHaveBeenCalled();
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('cheio'); });
    expect(tts.toggleTTS()).toBe(true);
    tts.speak(undefined);
    expect(speak.mock.calls[0][0]).toMatchObject({ text: '', lang: 'pt-BR', rate: 1, pitch: 1 });
    tts.speak('oi', { lang: 'en', rate: 2, pitch: 0.5, voice: 'v' });
    expect(speak.mock.calls[1][0]).toMatchObject({ lang: 'en', rate: 2, pitch: 0.5, voice: 'v' });
    tts.stop();
    const saved = window.speechSynthesis;
    delete window.speechSynthesis;
    tts.speak('sem suporte');
    tts.stop();
    window.speechSynthesis = saved;
    expect(tts.toggleTTS()).toBe(false);
  });
});

describe('clientes HTTP', () => {
  test('ChemistryApiRepository', async () => {
    const post = jest.spyOn(mathApiClient, 'post').mockResolvedValue(ok({ success: true, data: { resultado: 1 } }));
    const repo = new ChemistryApiRepository();
    await repo.calcular();
    expect(post.mock.calls[0][0]).toMatch(/\/solucoes$/);
    await repo.calcular({ action: 'densidade' });
    expect(post.mock.calls[1][1]).toEqual({});
    await repo.calcularEstequiometria();
    expect(post.mock.calls[2][0]).toMatch(/\/estequiometria$/);
    await repo.calcularTermoquimica({ action: '/calor-sensivel' });
    await repo.calcularTermoquimica();
    post.mock.calls.pop();
    expect(post.mock.calls[3][0]).toMatch(/\/termoquimica\/calor-sensivel$/);
    post.mockRejectedValueOnce(new Error('rede'));
    await expect(repo.calcularEstequiometria({ action: 'x' })).rejects.toThrow('rede');
    post.mockRejectedValueOnce(Object.assign(new Error(''), { response: { data: {} } }));
    await expect(repo.calcularEstequiometria({ action: 'x' })).rejects.toThrow('Erro ao chamar');
  });

  test('PhysicsApiRepository', async () => {
    const post = jest.spyOn(mathApiClient, 'post').mockResolvedValue(ok({ success: true, data: { resultado: 1 } }));
    const repo = new PhysicsApiRepository();
    await repo.calcularCinetica();
    await repo.calcularDinamica();
    await repo.calcularEnergia();
    await repo.calcularTermologia();
    expect(post.mock.calls.map((c) => c[0].split('/').slice(-1)[0])).toEqual(['cinetica', 'dinamica', 'energia', 'ponto-de-orvalho']);
    expect(post.mock.calls.every((c) => typeof c[1] === 'object')).toBe(true);
    post.mockRejectedValueOnce(Object.assign(new Error('falhou'), { response: { data: {} } }));
    await expect(repo.calcularTermologia({ data: {} })).rejects.toThrow('falhou');
    post.mockRejectedValueOnce(Object.assign(new Error(''), { response: { data: {} } }));
    await expect(repo.calcularTermologia()).rejects.toThrow('Erro ao chamar');
    post.mockRejectedValueOnce(new Error('rede'));
    await expect(repo.calcularTermologia()).rejects.toThrow('rede');
  });

  test('MathApiRepository', async () => {
    const post = jest.spyOn(mathApiClient, 'post').mockResolvedValue(ok({ success: true, data: { resultado: 7 } }));
    const repo = new MathApiRepository();
    await repo.calcularFuncao({ data: {} });
    await repo.calcularFuncao({ tipo: 'funcao2', data: {} });
    await repo.calcularFuncao({ tipo: 'Linear', data: {} });
    await repo.calcularEstatistica({ tipo: 'media', data: { valores: [1] } });
    for (const tipo of [undefined, 'permutacao', 'combinacao', 'arranjo', 'arranjoRep', 'outro']) await repo.calcularAnaliseComb({ tipo, data: {} });
    await expect(repo.calcularFinanceiro()).rejects.toThrow('obrigatório');
    await expect(repo.calcularFinanceiro({})).rejects.toThrow('obrigatório');
    for (const tipo of ['variacao', 'variacao-percentual', 'juros-simples', 'juros-compostos', 'outro']) await repo.calcularFinanceiro({ tipo, data: {} });
    await expect(repo.calcularMatriz()).rejects.toThrow('obrigatório');
    await expect(repo.calcularMatriz({})).rejects.toThrow('obrigatório');
    for (const operacao of ['adicao', 'subtracao', 'multiplicacao', 'outra']) await repo.calcularMatriz({ operacao, a: [[1]], b: [[1]] });
    const urls = post.mock.calls.map((c) => c[0].replace(/^.*?\/\/[^/]+/, ''));
    expect(urls).toEqual([
      '/funcao/', '/funcao/quadratica', '/funcao/linear', '/estatistica/media',
      '/analise/', '/analise/fatorial', '/analise/combinacao', '/analise/arranjo', '/analise/arranjorep', '/analise/outro',
      '/financeiro/variacao', '/financeiro/variacao-percentual', '/financeiro/juros/simples', '/financeiro/juros/compostos', '/financeiro/outro',
      '/matriz/soma', '/matriz/subtracao', '/matriz/multiplicacao', '/matriz/outra',
    ]);
  });

  test('UserApiRepository: conta e histórico', async () => {
    jest.spyOn(apiClient, 'delete').mockResolvedValueOnce({ data: 'apagado' }).mockResolvedValueOnce({ data: { data: [] } }).mockResolvedValueOnce({ data: 'ok' }).mockResolvedValueOnce({ data: { data: [1] } }).mockResolvedValueOnce({ data: 'ok2' });
    jest.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: { data: 'h' } }).mockResolvedValueOnce({ data: 'cru' });
    jest.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: { data: [1] } }).mockResolvedValueOnce({ data: {} });
    const repo = new UserApiRepository();
    await expect(repo.deleteAccount('1')).resolves.toBe('apagado');
    await expect(repo.addHistorico({ tipo: 't' })).resolves.toBe('h');
    await expect(repo.addHistorico({ tipo: 't' })).resolves.toBe('cru');
    await expect(repo.getHistorico()).resolves.toEqual([1]);
    await expect(repo.getHistorico()).resolves.toEqual([]);
    await expect(repo.clearHistorico()).resolves.toEqual([]);
    await expect(repo.clearHistorico()).resolves.toBe('ok');
    await expect(repo.deleteHistoricoItem('1')).resolves.toEqual([1]);
    await expect(repo.deleteHistoricoItem('1')).resolves.toBe('ok2');
  });

  test('customFunctionsClient', async () => {
    jest.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: { data: [{ _id: 'a' }, null] } }).mockResolvedValueOnce({}).mockResolvedValueOnce({ data: { id: 'b' } }).mockResolvedValueOnce({ data: { data: {} } });
    jest.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: { id: 'c' } }).mockResolvedValueOnce({ data: { valida: true } }).mockResolvedValueOnce({ data: { data: { valida: true } } }).mockResolvedValueOnce({ data: { resultado: 1 } }).mockResolvedValueOnce({ data: { data: { resultado: 2 } } });
    jest.spyOn(apiClient, 'patch').mockResolvedValueOnce({ data: 'texto' });
    jest.spyOn(apiClient, 'delete').mockResolvedValueOnce({});
    await expect(customFunctions.listCustomFunctions()).resolves.toEqual([{ _id: 'a', id: 'a' }, null]);
    await expect(customFunctions.listCustomFunctions()).resolves.toEqual([]);
    await expect(customFunctions.getCustomFunction('b')).resolves.toEqual({ id: 'b' });
    await expect(customFunctions.getCustomFunction('vazio')).resolves.toEqual({ id: '' });
    await expect(customFunctions.createCustomFunction({})).resolves.toEqual({ id: 'c' });
    await expect(customFunctions.updateCustomFunction('c', {})).resolves.toBe('texto');
    await expect(customFunctions.deleteCustomFunction('c')).resolves.toBeUndefined();
    await expect(customFunctions.validateCustomFunction({ formula: 'x' })).resolves.toEqual({ valida: true });
    expect(apiClient.post.mock.calls[1][1]).toEqual({ formula: 'x', parametros: [] });
    await expect(customFunctions.validateCustomFunction({ formula: 'x', parametros: [{ nome: 'x' }] })).resolves.toEqual({ valida: true });
    await expect(customFunctions.executeCustomFunction('c')).resolves.toEqual({ resultado: 1 });
    expect(apiClient.post.mock.calls[3][1]).toEqual({ valores: {} });
    await expect(customFunctions.executeCustomFunction('c', { x: 1 })).resolves.toEqual({ resultado: 2 });
  });

  test('favoritesClient', async () => {
    jest.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: { data: [{ _id: 'a' }, 'x'] } }).mockResolvedValueOnce(undefined);
    jest.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: { data: { id: 'f' } } }).mockResolvedValueOnce({ data: { id: '' } }).mockResolvedValueOnce({ data: {} });
    jest.spyOn(apiClient, 'delete').mockResolvedValueOnce({});
    await expect(favorites.listFavorites()).resolves.toEqual([{ _id: 'a', id: 'a' }, 'x']);
    await expect(favorites.listFavorites()).resolves.toEqual([]);
    await favorites.addFavorite({ resourceId: 'r', descricao: 'd', metadata: Object.create(null) });
    expect(apiClient.post.mock.calls[0][1]).toEqual({ resourceId: 'r', resourceType: undefined, nome: undefined, descricao: 'd', metadata: {} });
    await favorites.addFavorite({ metadata: new Date() });
    expect(apiClient.post.mock.calls[1][1]).not.toHaveProperty('metadata');
    await favorites.addFavorite();
    for (const metadata of [null, [1], 'x']) {
      apiClient.post.mockResolvedValueOnce({ data: {} });
      await favorites.addFavorite({ metadata });
    }
    expect(apiClient.post.mock.calls.slice(2).every((c) => !('metadata' in c[1]))).toBe(true);
    await expect(favorites.removeFavorite('f')).resolves.toBeUndefined();
  });

  test('historicoClient: sincroniza, troca de usuário e falhas', async () => {
    const owner = () => localStorage.setItem('ceos_user', JSON.stringify({ id: 'u1' }));
    const events = [];
    const listener = (e) => events.push(e.detail);
    window.addEventListener('ceos:toast', listener);
    owner();
    jest.spyOn(apiClient, 'post').mockResolvedValue({ data: { data: 'salvo' } });
    jest.spyOn(apiClient, 'delete').mockResolvedValue({ data: 'removido' });
    const get = jest.spyOn(apiClient, 'get').mockResolvedValue({ data: { data: [{ id: 'h' }] } });
    await expect(historico.saveHistorico({ tipo: 't' })).resolves.toEqual([{ id: 'h' }]);
    await expect(historico.clearHistorico()).resolves.toEqual([{ id: 'h' }]);
    await expect(historico.deleteHistoricoItem('h')).resolves.toEqual([{ id: 'h' }]);
    get.mockResolvedValueOnce({ data: {} });
    await expect(historico.fetchHistorico()).resolves.toEqual([]);

    // Usuário trocado durante a chamada: nada é sincronizado.
    const switchUser = async () => { localStorage.setItem('ceos_user', JSON.stringify({ id: 'u2' })); return { data: {} }; };
    owner();
    apiClient.post.mockImplementationOnce(switchUser);
    await expect(historico.saveHistorico({})).resolves.toEqual([]);
    owner();
    apiClient.delete.mockImplementationOnce(switchUser);
    await expect(historico.clearHistorico()).resolves.toEqual([]);
    owner();
    apiClient.delete.mockImplementationOnce(switchUser);
    await expect(historico.deleteHistoricoItem('h')).resolves.toEqual([]);
    owner();
    get.mockImplementationOnce(async () => { localStorage.setItem('ceos_user', JSON.stringify({ id: 'u2' })); return { data: { data: [1] } }; });
    await expect(historico.fetchHistorico()).resolves.toEqual([]);

    // Sem usuário em cache, o histórico buscado não é sincronizado.
    localStorage.clear();
    await expect(historico.saveHistorico({})).resolves.toEqual([]);
    await expect(historico.clearHistorico()).resolves.toEqual([]);
    await expect(historico.deleteHistoricoItem('h')).resolves.toEqual([]);

    // Falha ao buscar após salvar devolve a resposta do servidor e avisa.
    owner();
    get.mockRejectedValue(Object.assign(new Error('x'), { response: { data: { error: 'falha api' } } }));
    await expect(historico.fetchHistorico()).resolves.toEqual([]);
    get.mockRejectedValue(new Error('x'));
    await expect(historico.fetchHistorico()).resolves.toEqual([]);
    expect(events.some((d) => d.message === 'falha api')).toBe(true);
    expect(events.some((d) => d.message === 'Erro ao buscar histórico')).toBe(true);

    // Toasts que falham ao despachar não quebram o fluxo; fetch que lança cai no catch externo.
    const dispatch = jest.spyOn(window, 'dispatchEvent');
    jest.spyOn(historico, 'fetchHistorico');
    get.mockReset();
    get.mockResolvedValue({ data: { data: [] } });
    dispatch.mockImplementation((e) => { if (e.type === 'ceos:toast') throw new Error('toast'); return true; });
    await expect(historico.saveHistorico({})).resolves.toEqual([]);
    await expect(historico.clearHistorico()).resolves.toEqual([]);
    await expect(historico.deleteHistoricoItem('h')).resolves.toEqual([]);
    get.mockRejectedValue(new Error('x'));
    await expect(historico.fetchHistorico()).resolves.toEqual([]);
    dispatch.mockImplementation((e) => { if (e.type === 'ceos:historicoUpdated') throw new Error('sync'); if (e.type === 'ceos:toast') throw new Error('toast'); return true; });
    get.mockResolvedValue({ data: { data: [] } });
    apiClient.post.mockResolvedValueOnce({ data: { data: 'salvo' } }).mockResolvedValueOnce({ data: 'cru' });
    await expect(historico.saveHistorico({})).resolves.toBe('salvo');
    await expect(historico.saveHistorico({})).resolves.toEqual('cru');
    await expect(historico.clearHistorico()).resolves.toBe('removido');
    await expect(historico.deleteHistoricoItem('h')).resolves.toBe('removido');
    window.removeEventListener('ceos:toast', listener);
  });

  test('userCache', () => {
    localStorage.setItem('ceos_user', '{quebrado');
    expect(readUserCache()).toBeNull();
    localStorage.setItem('ceos_user', 'null');
    expect(readUserCache()).toBeNull();
    cacheUser({ id: 'u' });
    expect(readUserCache()).toEqual({ id: 'u', historico: [] });
    cacheUser(null);
    expect(localStorage.getItem('ceos_user')).toBeNull();
    expect(syncHistory('', [])).toBe(false);
  });

  test('httpErrorMessage, iotApi e mathApiResponse', async () => {
    expect(httpErrorMessage({})).toMatch(/conectar|conexão/i);
    expect(httpErrorMessage(undefined)).toMatch(/conectar|conexão/i);
    jest.spyOn(apiClient, 'get').mockRejectedValueOnce(new Error()).mockRejectedValueOnce(new Error('Request failed with status code 500')).mockRejectedValueOnce(new Error('timeout of 10ms'));
    await expect(iotApi.get('/x')).rejects.toThrow('');
    await expect(iotApi.get('/x')).rejects.toThrow('indisponível');
    await expect(iotApi.get('/x')).rejects.toThrow('Tempo de conexão esgotado');
    jest.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: 1 });
    await expect(iotApi.post('/x', {})).resolves.toBe(1);
    expect(apiClient.post.mock.calls[0][2]).toEqual({ headers: {} });
    jest.spyOn(apiClient, 'patch').mockResolvedValueOnce({ data: 2 });
    await expect(iotApi.patch('/x', {})).resolves.toBe(2);
    expect(getApiError({ data: { message: 'm' } }, 'f')).toBe('m');
    expect(getApiError(undefined, 'f')).toBe('f');
    expect(unwrapMathData({ status: 200, data: { success: true } }, 'f')).toEqual({ success: true });
  });

  test('apiClient: interceptadores', async () => {
    const { fulfilled, rejected } = apiClient.interceptors.response.handlers[0];
    expect(fulfilled('r')).toBe('r');
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado'); });
    await expect(rejected({ response: { status: 401, data: { error: { code: 'NO_TOKEN' } } }, config: { url: undefined, _ceosRetried: true } })).rejects.toBeDefined();
    await expect(rejected({ response: { status: 401, data: { error: { code: 'NO_TOKEN' } } }, config: { url: '/auth/me' } })).rejects.toBeDefined();
    jest.spyOn(apiClient, 'post').mockRejectedValueOnce({ response: { status: 400, data: { error: { code: 'MISSING_REFRESH_TOKEN' } } } });
    await expect(rejected({ response: { status: 401, data: {} }, config: {} })).rejects.toBeDefined();
  });
});
