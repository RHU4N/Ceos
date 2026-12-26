/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Meu IoT: abas, ações por dispositivo, edição, filtros de histórico, solicitações e resultado de leitura.
import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import IoTDashboard from '../presentation/iot/IoTDashboard';
import { iotApi } from '../infrastructure/api/iotApi';
import { deferred } from '../testUtils/interactions';

jest.setTimeout(30000);
jest.mock('../infrastructure/api/iotApi', () => ({ iotApi: { get: jest.fn(), post: jest.fn(), patch: jest.fn() } }));
let mockUser = { id: 'u1' };
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));

const sensores = [
  { sensorId: 'dht22-temperatura', nome: 'Temperatura', tipo: 'temperatura', unidade: 'C' },
  { sensorId: 'dht22-umidade', nome: 'Umidade', tipo: 'umidade', unidade: '%' },
];
const ativo = { deviceId: 'd1', nome: 'Estação', descricao: 'Sala', status: 'ACTIVE', conexao: 'CONECTADO', ultimaMedicao: '2026-01-01T00:00:00Z', modelo: 'ESP32', sensores, capacidades: { supportsOnDemand: true } };
const revogado = { deviceId: 'd2', nome: 'Antiga', status: 'REVOKED', conexao: 'REVOGADO', ultimaMedicao: null, tipoDispositivo: 'http-json', sensores: [sensores[0]], capacidades: {} };
const legado = { deviceId: 'd3', nome: 'Legado', status: 'LEGACY', legacy: true, sensores: [], capacidades: {} };
const historico = { deviceId: 'd4', nome: 'Arquivado', status: 'ARCHIVED', historyOnly: true, conexao: 'HISTORICO', sensores: [], capacidades: { supportsOnDemand: true } };
const reading = [
  { _id: 'm1', deviceId: 'd1', sensorId: 'dht22-temperatura', valor: 25, unidade: 'C', timestamp: '2026-01-01T00:00:00Z', metadata: { timestampOrigin: 'collectedAt', eventId: 'e1' } },
  { id: 'm2', deviceId: 'd1', sensorId: 'dht22-umidade', valor: 60, unidade: '%', timestamp: '2026-01-01T00:00:00Z', metadata: {} },
];

function route({ devices = [ativo, revogado, legado, historico], requests = [], events = { data: reading }, fail = {} } = {}) {
  iotApi.get.mockImplementation(async (path) => {
    if (fail[path]) throw fail[path];
    if (path === '/iot/devices') return { data: devices };
    if (path === '/iot/requests') return { data: { items: requests, pagination: { totalPages: 2 } } };
    if (path.endsWith('/dashboard')) return { data: [{ sensorId: 'dht22-temperatura', valor: 25, unidade: 'C', timestamp: '2026-01-01T00:00:00Z', metadata: { timestampOrigin: 'collectedAt' } }, { sensorId: 'dht22-umidade', valor: 60, unidade: '%', timestamp: '2026-01-01T00:00:00Z' }] };
    if (path.startsWith('/iot/events/')) return events;
    if (path.startsWith('/iot/requests/')) return fail.request || { data: { deviceId: 'd1', status: 'QUEUED' } };
    if (path === '/notifications') return { data: { items: [], pagination: { totalPages: 1 } } };
    return { data: reading, pagination: { page: 1, total: 2, totalPages: 2 } };
  });
}

const renderAt = (url = '/iot') => render(<MemoryRouter initialEntries={[url]}><IoTDashboard /></MemoryRouter>);
const flush = () => act(async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); });

beforeEach(() => { mockUser = { id: 'u1' }; window.confirm = jest.fn(() => true); });
afterEach(() => { jest.clearAllMocks(); jest.useRealTimers(); });

test('visitante vê convite para entrar', () => {
  mockUser = null;
  renderAt();
  expect(screen.getByText('Entre na sua conta')).toBeInTheDocument();
});

test('falha ao carregar dispositivos e painel', async () => {
  route({ fail: { '/iot/devices': new Error('sem dispositivos') } });
  const a = renderAt();
  expect(await screen.findByText('sem dispositivos')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Fechar'));
  a.unmount();
  route({ fail: { '/iot/requests': new Error('painel caiu') } });
  renderAt();
  expect(await screen.findByText('painel caiu')).toBeInTheDocument();
});

test('aba de dispositivos: cartões, abrir painel, desconectar e remover (cancelado, ok e erro)', async () => {
  route();
  renderAt('/iot?tab=devices');
  await flush();
  expect(screen.getByText('Nenhuma ainda', { exact: false })).toBeInTheDocument();
  window.confirm.mockReturnValueOnce(false);
  fireEvent.click(screen.getByLabelText('Desconectar Estação'));
  iotApi.post.mockResolvedValueOnce({}).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('não removeu'));
  await act(async () => { fireEvent.click(screen.getByLabelText('Desconectar Estação')); });
  await flush();
  await act(async () => { fireEvent.click(screen.getByLabelText('Remover Estação')); });
  await flush();
  await act(async () => { fireEvent.click(screen.getByLabelText('Remover Antiga')); });
  expect(await screen.findByText('não removeu')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Abrir painel de Antiga'));
  await flush();
});

test('painel: seletor de dispositivo, editar, salvar (ok e erro), solicitar leitura e ações', async () => {
  route();
  const { container } = renderAt('/iot');
  await flush();
  fireEvent.change(container.querySelector('.iot-selector select'), { target: { value: 'd4' } });
  await flush();
  fireEvent.change(container.querySelector('.iot-selector select'), { target: { value: 'd2' } });
  await flush();
  fireEvent.change(container.querySelector('.iot-selector select'), { target: { value: 'd1' } });
  await flush();
  fireEvent.click(screen.getByText('Editar'));
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Estação 2' } });
  fireEvent.change(screen.getByLabelText(/Descrição/), { target: { value: 'Quarto' } });
  iotApi.patch.mockRejectedValueOnce(new Error('não salvou')).mockResolvedValueOnce({});
  await act(async () => { fireEvent.click(screen.getByText('Salvar')); });
  expect(screen.getByText('não salvou')).toBeInTheDocument();
  await act(async () => { fireEvent.click(screen.getByText('Salvar')); });
  await flush();
  const originalCrypto = global.crypto;
  global.crypto = { randomUUID: jest.fn(() => '11111111-1111-4111-8111-111111111111') };
  const slow = deferred();
  iotApi.post.mockReturnValueOnce(slow.promise);
  const button = screen.getByText('Solicitar leitura');
  act(() => { button.click(); button.click(); });
  expect(iotApi.post).toHaveBeenCalledTimes(1);
  await act(async () => slow.resolve({}));
  await flush();
  iotApi.post.mockRejectedValueOnce(new Error('leitura recusada'));
  await act(async () => { fireEvent.click(screen.getByText('Solicitar leitura')); });
  expect(await screen.findByText('leitura recusada')).toBeInTheDocument();
  iotApi.post.mockResolvedValueOnce({});
  await act(async () => { fireEvent.click(screen.getByText('Solicitar leitura')); });
  await flush();
  iotApi.post.mockResolvedValueOnce({});
  await act(async () => { fireEvent.click(within(container.querySelector('.iot-actions')).getByText('Desconectar')); });
  iotApi.post.mockResolvedValueOnce({});
  await act(async () => { fireEvent.click(within(container.querySelector('.iot-actions')).getByText('Remover')); });
  await flush();
  iotApi.get.mockRejectedValue(new Error('atualização falhou'));
  await act(async () => { fireEvent.click(screen.getByText('Atualizar')); });
  expect(await screen.findByText('atualização falhou')).toBeInTheDocument();
  global.crypto = originalCrypto;
});

test('painel com solicitação pendente bloqueia nova leitura', async () => {
  route({ devices: [ativo], requests: [{ requestId: 'r9', status: 'MEASURING', createdAt: '2026-01-01T00:00:00Z' }] });
  renderAt();
  await flush();
  expect(screen.getByText('Solicitar leitura')).toBeDisabled();
});

test('dispositivo somente push e sem descrição no painel', async () => {
  route({ devices: [{ ...ativo, descricao: undefined, conexao: undefined, capacidades: { supportsOnDemand: false } }] });
  renderAt();
  await flush();
  expect(screen.getByText('Este dispositivo aceita apenas envio espontâneo.')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Editar'));
  expect(screen.getByLabelText(/Descrição/)).toHaveValue('');
});

test('histórico: filtros, datas, ordem, paginação e abrir leitura (ok e erro)', async () => {
  route();
  const { container } = renderAt('/iot?tab=history');
  await flush();
  const [sensor, order] = container.querySelectorAll('.iot-filters select');
  fireEvent.change(sensor, { target: { value: 'dht22-umidade' } });
  const [from, to] = container.querySelectorAll('input[type="datetime-local"]');
  fireEvent.change(from, { target: { value: '2026-01-01T00:00' } });
  fireEvent.change(to, { target: { value: '2026-01-02T00:00' } });
  fireEvent.change(order, { target: { value: 'asc' } });
  fireEvent.submit(container.querySelector('.iot-filters'));
  await flush();
  fireEvent.click(screen.getByText('Próxima'));
  await flush();
  fireEvent.click(screen.getAllByRole('button', { name: /Abrir leitura/ })[0]);
  await flush();
  expect(screen.getByLabelText('Resultado da leitura')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Fechar resultado'));
  route({ fail: { '/iot/events/e1': new Error('evento sumiu') } });
  fireEvent.click(screen.getAllByRole('button', { name: /Abrir leitura/ })[0]);
  expect(await screen.findByText('evento sumiu')).toBeInTheDocument();
});

test('solicitações: vazia, concluída, falha, pendente (cancelar ok e erro) e paginação', async () => {
  route({ devices: [ativo] });
  const a = renderAt('/iot?tab=requests');
  await flush();
  expect(screen.getByText('Nenhuma solicitação para este dispositivo.')).toBeInTheDocument();
  a.unmount();
  route({ devices: [ativo], requests: [
    { requestId: 'r1', status: 'COMPLETED', resultEventId: 'e1', createdAt: '2026-01-01T00:00:00Z' },
    { requestId: 'r2', status: 'FAILED', errorCode: 'DEVICE_TIMEOUT', createdAt: '2026-01-02T00:00:00Z' },
    { requestId: 'r3', status: 'QUEUED', createdAt: '2026-01-03T00:00:00Z' },
  ] });
  renderAt('/iot?tab=requests');
  await flush();
  fireEvent.click(screen.getByLabelText(/^Ver resultado da solicitação/));
  await flush();
  iotApi.post.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('não cancelou'));
  await act(async () => { fireEvent.click(screen.getByLabelText(/^Cancelar solicitação/)); });
  await flush();
  await act(async () => { fireEvent.click(screen.getByLabelText(/^Cancelar solicitação/)); });
  expect(await screen.findByText('não cancelou')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Próxima: página de solicitações'));
  await flush();
  fireEvent.click(screen.getByLabelText('Anterior: página de solicitações'));
  await flush();
});

test('abas de adicionar (associar e reconectar) e notificações', async () => {
  route({ devices: [] });
  renderAt('/iot');
  await flush();
  await act(async () => { fireEvent.click(screen.getByText('Atualizar')); });
  fireEvent.click(document.querySelector('.iot-primary'));
  for (const reconnected of [false, true]) {
    if (!screen.queryByPlaceholderText('XXXX-XXXX')) fireEvent.click(screen.getAllByRole('button', { name: 'Adicionar dispositivo' })[0]);
    iotApi.post.mockResolvedValueOnce({ data: { sensores: [], nomeSugerido: 'Nova' } }).mockResolvedValueOnce({ data: { device: { deviceId: 'nova' }, reconnected } });
    fireEvent.change(screen.getByPlaceholderText('XXXX-XXXX'), { target: { value: 'ABCD2345' } });
    await act(async () => { fireEvent.click(screen.getByText('Continuar')); });
    await act(async () => { fireEvent.click(screen.getByText(/Associar dispositivo|Reconectar dispositivo/)); });
    await flush();
  }
  route({ devices: [], fail: { '/iot/devices': new Error('lista caiu') } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar dispositivo' }));
  iotApi.post.mockResolvedValueOnce({ data: { sensores: [] } }).mockResolvedValueOnce({ data: { device: { deviceId: 'x' } } });
  fireEvent.change(screen.getByPlaceholderText('XXXX-XXXX'), { target: { value: 'ABCD2345' } });
  await act(async () => { fireEvent.click(screen.getByText('Continuar')); });
  fireEvent.change(screen.getByLabelText('Nome do dispositivo'), { target: { value: 'X' } });
  await act(async () => { fireEvent.click(screen.getByText('Associar dispositivo')); });
  expect(await screen.findByText('lista caiu')).toBeInTheDocument();
  route();
  fireEvent.click(screen.getByRole('button', { name: 'Notificações' }));
  await flush();
});

test('abertura por ?request=: concluída com evento, pendente, status desconhecido, erro e saída antecipada', async () => {
  route({ fail: { request: { data: { deviceId: 'd1', status: 'COMPLETED', resultEventId: 'e1' } } } });
  const a = renderAt('/iot?request=r1');
  await flush();
  expect(screen.getByLabelText('Resultado da leitura')).toBeInTheDocument();
  a.unmount();
  route();
  const b = renderAt('/iot?request=r2');
  await flush();
  b.unmount();
  route({ fail: { request: { data: { deviceId: 'd1', status: 'OUTRO' } } } });
  const c = renderAt('/iot?request=r3');
  expect(await screen.findByText('OUTRO')).toBeInTheDocument();
  c.unmount();
  route({ fail: { '/iot/requests/r4': new Error('pedido sumiu') } });
  const d = renderAt('/iot?request=r4');
  expect(await screen.findByText('pedido sumiu')).toBeInTheDocument();
  d.unmount();
  const late = deferred();
  const lateFail = deferred();
  route();
  iotApi.get.mockImplementation((path) => (path === '/iot/requests/r5' ? late.promise : path === '/iot/requests/r6' ? lateFail.promise : Promise.resolve({ data: [] })));
  const e = renderAt('/iot?request=r5');
  e.unmount();
  await act(async () => late.resolve({ data: { deviceId: 'd1', status: 'QUEUED' } }));
  const f = renderAt('/iot?request=r6');
  f.unmount();
  await act(async () => lateFail.reject(new Error('tarde')));
});

test('atualização periódica: aba oculta, consulta em andamento e resposta após sair', async () => {
  jest.useFakeTimers();
  route({ devices: [ativo] });
  const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  const view = renderAt('/iot');
  await flush();
  visibility.mockReturnValue('visible');
  const slow = deferred();
  iotApi.get.mockImplementation((path) => (path === '/iot/devices' ? Promise.resolve({ data: [ativo] }) : slow.promise));
  await act(async () => { jest.advanceTimersByTime(15000); });
  await act(async () => { jest.advanceTimersByTime(15000); });
  view.unmount();
  await act(async () => slow.reject(new Error('tarde')));
  visibility.mockRestore();
});
