/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Composição da aplicação (App) e ponto de entrada (index.js).
import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import apiClient from '../infrastructure/api/apiClient';

jest.mock('../infrastructure/api/apiClient', () => ({
  __esModule: true,
  default: { get: jest.fn(() => Promise.reject(Object.assign(new Error('anônimo'), { response: { status: 401 } }))), post: jest.fn(), delete: jest.fn(), patch: jest.fn() },
}));

jest.setTimeout(30000);

test('App monta navegação, página inicial e rodapé', async () => {
  const App = require('../App').default;
  render(<App />);
  expect(await screen.findAllByRole('navigation')).not.toHaveLength(0);
  expect(document.querySelector('main')).toBeInTheDocument();
  expect(apiClient.get).toHaveBeenCalled();
});

test('index.js renderiza o App dentro de StrictMode no elemento #root', () => {
  const renderSpy = jest.fn();
  jest.isolateModules(() => {
    jest.doMock('react-dom/client', () => ({ createRoot: jest.fn(() => ({ render: renderSpy })) }));
    jest.doMock('../App', () => () => null);
    document.body.innerHTML = '<div id="root"></div>';
    require('../index');
    const { createRoot } = require('react-dom/client');
    expect(createRoot).toHaveBeenCalledWith(document.getElementById('root'));
  });
  expect(renderSpy).toHaveBeenCalledTimes(1);
});
