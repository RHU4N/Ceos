import { httpErrorMessage, NETWORK_MESSAGE, TIMEOUT_MESSAGE, UNAVAILABLE_MESSAGE } from '../infrastructure/api/httpErrorMessage';

const withResponse = (status, data) => Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data } });

describe('httpErrorMessage', () => {
  test('usa a mensagem da API (envelope padrão e formato antigo)', () => {
    expect(httpErrorMessage(withResponse(400, { success: false, error: { code: 'VALIDATION_ERROR', message: 'Informe seu e-mail.' } }))).toBe('Informe seu e-mail.');
    expect(httpErrorMessage(withResponse(400, { error: 'Tipo inválido' }))).toBe('Tipo inválido');
  });

  test.each([
    [429, 'Muitas tentativas seguidas. Aguarde um instante e tente novamente.'],
    [404, 'Não encontramos o que você procurou.'],
    [401, 'Sua sessão expirou. Entre novamente.'],
    [500, UNAVAILABLE_MESSAGE],
    [503, UNAVAILABLE_MESSAGE],
    [504, UNAVAILABLE_MESSAGE],
    [418, 'Não foi possível concluir a solicitação. Tente novamente.'],
  ])('status %s sem mensagem da API', (status, expected) => {
    expect(httpErrorMessage(withResponse(status, '<html>erro</html>'))).toBe(expected);
  });

  test('rede e tempo esgotado', () => {
    expect(httpErrorMessage(new Error('Network Error'))).toBe(NETWORK_MESSAGE);
    expect(httpErrorMessage(Object.assign(new Error('timeout of 10000ms exceeded'), { code: 'ECONNABORTED' }))).toBe(TIMEOUT_MESSAGE);
  });
});
