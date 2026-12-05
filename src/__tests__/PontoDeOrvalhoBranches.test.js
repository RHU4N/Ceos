/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Ponto de orvalho: modo manual (roteiro comum) e modo IoT (dispositivos, eventos e leitura sob demanda).
import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { saveHistorico } from '../infrastructure/api/historicoClient';
import { iotApi } from '../infrastructure/api/iotApi';
import { LoadingProvider } from '../presentation/context/LoadingContext';
import PontoDeOrvalho from '../presentation/pages/PontoDeOrvalho';
import { runCalculatorScenario } from '../testUtils/calculatorHarness';
import { hoverAndFocusAll } from '../testUtils/interactions';

const mockPhysics = { calcularTermologia: jest.fn() };
jest.mock('../infrastructure/api/PhysicsApiRepository', () => function PhysicsRepo() { return mockPhysics; });
jest.mock('../infrastructure/api/historicoClient', () => ({ saveHistorico: jest.fn(async () => []) }));
jest.mock('../infrastructure/api/iotApi', () => ({ iotApi: { get: jest.fn(), post: jest.fn(), patch: jest.fn() } }));
let mockUser = null;
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../presentation/context/FavoritesContext', () => ({ useFavorites: () => ({ isFavorited: () => false, toggleFavorite: jest.fn() }) }));

const setUser = (u) => { mockUser = u; };
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); mockUser = null; });

const now = () => new Date().toISOString();
const reading = (deviceId, eventId, extra = {}) => [
  { _id: `${eventId}-t`, deviceId, sensorId: 'dht22-temperatura', sensorTipo: 'temperatura', unidade: 'C', valor: 25, timestamp: now(), metadata: { eventId }, ...extra },
  { _id: `${eventId}-h`, deviceId, sensorId: 'dht22-umidade', sensorTipo: 'umidade', unidade: '%', valor: 60, timestamp: now(), metadata: { eventId }, ...extra },
];
const devices = [
  { deviceId: 'dev-1', nome: 'Estação', status: 'ACTIVE', capacidades: { supportsOnDemand: true }, sensores: [{ sensorId: 'dht22-temperatura', nome: 'Temp', tipo: 'temperatura', unidade: 'C' }, { sensorId: 'bmp', nome: 'Pressão', tipo: 'pressao', unidade: 'hPa' }, { sensorId: 'x', tipo: 'umidade', unidade: '%' }, { nome: 'Sensor DHT22 extra', tipo: 'umidade', unidade: '%' }] },
  { deviceId: 'dev-2', nome: 'Sem sensores', status: 'REVOKED' },
  { deviceId: 'dev-3', nome: 'Histórico', status: 'ACTIVE', historyOnly: true, sensores: [] },
  { deviceId: 'dev-4', nome: 'Só push', status: 'ACTIVE', capacidades: { supportsOnDemand: false }, sensores: [] },
];

function routeIot({ devicesResponse = { data: devices }, measurementsResponse = { data: reading('dev-1', 'e1') }, request = {}, events = {} } = {}) {
  iotApi.get.mockImplementation(async (path) => {
    if (path === '/iot/devices') { if (devicesResponse instanceof Error) throw devicesResponse; return devicesResponse; }
    if (path === '/iot/measurements') { if (measurementsResponse instanceof Error) throw measurementsResponse; return measurementsResponse; }
    if (path.startsWith('/iot/requests/')) { const next = request.queue.shift(); if (next instanceof Error) throw next; return next; }
    if (path.startsWith('/iot/events/')) return events;
    return {};
  });
}

const renderIot = (search = '?fonte=iot') => render(
  <MemoryRouter initialEntries={[`/${search}`]}><LoadingProvider><PontoDeOrvalho /></LoadingProvider></MemoryRouter>,
);
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

test('modo manual: roteiro comum e valores do histórico', async () => {
  await runCalculatorScenario({
    Component: PontoDeOrvalho, calculate: mockPhysics.calcularTermologia, saveHistorico, setUser,
    state: { initialValues: { T: 20, UR: 50 } },
    result: { resultado: '9.3 °C', diferencaOrvalho: 10.7, formula: 'Td = ...', variaveis: { T: 20, UR: 50, a: 17.62, b: 243.12 }, substituicao: 'γ = ...', passos: ['passo 1', 'passo 2'], interpretacao: 'Ar seco' },
  });
  cleanup();
  const { unmount } = render(<MemoryRouter initialEntries={[{ pathname: '/', state: { initialValues: { temperatura: 21, umidadeRelativa: 55 } } }]}><LoadingProvider><PontoDeOrvalho /></LoadingProvider></MemoryRouter>);
  expect(screen.getByLabelText('Temperatura (°C)').value).toBe('21');
  unmount();
  render(<MemoryRouter initialEntries={[{ pathname: '/', state: { initialValues: {} } }]}><LoadingProvider><PontoDeOrvalho /></LoadingProvider></MemoryRouter>);
  expect(screen.getByLabelText('Temperatura (°C)').value).toBe('');
});

test('modo IoT sem usuário não carrega dispositivos', async () => {
  routeIot();
  renderIot();
  await flush();
  expect(iotApi.get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('tab', { name: 'Modo Manual' }));
  fireEvent.click(screen.getByRole('tab', { name: 'Modo IoT' }));
});

test('modo IoT: dispositivos, sensores, troca de dispositivo, cálculo e atualização', async () => {
  setUser({ id: 'u1' });
  routeIot();
  mockPhysics.calcularTermologia.mockResolvedValue({ resultado: '16.7 °C' });
  const { container } = renderIot();
  await flush();
  expect((await screen.findAllByText(/DHT22 preferencial/))[0]).toBeInTheDocument();
  hoverAndFocusAll(container);
  fireEvent.click(screen.getByRole('button', { name: /Calcular/ }));
  await flush();
  expect(mockPhysics.calcularTermologia).toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole('button', { name: /Atualizar/ })[0]);
  await flush();
  for (const id of ['dev-2', 'dev-3', 'dev-4']) {
    fireEvent.change(container.querySelector('#po-iot-device'), { target: { value: id } });
    await flush();
  }
  routeIot({ measurementsResponse: { data: 'inválido' } });
  fireEvent.change(container.querySelector('#po-iot-device'), { target: { value: 'dev-1' } });
  await flush();
  fireEvent.click(screen.getByRole('button', { name: /Calcular/ }));
  await flush();
  expect(container.querySelector('[role=alert]')).toBeInTheDocument();
  fireEvent.change(container.querySelector('#po-iot-device'), { target: { value: '' } });
  await flush();
  fireEvent.click(screen.getAllByRole('button', { name: /Atualizar/ })[0]);
  await flush();
});

test('modo IoT: falhas ao carregar dispositivos e medições', async () => {
  setUser({ id: 'u1' });
  routeIot({ devicesResponse: new Error('') });
  const first = renderIot();
  expect(await screen.findByText('Não foi possível carregar seus dispositivos IoT.')).toBeInTheDocument();
  first.unmount();
  routeIot({ devicesResponse: { data: 'x' } });
  const second = renderIot();
  await flush();
  second.unmount();
  routeIot({ devicesResponse: new Error('Dispositivos fora do ar') });
  const third = renderIot();
  expect(await screen.findByText('Dispositivos fora do ar')).toBeInTheDocument();
  third.unmount();
  routeIot({ measurementsResponse: new Error('') });
  const fourth = renderIot();
  expect(await screen.findByText('Não foi possível carregar as medições do dispositivo.')).toBeInTheDocument();
  fourth.unmount();
  routeIot({ measurementsResponse: new Error('Medições fora do ar') });
  renderIot();
  expect(await screen.findByText('Medições fora do ar')).toBeInTheDocument();
});

test('modo IoT: respostas que chegam depois de sair da página são ignoradas', async () => {
  setUser({ id: 'u1' });
  let release;
  iotApi.get.mockImplementation(() => new Promise((r) => { release = r; }));
  const view = renderIot();
  view.unmount();
  await act(async () => release({ data: devices }));
  let fail;
  iotApi.get.mockImplementation(() => new Promise((_, r) => { fail = r; }));
  const again = renderIot();
  again.unmount();
  await act(async () => fail(new Error('tarde')));
  routeIot();
  const third = renderIot();
  await flush();
  let releaseMeasurements;
  iotApi.get.mockImplementation(() => new Promise((r) => { releaseMeasurements = r; }));
  fireEvent.click(screen.getAllByRole('button', { name: /Atualizar/ })[0]);
  third.unmount();
  await act(async () => releaseMeasurements({ data: [] }));
});

describe('leitura sob demanda (READ_ONCE)', () => {
  const start = async (queue, { post = { data: { requestId: 'r1', status: 'QUEUED' } }, events = { data: reading('dev-1', 'e9') } } = {}) => {
    setUser({ id: 'u1' });
    routeIot({ request: { queue }, events });
    iotApi.post.mockImplementation(async () => { if (post instanceof Error) throw post; return post; });
    const view = renderIot();
    await flush();
    await screen.findAllByText(/DHT22 preferencial/);
    const button = screen.getAllByRole('button', { name: /nova leitura/i })[0];
    jest.useFakeTimers();
    await act(async () => { fireEvent.click(button); });
    await flush();
    await tick();
    return view;
  };
  async function tick() { await act(async () => { jest.advanceTimersByTime(2600); }); await flush(); }

  test('fila → medindo → concluída com evento', async () => {
    await start([{ data: { status: 'QUEUED' } }, { data: {} }, { data: { status: 'COMPLETED', resultEventId: 'e9' } }]);
    await tick();
    await tick();
    expect(await screen.findByText('Nova leitura carregada com sucesso.')).toBeInTheDocument();
  });

  test('concluída sem evento recarrega medições; resposta direta sem envelope', async () => {
    await start([{ status: 'COMPLETED' }], { post: { requestId: 'r2', status: 'DESCONHECIDO' } });
    expect(await screen.findByText('Nova leitura carregada com sucesso.')).toBeInTheDocument();
  });

  test('concluída com evento sem linhas', async () => {
    await start([{ data: { status: 'COMPLETED', resultEventId: 'e9' } }], { events: { data: null } });
    expect(await screen.findByText('Nova leitura carregada com sucesso.')).toBeInTheDocument();
  });

  test.each([
    [{ data: { status: 'FAILED', errorCode: 'DEVICE_TIMEOUT' } }, 'não respondeu dentro do prazo'],
    [{ data: { status: 'EXPIRED' } }, 'Expirado'],
    [{ data: { status: 'CANCELLED' } }, 'Cancelado'],
  ])('termina com falha %p', async (status, message) => {
    await start([status]);
    expect(await screen.findByText(new RegExp(message))).toBeInTheDocument();
  });

  test('status desconhecido encerra a espera; erro ao consultar com e sem mensagem', async () => {
    await start([{ data: { status: 'OUTRO' } }]);
    await tick();
    jest.useRealTimers();
    await start([new Error('')]);
    expect(await screen.findByText('Erro ao consultar o status da leitura IoT.')).toBeInTheDocument();
    jest.useRealTimers();
    await start([new Error('consulta caiu')]);
    expect(await screen.findByText('consulta caiu')).toBeInTheDocument();
  });

  test('falhas ao criar a solicitação', async () => {
    await start([], { post: { data: {} } });
    expect(await screen.findByText('Resposta inválida ao criar solicitação de leitura.')).toBeInTheDocument();
    jest.useRealTimers();
    await start([], { post: new Error('') });
    expect(await screen.findByText('Não foi possível solicitar leitura ao dispositivo.')).toBeInTheDocument();
  });

  test('sair da página durante a consulta interrompe a espera', async () => {
    const view = await start([{ data: { status: 'QUEUED' } }]);
    view.unmount();
    await tick();
    let release;
    jest.useRealTimers();
    const second = await start([]);
    iotApi.get.mockImplementation(() => new Promise((r) => { release = r; }));
    await tick();
    second.unmount();
    await act(async () => release({ data: { status: 'COMPLETED', resultEventId: 'e9' } }));
  });

  test('volta ao modo manual durante a espera', async () => {
    await start([{ data: { status: 'QUEUED' } }]);
    fireEvent.click(screen.getByRole('tab', { name: 'Modo Manual' }));
    await tick();
  });
});

test('seleção de evento: incompleto, sem DHT22 e leitura antiga; UUID nativo', async () => {
  setUser({ id: 'u1' });
  const old = new Date(Date.now() - 3600000).toISOString();
  const rows = [
    { deviceId: 'dev-1', sensorId: 't', sensorTipo: 'temperatura', unidade: 'C', valor: 20, timestamp: old, metadata: { eventId: 'velho' } },
    { deviceId: 'dev-1', sensorId: 'h', sensorTipo: 'umidade', unidade: '%', valor: 50, timestamp: old, metadata: { eventId: 'velho' } },
    { deviceId: 'dev-1', sensorId: 't', sensorTipo: 'temperatura', unidade: 'C', valor: 20, timestamp: now(), metadata: { eventId: 'so-temp' } },
  ];
  routeIot({ measurementsResponse: { data: rows }, request: { queue: [] } });
  const { container } = renderIot();
  await flush();
  await screen.findAllByText(/DHT22 preferencial/);
  fireEvent.change(container.querySelector('#po-iot-event'), { target: { value: 'so-temp' } });
  fireEvent.change(container.querySelector('#po-iot-event'), { target: { value: 'velho' } });
  expect(container.textContent).toMatch(/Incompleto/);
  const original = global.crypto;
  global.crypto = { randomUUID: jest.fn(() => '11111111-1111-4111-8111-111111111111') };
  iotApi.post.mockRejectedValueOnce(new Error('x'));
  await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: /nova leitura/i })[0]); });
  expect(global.crypto.randomUUID).toHaveBeenCalled();
  global.crypto = original;
});

test('respostas atrasadas após sair: medições, evento, status e criação', async () => {
  setUser({ id: 'u1' });
  // medições rejeitadas depois de desmontar
  let rejectMeasurements;
  iotApi.get.mockImplementation((path) => (path === '/iot/devices' ? Promise.resolve({ data: devices }) : new Promise((_, r) => { rejectMeasurements = r; })));
  const a = renderIot();
  await flush();
  a.unmount();
  await act(async () => rejectMeasurements(new Error('tarde')));

  const begin = async (impl) => {
    routeIot({ request: { queue: [] } });
    const view = renderIot();
    await flush();
    await screen.findAllByText(/DHT22 preferencial/);
    impl();
    jest.useFakeTimers();
    await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: /nova leitura/i })[0]); });
    await flush();
    return view;
  };

  // criação rejeitada depois de desmontar
  let rejectPost;
  const b = await begin(() => iotApi.post.mockImplementation(() => new Promise((_, r) => { rejectPost = r; })));
  b.unmount();
  await act(async () => rejectPost(new Error('tarde')));
  jest.useRealTimers();

  // status rejeitado depois de desmontar
  let rejectStatus;
  const c = await begin(() => {
    iotApi.post.mockResolvedValue({ data: { requestId: 'r1', status: 'QUEUED' } });
  });
  iotApi.get.mockImplementation(() => new Promise((_, r) => { rejectStatus = r; }));
  await act(async () => { jest.advanceTimersByTime(2600); });
  c.unmount();
  await act(async () => rejectStatus(new Error('tarde')));
  jest.useRealTimers();

  // evento resolvido depois de desmontar
  let resolveEvent;
  const d = await begin(() => iotApi.post.mockResolvedValue({ data: { requestId: 'r1', status: 'QUEUED' } }));
  iotApi.get.mockImplementation((path) => (path.startsWith('/iot/requests/') ? Promise.resolve({ data: { status: 'COMPLETED', resultEventId: 'e9' } }) : new Promise((r) => { resolveEvent = r; })));
  await act(async () => { jest.advanceTimersByTime(2600); });
  await flush();
  d.unmount();
  await act(async () => resolveEvent({ data: [] }));
});
