const LOGIN = 'http://127.0.0.1:18081';

describe('Conta e histórico (LoginAPI interceptada)', () => {
  it('entra com e-mail e senha e vê o nome no menu', () => {
    cy.stubVisitor();
    cy.intercept('POST', `${LOGIN}/auth/login`, (req) => {
      expect(req.body).to.deep.equal({ email: 'ana@ceos.test', senha: 'frase bem segura' });
      req.reply({ body: { success: true, data: { user: { id: 'u1', nome: 'Ana Souza', email: 'ana@ceos.test' } } } });
    }).as('login');
    cy.intercept('GET', `${LOGIN}/notifications*`, { body: { success: true, data: { items: [], pagination: { totalPages: 1 } } } });
    cy.intercept('GET', `${LOGIN}/notifications/unread-count`, { body: { success: true, data: { count: 0 } } });
    cy.intercept('GET', `${LOGIN}/favorites`, { body: { success: true, data: [] } });
    cy.visit('/login');
    cy.get('#email').type('ana@ceos.test');
    cy.get('input[type=password]').type('frase bem segura');
    cy.contains('button', 'Entrar').click();
    cy.wait('@login');
    cy.location('pathname').should('eq', '/');
    cy.get('button[aria-label="Editar perfil: Ana Souza"]').should('be.visible');
  });

  it('mostra erro de credenciais sem revelar se o e-mail existe', () => {
    cy.stubVisitor();
    cy.intercept('POST', `${LOGIN}/auth/login`, { statusCode: 401, body: { success: false, error: { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos.' } } });
    cy.visit('/login');
    cy.get('#email').type('x@ceos.test');
    cy.get('input[type=password]').type('errada123');
    cy.contains('button', 'Entrar').click();
    cy.contains('E-mail ou senha inválidos.').should('be.visible');
  });

  it('lista o histórico do usuário e abre a calculadora com os valores', () => {
    cy.stubUser();
    cy.intercept('GET', `${LOGIN}/historicos`, { body: { success: true, data: [
      { _id: 'h1', tipo: 'Fisica:Cinetica:mru', valores: 's0=0, v=5, t=2', resultado: 'Posição final = 10', criadoEm: '2026-12-01T10:00:00Z' },
    ] } }).as('historico');
    cy.visit('/historico');
    cy.wait('@historico');
    cy.contains('Posição final = 10').should('be.visible');
    cy.get('button[aria-label^="Abrir calculadora com estes valores"]').click();
    cy.location('pathname').should('eq', '/fisica/cinetica');
  });
});
