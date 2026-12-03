// Apresentação somente: contratos, identificadores e valores recebidos não mudam.
export const statuses = Object.freeze({
  QUEUED: 'Na fila', WAITING_FOR_DEVICE: 'Aguardando dispositivo',
  MEASURING: 'Realizando medição', PROCESSING: 'Processando',
  COMPLETED: 'Concluído', FAILED: 'Falhou', EXPIRED: 'Expirado', CANCELLED: 'Cancelado',
});
const devices = { ACTIVE: 'Ativo', PROVISIONING: 'Aguardando pareamento', REVOKED: 'Revogado', UNLINKED: 'Desvinculado', ARCHIVED: 'Histórico preservado', LEGACY: 'Legado', PENDING: 'Pendente' };
const kinds = { temperatura: 'Temperatura', umidade: 'Umidade', pressao: 'Pressão' };
const origins = { PUSH: 'Envio do dispositivo', READ_ONCE: 'Medição solicitada', LEGACY: 'Envio legado' };
const errors = { SENSOR_FAILURE: 'Não foi possível ler os sensores.', DEVICE_OFFLINE: 'Dispositivo offline.', DEVICE_TIMEOUT: 'O dispositivo não respondeu dentro do prazo.', DEVICE_REVOKED: 'A credencial do dispositivo foi revogada.', LEASE_EXPIRED: 'O prazo de atendimento expirou.', REQUEST_EXPIRED: 'A solicitação expirou.', DEVICE_UNLINKED: 'O dispositivo foi desvinculado.', CANCELLED: 'A solicitação foi cancelada.' };
export const deviceStatus = value => devices[value] || 'Estado não reconhecido';
export const sensorType = value => kinds[value] || value;
export const measurementOrigin = value => origins[value || 'PUSH'] || 'Origem não reconhecida';
export const requestError = value => errors[value] || 'Não foi possível concluir a solicitação. Tente novamente ou verifique o dispositivo.';
export const number = value => Number.isFinite(value) ? new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 21 }).format(value) : '—';
export const unit = value => value === 'C' ? '°C' : value;
export const date = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('pt-BR') : 'Sem comunicação';
const connections = { CONECTADO: 'Conectado', AGUARDANDO_MEDICOES: 'Aguardando medições', DESCONECTADO: 'Desconectado', AGUARDANDO_PAREAMENTO: 'Aguardando o dispositivo concluir a conexão', REVOGADO: 'Desconectado pelo usuário', HISTORICO: 'Somente histórico' };
export const connectionStatus = value => connections[value] || 'Estado desconhecido';
// O que fazer em cada estado sem conexão (mesmo texto no Web e no Mobile).
const hints = {
  DESCONECTADO: 'Sem comunicação recente. Verifique se o dispositivo está ligado e com internet. Se ele reiniciou, digite o novo código em Adicionar dispositivo: ele será reconhecido e o histórico mantido.',
  REVOGADO: 'Para reconectar, ligue o dispositivo e digite o novo código em Adicionar dispositivo. O histórico é mantido.',
  AGUARDANDO_PAREAMENTO: 'Mantenha o dispositivo ligado: ele conclui a conexão em alguns segundos.',
};
export const reconnectHint = value => hints[value] || '';
// Código de associação exibido pelo dispositivo: 8 caracteres sem 0/O/1/I/L, formato XXXX-XXXX.
export const formatPairingCode = value => {
  const clean = String(value || '').toUpperCase().replace(/[^23456789ABCDEFGHJKMNPQRSTUVWXYZ]/g, '').slice(0, 8);
  return clean.length > 4 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean;
};
export const isPairingCodeComplete = value => formatPairingCode(value).length === 9;
// Projeto Wokwi público já montado (circuito, sensores, firmware v2.2 e carregador em blocos).
export const WOKWI_SIMULATOR_URL = 'https://wokwi.com/projects/482083225679215617';
// Guia para quem usa o CEOS (sem detalhes de Azure, filas ou certificados).
export const PHYSICAL_DEVICE_GUIDE_URL = 'https://github.com/RHU4N/ceos-mensageria/blob/main/docs/GUIA_IOT_USUARIO.md#esp32-f%C3%ADsico';
// Nome legível do sensor de uma medição (o identificador técnico não é exibido).
export const sensorLabel = (device, measurement) => {
  const sensor = device?.sensores?.find((s) => s.sensorId === measurement.sensorId);
  return sensor ? `${sensor.nome} · ${sensorType(sensor.tipo)}` : sensorType(measurement.sensorTipo);
};
// Escolha inicial ao confirmar a associação: um equipamento reconhecido (mesmo hardware, mesma
// conta) já vem com a reconexão marcada e o nome atual; senão, "novo dispositivo".
export const pairingSelection = (preview) => {
  const recognized = preview?.reconnectable?.find((d) => d.deviceId === preview.recognizedDeviceId) || null;
  return { recognized, target: recognized?.deviceId || '', nome: recognized?.nome || preview?.nomeSugerido || '' };
};
