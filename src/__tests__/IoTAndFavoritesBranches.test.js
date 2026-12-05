/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Componentes IoT, catálogo e favoritos: ramos de interação e de estado.
import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import IoTHistory from '../presentation/iot/IoTHistory';
import IoTChart from '../presentation/iot/IoTChart';
import IoTNotifications from '../presentation/iot/IoTNotifications';
import IoTPairDevice from '../presentation/iot/IoTPairDevice';
import { IoTNotificationProvider, useIoTNotifications, IoTNotificationBell } from '../presentation/iot/IoTNotificationProvider';
import * as pres from '../presentation/iot/presentation';
import CatalogoCalculadoras from '../presentation/pages/CatalogoCalculadoras';
import FavoriteButton from '../presentation/components/FavoriteButton';
import Favoritos from '../presentation/pages/Favoritos';
import { iotApi } from '../infrastructure/api/iotApi';
import { hoverAndFocusAll, setTTS } from '../testUtils/interactions';

jest.mock('../infrastructure/api/iotApi', () => ({ iotApi: { get: jest.fn(), post: jest.fn(), patch: jest.fn() } }));
let mockUser = null;
jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
const mockFavorites = { favorites: [], loading: false, error: '', isFavorited: () => false, toggleFavorite: jest.fn(), refreshFavorites: jest.fn(), removeFavoriteById: jest.fn() };
jest.mock('../presentation/context/FavoritesContext', () => ({ useFavorites: () => mockFavorites }));

const router = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

afterEach(() => {
  jest.clearAllMocks();
  mockUser = null;
  Object.assign(mockFavorites, { favorites: [], loading: false, error: '' });
});

describe('presentation.js', () => {
  test('rótulos com valores desconhecidos', () => {
    expect(pres.deviceStatus('X')).toBe('Estado não reconhecido');
    expect(pres.sensorType('luz')).toBe('luz');
    expect(pres.measurementOrigin('X')).toBe('Origem não reconhecida');
    expect(pres.measurementOrigin()).toBe('Envio do dispositivo');
    expect(pres.requestError('X')).toMatch('Não foi possível concluir');
    expect(pres.number(NaN)).toBe('—');
    expect(pres.reconnectHint('X')).toBe('');
    expect(pres.sensorLabel({ sensores: [] }, { sensorTipo: 'umidade' })).toBe('Umidade');
    expect(pres.pairingSelection({ reconnectable: [{ deviceId: 'a', nome: 'A' }], recognizedDeviceId: 'a' })).toEqual({ recognized: { deviceId: 'a', nome: 'A' }, target: 'a', nome: 'A' });
    expect(pres.pairingSelection({})).toEqual({ recognized: null, target: '', nome: '' });
  });
});

describe('IoTHistory e IoTChart', () => {
  const device = { sensores: [{ sensorId: 't', nome: 'Temp', tipo: 'temperatura', unidade: 'C' }] };
  const rows = [
    { _id: '1', sensorId: 't', valor: 1, unidade: 'C', timestamp: '2026-01-01T00:00:00Z', metadata: { timestampOrigin: 'collectedAt', eventId: 'e1', requestId: 'r1' } },
    { id: '2', sensorId: 't', valor: 3, unidade: 'C', timestamp: '2026-01-01T01:00:00Z' },
  ];

  test('abre leitura e pagina', () => {
    const onOpen = jest.fn();
    const onPage = jest.fn();
    render(<IoTHistory device={device} rows={rows} pagination={{ page: 2, totalPages: 3, total: 50 }} onOpen={onOpen} onPage={onPage} />);
    fireEvent.click(screen.getByRole('button', { name: /Abrir leitura/ }));
    expect(onOpen).toHaveBeenCalledWith('e1');
    fireEvent.click(screen.getByText('Anterior'));
    fireEvent.click(screen.getByText('Próxima'));
    expect(onPage.mock.calls).toEqual([[1], [3]]);
    expect(screen.getByText(/Coleta no dispositivo/)).toBeInTheDocument();
    expect(screen.getByText('Avulsa')).toBeInTheDocument();
    expect(screen.getByText('Solicitação: r1')).toBeInTheDocument();
  });

  test('gráfico usa id ou _id como chave', () => {
    render(<IoTChart sensor={device.sensores[0]} measurements={rows} />);
    expect(screen.getByRole('img')).toBeInTheDocument();
  });
});

describe('IoTNotificationProvider e IoTNotifications', () => {
  const note = (id, extra = {}) => ({ notificationId: id, title: `Nota ${id}`, message: 'm', relatedRequestId: 'r', createdAt: '2026-01-01T00:00:00Z', ...extra });

  function respond(items, count = items.length) {
    iotApi.get.mockImplementation((path) => Promise.resolve(path.endsWith('unread-count') ? { data: { count } } : { data: { items, pagination: { totalPages: 2 } } }));
  }

  test('visitante não consulta notificações nem vê o sino', () => {
    router(<IoTNotificationProvider><IoTNotificationBell /></IoTNotificationProvider>);
    expect(screen.queryByText('Meu IoT')).toBeNull();
    expect(iotApi.get).not.toHaveBeenCalled();
  });

  test('usuário com _id recebe aviso de nova notificação, marca como lida e fecha', async () => {
    jest.useFakeTimers();
    mockUser = { _id: 'u1' };
    respond([note('a', { readAt: '2026' })], 0);
    iotApi.patch.mockResolvedValue({});
    router(<IoTNotificationProvider><span>app</span></IoTNotificationProvider>);
    await act(async () => {});
    respond([note('b'), note('a', { readAt: '2026' })], 1);
    await act(async () => { jest.advanceTimersByTime(15000); });
    expect(await screen.findByRole('status')).toHaveTextContent('Nota b');
    fireEvent.click(screen.getByText('Ver resultado'));
    await act(async () => {});
    expect(iotApi.patch).toHaveBeenCalledWith('/notifications/b/read', {});
    respond([note('c'), note('b'), note('a', { readAt: '2026' })], 2);
    await act(async () => { jest.advanceTimersByTime(15000); });
    iotApi.patch.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(screen.getByText('Ver resultado'));
    await act(async () => {});
    respond([note('d'), note('c'), note('b'), note('a', { readAt: '2026' })], 3);
    await act(async () => { jest.advanceTimersByTime(15000); });
    fireEvent.click(screen.getByLabelText('Fechar aviso'));
    expect(screen.queryByRole('status')).toBeNull();
    jest.useRealTimers();
  });

  test('não consulta com a aba oculta, ignora resposta após desmontar e mostra erro', async () => {
    mockUser = { id: 'u2' };
    const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const { unmount } = router(<IoTNotificationProvider><span>app</span></IoTNotificationProvider>);
    expect(iotApi.get).not.toHaveBeenCalled();
    visibility.mockReturnValue('visible');
    const resolvers = [];
    iotApi.get.mockImplementation(() => new Promise((r) => { resolvers.push(r); }));
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    unmount();
    await act(async () => resolvers.forEach((r) => r({ data: { items: [], count: 0 } })));
    iotApi.get.mockRejectedValue(new Error('x'));
    const Probe = () => { const { error } = useIoTNotifications(); return <p>{error}</p>; };
    router(<IoTNotificationProvider><Probe /></IoTNotificationProvider>);
    expect(await screen.findByText('Não foi possível atualizar as notificações.')).toBeInTheDocument();
    const second = router(<IoTNotificationProvider><Probe /></IoTNotificationProvider>);
    second.unmount();
    await act(async () => {});
    visibility.mockRestore();
  });

  test('lista paginada: marcar como lida, abrir resultado e falhas', async () => {
    mockUser = { id: 'u3' };
    respond([note('n1'), note('n2', { readAt: '2026' })], 1);
    iotApi.patch.mockRejectedValueOnce(new Error('não marcou')).mockResolvedValue({});
    router(<IoTNotificationProvider><IoTNotifications /></IoTNotificationProvider>);
    fireEvent.click(await screen.findByLabelText('Marcar como lida: Nota n1'));
    expect(await screen.findByText('não marcou')).toBeInTheDocument();
    fireEvent.click(screen.getAllByText('Ver resultado / solicitação')[0]);
    await act(async () => {});
    fireEvent.click(screen.getAllByText('Ver resultado / solicitação')[1]);
    await act(async () => {});
    fireEvent.click(screen.getByText('Próxima'));
    await act(async () => {});
    fireEvent.click(screen.getByText('Anterior'));
    await act(async () => {});
    iotApi.get.mockRejectedValue(new Error('lista falhou'));
    fireEvent.click(screen.getByText('Próxima'));
    expect(await screen.findAllByText(/lista falhou|Não foi possível atualizar/)).not.toHaveLength(0);
  });

  test('lista vazia e resposta descartada após desmontar', async () => {
    let resolveLater;
    let rejectLater;
    iotApi.get.mockImplementationOnce(() => new Promise((r) => { resolveLater = r; }));
    const first = router(<IoTNotifications />);
    expect(screen.getByText('Nenhuma notificação.')).toBeInTheDocument();
    first.unmount();
    await act(async () => resolveLater({ data: { items: [note('x')], pagination: { totalPages: 1 } } }));
    iotApi.get.mockImplementationOnce(() => new Promise((_, r) => { rejectLater = r; }));
    const second = router(<IoTNotifications />);
    second.unmount();
    await act(async () => rejectLater(new Error('tarde')));
  });
});

describe('IoTPairDevice', () => {
  test('pré-visualização sem modelo, troca de alvo e cancelamento', async () => {
    iotApi.post.mockResolvedValueOnce({ data: { tipoDispositivo: 'http-json', sensores: [], reconnectable: [{ deviceId: 'd1', nome: 'Antigo' }] } });
    router(<IoTPairDevice onPaired={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText('XXXX-XXXX'), { target: { value: 'ABCD2345' } });
    fireEvent.click(screen.getByText('Continuar'));
    expect(await screen.findByText('http-json')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Reconectar “Antigo”/));
    fireEvent.click(screen.getByLabelText(/Adicionar como um novo dispositivo/));
    expect(screen.getByLabelText('Nome do dispositivo')).toHaveValue('');
    iotApi.post.mockRejectedValueOnce(new Error('código expirou'));
    fireEvent.submit(screen.getByLabelText('Nome do dispositivo').closest('form'));
    expect(await screen.findByRole('alert')).toHaveTextContent('código expirou');
    fireEvent.click(screen.getByText('Cancelar'));
    expect(screen.getByText('Adicionar dispositivo')).toBeInTheDocument();
  });

  test('pré-visualização sem modelo nem tipo e com nome sugerido', async () => {
    iotApi.post.mockResolvedValueOnce({ data: { sensores: [], nomeSugerido: 'Estação', reconnectable: [{ deviceId: 'd1', nome: 'Antigo' }] } });
    router(<IoTPairDevice onPaired={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText('XXXX-XXXX'), { target: { value: 'ABCD2345' } });
    fireEvent.click(screen.getByText('Continuar'));
    expect(await screen.findByText('Não informado')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Reconectar “Antigo”/));
    fireEvent.click(screen.getByLabelText(/Adicionar como um novo dispositivo/));
    expect(screen.getByLabelText('Nome do dispositivo')).toHaveValue('Estação');
  });
});

describe('catálogo, botão de favorito e favoritos', () => {
  test('filtros por área, busca vazia e leitura em voz', () => {
    setTTS(true);
    const { container } = router(<CatalogoCalculadoras />);
    hoverAndFocusAll(container);
    fireEvent.click(screen.getByRole('button', { name: 'Física' }));
    fireEvent.click(screen.getAllByText(/^Abrir /)[0]);
    fireEvent.click(screen.getByRole('button', { name: /^Todas/ }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'termo' } });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz-inexistente' } });
    expect(screen.getByText(/Nenhuma calculadora encontrada/)).toBeInTheDocument();
    setTTS(false);
  });

  test('FavoriteButton: erro ao favoritar e botão sem nome', async () => {
    mockUser = { id: 'u' };
    mockFavorites.toggleFavorite.mockResolvedValueOnce({ error: 'Falha ao salvar' });
    router(<FavoriteButton resourceId="calc:x" />);
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByText('Falha ao salvar')).toBeInTheDocument();
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-label');
  });

  test('Favoritos: rotas por tipo, erro e atualizar', () => {
    mockUser = { id: 'u' };
    Object.assign(mockFavorites, {
      error: 'Erro de rede',
      favorites: [
        { id: '1', nome: 'Sem rota', resourceType: 'calculation', resourceId: 'nao-existe' },
        { id: '2', nome: 'Minha f', resourceType: 'custom-function', resourceId: 'f1' },
        { id: '3', nome: 'Estação', resourceType: 'iot-device', resourceId: 'd1' },
        { id: '4', nome: 'Outro', resourceType: 'outro', resourceId: 'o1' },
      ],
    });
    router(<Favoritos />);
    expect(screen.getByRole('alert')).toHaveTextContent('Erro de rede');
    expect(screen.getByText('Dispositivo IoT')).toBeInTheDocument();
    expect(screen.getByText('outro')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
    expect(mockFavorites.refreshFavorites).toHaveBeenCalled();
  });
});
