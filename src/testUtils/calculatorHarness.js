// Roteiro comum das calculadoras: estado inicial vindo do histórico, todos os tipos,
// espera (loading), sucesso com/sem histórico, falhas e exemplos.
import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LoadingProvider } from '../presentation/context/LoadingContext';
import { hoverAndFocusAll, fillInputs, keyUpSelects, clickLinks, deferred, setTTS } from './interactions';

jest.setTimeout(30000);

export function renderPage(ui, state) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/', state }]}>
      <LoadingProvider>{ui}</LoadingProvider>
    </MemoryRouter>,
  );
}

export async function submit(container) {
  const form = container.querySelector('form');
  await act(async () => { fireEvent.submit(form); });
}

/**
 * Executa o roteiro completo.
 * - calculate: jest.fn usado pela página (repositório).
 * - saveHistorico: jest.fn do historicoClient.
 * - setUser: (user|null) => void para alternar usuário logado.
 */
export async function runCalculatorScenario({ Component, calculate, saveHistorico, setUser, state, result = 42, pendingResult = [1, 2], selectIndex = 0, beforeSubmit }) {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  setTTS(true);

  // 1) Estado vindo do histórico (valores e subtipo) e subtipo desconhecido.
  if (state) { const r = renderPage(<Component />, state); r.unmount(); }
  const unknown = renderPage(<Component />, { subtype: 'tipo-inexistente', initialValues: {} });
  keyUpSelects(unknown.container);
  await submit(unknown.container);
  unknown.unmount();

  setUser({ id: 'u1' });
  const { container } = renderPage(<Component />);
  hoverAndFocusAll(container);
  keyUpSelects(container);
  clickLinks(container);

  const select = container.querySelectorAll('select')[selectIndex];
  const options = select ? [...select.options].map((o) => o.value) : [''];

  // 2) Cada tipo: campos vazios (validação local) e preenchidos (sucesso salvo no histórico).
  for (const value of options) {
    if (select) fireEvent.change(select, { target: { value } });
    keyUpSelects(container);
    fillInputs(container, '');
    await submit(container);
    fillInputs(container, '2');
    fillInputs(container, '2'); // campos que surgem após redimensionar (ex.: células de matriz)
    if (beforeSubmit) beforeSubmit(container, value);
    calculate.mockResolvedValueOnce(Array.isArray(result) ? result : result);
    await submit(container);
    hoverAndFocusAll(container);
    container.querySelectorAll('button').forEach((b) => { if (/Copiar exemplo/.test(b.textContent)) fireEvent.click(b); });
  }

  // 3) Espera: hover e links enquanto calcula; resultado em lista.
  if (select) fireEvent.change(select, { target: { value: options[0] } });
  fillInputs(container, '3');
  const pending = deferred();
  calculate.mockReturnValueOnce(pending.promise);
  await submit(container);
  hoverAndFocusAll(container);
  clickLinks(container);
  await act(async () => pending.resolve(pendingResult));

  // 4) Histórico falha (Error e valor sem mensagem); depois sem usuário.
  saveHistorico.mockRejectedValueOnce(new Error('sem histórico'));
  calculate.mockResolvedValueOnce(result);
  await submit(container);
  saveHistorico.mockRejectedValueOnce('texto');
  calculate.mockResolvedValueOnce(result);
  await submit(container);

  // Sem usuário logado: calcula sem salvar histórico (re-render aplica o novo usuário).
  setUser(null);
  fillInputs(container, '4');
  calculate.mockResolvedValueOnce(result);
  await submit(container);

  // 5) Erros com e sem mensagem; leitura do erro.
  calculate.mockRejectedValueOnce(new Error('Falhou na API'));
  await submit(container);
  hoverAndFocusAll(container);
  calculate.mockRejectedValueOnce(new Error(''));
  await submit(container);

  // 6) Limpar.
  container.querySelectorAll('button').forEach((b) => { if (/Limpar/.test(b.textContent)) fireEvent.click(b); });
  setTTS(false);
  return { container, screen };
}
