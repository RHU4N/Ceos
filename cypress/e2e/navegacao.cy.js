describe('Navegação pública', () => {
  beforeEach(() => cy.stubVisitor());

  it('abre a página inicial e chega ao catálogo de calculadoras', () => {
    cy.visit('/');
    cy.contains('h1', 'Torne-se Premium').should('be.visible');
    cy.contains('button', 'Ambiente de Estudo').click();
    cy.get('#ceos-study-submenu').contains('a', 'Matemática').click();
    cy.location('pathname').should('eq', '/matematica');
    cy.visit('/calculadoras');
    cy.get('input[aria-label="Buscar calculadora"]').type('estequiometria');
    cy.contains('h2', 'Estequiometria').should('be.visible');
  });

  it('mostra a página de não encontrado para rotas inexistentes', () => {
    cy.visit('/rota-que-nao-existe');
    cy.contains(/não encontrada|404/i).should('be.visible');
  });

  it('pede login para ver o histórico', () => {
    cy.visit('/historico');
    cy.contains('Você precisa estar logado para ver seu histórico.').should('be.visible');
    cy.contains('a', 'Ir para Login').click();
    cy.location('pathname').should('eq', '/login');
  });
});
