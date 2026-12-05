// Lista de números digitada pelo usuário (Estatística). Mesma regra do app (CeosApp src/domain/calculatorInput.js):
// a vírgula separa valores; para usar decimais com vírgula, separe os valores com ponto e vírgula ("1,5; 2,5").
// Itens vazios são ignorados ("1, 2," → [1, 2]); qualquer item inválido invalida a lista (null).
export function parseDecimal(raw) {
  if (typeof raw !== 'string') return null;
  const text = raw.trim().replace(/\s+/g, '');
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)([eE][+-]?\d+)?$/.test(text)) return null;
  const value = Number(text.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

export function parseNumberList(raw) {
  const text = String(raw ?? '');
  const separator = text.includes(';') ? ';' : ',';
  const values = text.split(separator).map((part) => part.trim()).filter(Boolean).map(parseDecimal);
  return values.length && values.every((value) => value !== null) ? values : null;
}
