const MATH = 'http://127.0.0.1:18080';

describe('Calculadoras (MathAPI interceptada)', () => {
  beforeEach(() => cy.stubVisitor());

  it('calcula uma combinação e mostra o resultado', () => {
    cy.intercept('POST', `${MATH}/analise/combinacao`, (req) => {
      expect(req.body).to.deep.equal({ n: 5, k: 2 });
      req.reply({ body: { success: true, data: { resultado: 'C52 = 10' } } });
    }).as('combinacao');
    cy.visit('/matematica/analise-combinatoria');
    cy.get('#analise-tipo').select('combinacao');
    cy.get('input[aria-label="Valor de n"]').type('5');
    cy.get('input[aria-label="Valor de k"]').type('2');
    cy.get('button[aria-label="Calcular análise combinatória"]').click();
    cy.wait('@combinacao');
    cy.get('[role=status]').should('contain', 'C52 = 10');
  });

  it('exibe a mensagem de erro padronizada da API', () => {
    cy.intercept('POST', `${MATH}/analise/fatorial`, { statusCode: 400, body: { success: false, error: { code: 'VALIDATION_ERROR', message: "O valor de 'n' deve ser um número inteiro não negativo.", statusCode: 400 } } });
    cy.visit('/matematica/analise-combinatoria');
    cy.get('input[aria-label="Valor de n"]').type('-1');
    cy.get('button[aria-label="Calcular análise combinatória"]').click();
    cy.get('[role=alert]').should('contain', 'inteiro não negativo');
  });

  it('calcula o ponto de orvalho no modo manual', () => {
    cy.intercept('POST', `${MATH}/termologia/ponto-de-orvalho`, { body: { success: true, data: { resultado: '16.69 °C', pontoOrvalho: 16.69, formula: 'Td = (b·γ)/(a−γ)' } } }).as('orvalho');
    cy.visit('/fisica/termologia/ponto-de-orvalho');
    cy.get('#po-temp').type('25');
    cy.get('#po-ur').type('60');
    cy.contains('button', /^Calcular/).click();
    cy.wait('@orvalho').its('request.body').should('deep.include', { temperatura: 25, umidadeRelativa: 60, origem: 'manual' });
    cy.contains('Ponto de Orvalho:').parent().should('contain', '16,69');
  });
});
