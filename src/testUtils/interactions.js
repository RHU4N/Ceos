// Utilitários de teste (fora da cobertura): exercitam os leitores de voz ligados a hover/foco.
import { fireEvent } from '@testing-library/react';
import { isEnabled, toggleTTS } from '../hooks/useTTS';

export function hoverAndFocusAll(container = document.body) {
  container.querySelectorAll('*').forEach((el) => {
    fireEvent.mouseEnter(el);
    fireEvent.focus(el);
  });
}

export function setTTS(on) {
  window.speechSynthesis = window.speechSynthesis || { speak: jest.fn(), cancel: jest.fn() };
  if (!window.SpeechSynthesisUtterance) {
    window.SpeechSynthesisUtterance = function Utterance(text) { this.text = text; };
    global.SpeechSynthesisUtterance = window.SpeechSynthesisUtterance;
  }
  if (isEnabled() !== on) toggleTTS();
}

// Preenche todos os campos de texto/número visíveis e habilitados.
export function fillInputs(container, value = '1') {
  container.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=search]), textarea').forEach((el) => {
    if (!el.disabled && !el.readOnly) fireEvent.change(el, { target: { value } });
  });
}

// Dispara keyUp em todas as listas (leitura da opção escolhida).
export function keyUpSelects(container) {
  container.querySelectorAll('select').forEach((el) => fireEvent.keyUp(el, { key: 'ArrowDown' }));
}

// Clica em todos os links (com e sem estado de espera).
export function clickLinks(container) {
  container.querySelectorAll('a').forEach((el) => fireEvent.click(el));
}

export function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}
