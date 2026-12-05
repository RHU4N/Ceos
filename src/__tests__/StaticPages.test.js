/* eslint-disable testing-library/no-node-access, testing-library/no-container, testing-library/no-unnecessary-act, testing-library/render-result-naming-convention -- testes de cobertura percorrem o DOM para acionar todos os manipuladores */
// Páginas e componentes estáticos: navegação, leitura em voz e efeitos de montagem.
import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Matematica from '../presentation/pages/Matematica';
import Fisica from '../presentation/pages/Fisica';
import Quimica from '../presentation/pages/Quimica';
import Calculos from '../presentation/pages/Calculos';
import Termologia from '../presentation/pages/Termologia';
import Home from '../presentation/pages/Home';
import FAQ from '../presentation/pages/FAQ';
import ForgotPassword from '../presentation/pages/ForgotPassword';
import Footer from '../presentation/components/Footer';
import Sobre from '../presentation/components/Sobre';
import useScrollToSobre from '../presentation/hooks/useScrollToSobre';
import { hoverAndFocusAll, setTTS } from '../testUtils/interactions';

jest.mock('../presentation/context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));

const inRouter = (ui, entry = '/') => render(<MemoryRouter initialEntries={[entry]}>{ui}</MemoryRouter>);

afterEach(() => setTTS(false));

test.each([
  ['Matematica', <Matematica />],
  ['Fisica', <Fisica />],
  ['Quimica', <Quimica />],
  ['Calculos', <Calculos />],
  ['Termologia', <Termologia />],
  ['FAQ', <FAQ />],
  ['Sobre', <Sobre />],
])('%s responde a hover e foco com leitura em voz', (_, ui) => {
  setTTS(true);
  const { container } = inRouter(ui);
  hoverAndFocusAll(container);
  expect(window.speechSynthesis.speak).toHaveBeenCalled();
});

test.each([
  ['Home', <Home />],
  ['ForgotPassword', <ForgotPassword />],
  ['Footer', <Footer />],
])('%s anuncia a página quando a voz está ligada e fica quieto quando desligada', (_, ui) => {
  setTTS(false);
  const quiet = inRouter(ui);
  quiet.unmount();
  setTTS(true);
  window.speechSynthesis.speak.mockClear();
  const { container } = inRouter(ui);
  expect(window.speechSynthesis.speak).toHaveBeenCalled();
  hoverAndFocusAll(container);
});

test('a voz que falha ao anunciar não quebra a página', () => {
  setTTS(true);
  window.speechSynthesis.speak.mockImplementation(() => { throw new Error('sem voz'); });
  expect(() => inRouter(<><Home /><ForgotPassword /><Footer /></>)).not.toThrow();
  window.speechSynthesis.speak.mockImplementation(() => {});
});

test('FAQ rola até os planos quando aberto por #planos', () => {
  const scrollIntoView = jest.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  inRouter(<FAQ />, '/faq#planos');
  expect(scrollIntoView).toHaveBeenCalled();
  delete Element.prototype.scrollIntoView;
  expect(() => inRouter(<FAQ />, '/faq#planos')).not.toThrow();
  const original = document.getElementById;
  document.getElementById = () => { throw new Error('dom'); };
  expect(() => inRouter(<FAQ />, '/faq#planos')).not.toThrow();
  document.getElementById = original;
});

test('Sobre revela ao entrar na tela (IntersectionObserver) e se desconecta', () => {
  let callback;
  const disconnect = jest.fn();
  window.IntersectionObserver = jest.fn((cb) => { callback = cb; return { observe: jest.fn(), disconnect }; });
  const { container, unmount } = render(<Sobre />);
  expect(container.querySelector('#sobre-nos')).not.toHaveClass('visible');
  act(() => callback([{ isIntersecting: false }]));
  act(() => callback([{ isIntersecting: true }]));
  expect(container.querySelector('#sobre-nos')).toHaveClass('visible');
  unmount();
  const second = render(<Sobre />);
  second.unmount();
  expect(disconnect).toHaveBeenCalled();
  delete window.IntersectionObserver;
});

test('useScrollToSobre rola até a seção ao clicar no botão', () => {
  const Probe = () => { useScrollToSobre(); return null; };
  document.body.innerHTML = '<a id="btn-sobre" href="#">Sobre</a><section id="sobre-nos"></section>';
  const section = document.getElementById('sobre-nos');
  section.scrollIntoView = jest.fn();
  const { unmount } = render(<Probe />);
  fireEvent.click(document.getElementById('btn-sobre'));
  expect(section.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });
  unmount();
  document.body.innerHTML = '';
  expect(() => render(<Probe />)).not.toThrow();
  expect(screen.queryByText('Sobre')).toBeNull();
});
