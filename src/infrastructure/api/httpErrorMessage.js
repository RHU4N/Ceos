// Mensagem para o usuário a partir de um erro HTTP (axios). Usa a mensagem da API quando existe
// (envelope { error: { message } } ou { error: "texto" }) e, sem ela, uma frase clara pelo status,
// em vez de "Network Error" ou "Request failed with status code 502".

const BY_STATUS = {
  400: 'Verifique os dados informados.',
  401: 'Sua sessão expirou. Entre novamente.',
  403: 'Você não tem permissão para esta ação.',
  404: 'Não encontramos o que você procurou.',
  409: 'Esta ação conflita com o estado atual. Atualize a página e tente novamente.',
  413: 'Os dados enviados são grandes demais.',
  429: 'Muitas tentativas seguidas. Aguarde um instante e tente novamente.',
};

export const NETWORK_MESSAGE = 'Não foi possível conectar. Verifique sua internet e tente novamente.';
export const TIMEOUT_MESSAGE = 'Tempo de conexão esgotado. Tente novamente.';
export const UNAVAILABLE_MESSAGE = 'O serviço está indisponível no momento. Tente novamente em instantes.';

export function apiMessage(response) {
  const error = response?.data?.error;
  if (typeof error === 'string' && error.trim()) return error;
  if (typeof error?.message === 'string' && error.message.trim()) return error.message;
  return null;
}

export function httpErrorMessage(error) {
  const fromApi = apiMessage(error?.response);
  if (fromApi) return fromApi;
  const status = error?.response?.status;
  if (!status) {
    if (error?.code === 'ECONNABORTED' || /timeout|timed out|abort/i.test(error?.message || '')) return TIMEOUT_MESSAGE;
    return NETWORK_MESSAGE;
  }
  if (status >= 500) return UNAVAILABLE_MESSAGE;
  return BY_STATUS[status] || 'Não foi possível concluir a solicitação. Tente novamente.';
}
