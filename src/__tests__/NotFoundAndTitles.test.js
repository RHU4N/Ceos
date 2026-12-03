import React from 'react';
import fs from 'fs';
import path from 'path';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import NotFound from '../presentation/pages/NotFound';
import RouteTitle, { titleFor } from '../presentation/components/RouteTitle';

test('endereço inexistente mostra a página 404 com caminhos de volta e título próprio', () => {
  render(
    <MemoryRouter initialEntries={['/pagina-que-nao-existe']}>
      <RouteTitle />
      <Routes>
        <Route path="/" element={<p>Início</p>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByRole('heading', { level: 1, name: 'Página não encontrada' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Ir para o início' }).getAttribute('href')).toBe('/');
  expect(screen.getByRole('link', { name: 'Ver as calculadoras' }).getAttribute('href')).toBe('/calculadoras');
  expect(document.title).toBe('Página não encontrada | Céos');
});

test('toda rota declarada no App tem um título específico', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'App.js'), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, ''); // ignora rotas comentadas
  const paths = [...app.matchAll(/<Route path="([^"*]+)"/g)].map((m) => m[1]);
  expect(paths.length).toBeGreaterThan(20);
  for (const route of paths) expect(titleFor(route)).not.toBe('Página não encontrada | Céos');
  expect(titleFor('/iot/')).toBe('Meu IoT | Céos');
  expect(titleFor('/fisica/termologia/ponto-de-orvalho')).toBe('Ponto de orvalho | Céos');
});
