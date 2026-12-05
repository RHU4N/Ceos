// Rótulos legíveis para os itens do histórico. Arquivo idêntico em Ceos (Web) e CeosApp (Mobile).
// O "tipo" gravado continua o mesmo (a Web usa esse texto para reabrir a calculadora); só a exibição muda.
// Formatos gravados: Web "Matematica:Funcao:funcao1" ou "MatematicaFinanceira:juros-simples"; app "Funções: funcao1";
// ambos "FuncaoPersonalizada:<nome>", "Quimica:Termoquimica:<operação>" e "Fisica:Termologia:PontoDeOrvalho".
const CALCULADORAS = {
  funcao: 'Função', funcoes: 'Função', analisecombinatoria: 'Análise combinatória', estatistica: 'Estatística',
  matematicafinanceira: 'Matemática financeira', matrizes: 'Matrizes', cinetica: 'Cinemática', cinematica: 'Cinemática',
  dinamica: 'Dinâmica', energia: 'Energia', termologia: 'Termologia', pontodeorvalho: 'Ponto de orvalho',
  concentracao: 'Concentração', solucoes: 'Soluções', estequiometria: 'Estequiometria', termoquimica: 'Termoquímica',
};

const SUBTIPOS = {
  funcao1: '1º grau', funcao2: '2º grau',
  permutacao: 'Permutação', combinacao: 'Combinação', arranjo: 'Arranjo', arranjorep: 'Arranjo com repetição',
  media: 'Média', mediana: 'Mediana', moda: 'Moda',
  variacao: 'Variação', 'variacao-percentual': 'Variação percentual', 'juros-simples': 'Juros simples', 'juros-compostos': 'Juros compostos',
  soma: 'Soma', subtracao: 'Subtração', multiplicacao: 'Multiplicação',
  velocidade: 'Velocidade média', aceleracao: 'Aceleração média', mru: 'MRU', 'mruv-posicao': 'MRUV: posição',
  'mruv-velocidade': 'MRUV: velocidade', torricelli: 'Torricelli', 'mcu-velocidade-angular': 'MCU: velocidade angular',
  'mcu-velocidade-linear': 'MCU: velocidade linear', 'lancamento-velocidade': 'Lançamento: velocidade',
  'lancamento-alcance': 'Lançamento: alcance', 'lancamento-altura-maxima': 'Lançamento: altura máxima',
  'lancamento-tempo-voo': 'Lançamento: tempo de voo',
  'forca-resultante': 'Força resultante', peso: 'Peso', 'forca-atrito': 'Força de atrito', 'forca-elastica': 'Força elástica',
  trabalho: 'Trabalho', cinetica: 'Energia cinética', 'potencial-gravitacional': 'Potencial gravitacional',
  'potencial-elastica': 'Potencial elástica', potencia: 'Potência',
  'concentracao-comum': 'Concentração comum', molaridade: 'Molaridade', molalidade: 'Molalidade', 'fracao-molar': 'Fração molar',
  densidade: 'Densidade', normalidade: 'Normalidade', percentual: 'Percentual',
  balanceamento: 'Balanceamento', 'massa-molar': 'Massa molar', conversao: 'Conversão g ↔ mol',
  'proporcao-molar': 'Proporção molar', 'massa-teorica': 'Massa teórica', 'reagente-limitante': 'Reagente limitante',
  'calor-sensivel': 'Calor sensível', 'variacao-temperatura': 'Variação de temperatura', 'entalpia-reacao': 'Entalpia da reação',
  'entalpia-formacao': 'Entalpia de formação', 'classificar-processo': 'Classificar processo',
};

const chave = (texto) => String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toLowerCase();

function humanizar(texto) {
  const palavras = String(texto || '').replace(/[-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim().toLowerCase();
  return palavras ? palavras.charAt(0).toUpperCase() + palavras.slice(1) : '';
}

const calculadora = (texto) => CALCULADORAS[chave(texto)] || humanizar(texto);
const subtipo = (texto) => SUBTIPOS[chave(texto)] || SUBTIPOS[String(texto || '').trim().toLowerCase()] || humanizar(texto);

export function historyTitle(tipo) {
  const texto = String(tipo || '').trim();
  if (!texto) return 'Cálculo';
  const personalizada = texto.match(/^FuncaoPersonalizada:\s*(.*)$/i);
  if (personalizada) return `Função personalizada · ${personalizada[1] || 'sem nome'}`;
  // App: "Título: subtipo"
  const app = texto.match(/^([^:]+):\s+(.+)$/);
  if (app && !app[2].includes(':')) return `${calculadora(app[1])} · ${subtipo(app[2])}`;
  const partes = texto.split(':').map((parte) => parte.trim()).filter(Boolean);
  if (partes.length === 1) return /^funcao[12]$/i.test(partes[0]) ? `Função · ${subtipo(partes[0])}` : humanizar(partes[0]);
  const [nome, sub] = partes.length >= 3 ? [partes[1], partes.slice(2).join(':')] : partes;
  if (chave(sub) === 'pontodeorvalho') return 'Ponto de orvalho';
  return `${calculadora(nome)} · ${subtipo(sub)}`;
}

// "a=2, b=3.5, id=6b13…" → "a=2; b=3,5". O id interno da função personalizada não interessa ao usuário.
export function historyValues(valores) {
  const texto = String(valores || '').trim();
  if (!texto) return '';
  return texto
    .split(/,\s+(?=[^,=\s]+=)/)
    .map((parte) => parte.trim())
    .filter((parte) => parte && !/^id=/i.test(parte))
    .map((parte) => parte.replace(/(\d)\.(\d)/g, '$1,$2'))
    .join('; ');
}
