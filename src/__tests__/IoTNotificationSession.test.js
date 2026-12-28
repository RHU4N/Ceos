import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { IoTNotificationProvider, useIoTNotifications } from '../presentation/iot/IoTNotificationProvider';
import { useAuth } from '../presentation/context/AuthContext';
import { iotApi } from '../infrastructure/api/iotApi';

jest.mock('../presentation/context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../infrastructure/api/iotApi', () => ({ iotApi: { get: jest.fn(), patch: jest.fn() } }));

function Probe() {
  const { count } = useIoTNotifications();
  return <><input aria-label="campo" /><span>{`não lidas: ${count}`}</span></>;
}
const tree = () => <MemoryRouter><IoTNotificationProvider><Probe /></IoTNotificationProvider></MemoryRouter>;

test('restaurar ou trocar a sessão não remonta a página e zera as notificações da conta anterior', async () => {
  iotApi.get.mockImplementation(async (url) => ({ data: url.endsWith('unread-count') ? { count: 3 } : { items: [] } }));
  useAuth.mockReturnValue({ user: null });
  const { rerender } = render(tree());
  fireEvent.change(screen.getByLabelText('campo'), { target: { value: '42' } });

  useAuth.mockReturnValue({ user: { id: 'a' } });
  rerender(tree());
  expect(screen.getByLabelText('campo').value).toBe('42');
  expect(await screen.findByText('não lidas: 3')).toBeTruthy();

  iotApi.get.mockImplementation(() => new Promise(() => {}));
  useAuth.mockReturnValue({ user: { _id: 'b' } });
  rerender(tree());
  expect(screen.getByText('não lidas: 0')).toBeTruthy();
  expect(screen.getByLabelText('campo').value).toBe('42');
});
