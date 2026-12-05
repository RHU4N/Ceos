// Visitante por padrão: /auth/me responde 401 e nenhum serviço real é chamado.
const LOGIN = 'http://127.0.0.1:18081';

Cypress.Commands.add('stubVisitor', () => {
  cy.intercept('GET', `${LOGIN}/auth/me`, { statusCode: 401, body: { success: false, error: { code: 'NO_TOKEN', message: 'Token não fornecido' } } }).as('me');
});

Cypress.Commands.add('stubUser', (user = { id: 'u1', nome: 'Ana Souza', email: 'ana@ceos.test' }) => {
  cy.intercept('GET', `${LOGIN}/auth/me`, { body: { success: true, data: user } }).as('me');
  cy.intercept('GET', `${LOGIN}/notifications*`, { body: { success: true, data: { items: [], pagination: { totalPages: 1 } } } });
  cy.intercept('GET', `${LOGIN}/notifications/unread-count`, { body: { success: true, data: { count: 0 } } });
  cy.intercept('GET', `${LOGIN}/favorites`, { body: { success: true, data: [] } });
});

beforeEach(() => {
  // Qualquer chamada não prevista falha no próprio navegador, sem sair da máquina.
  cy.intercept({ url: /^https?:\/\/(?!127\.0\.0\.1)/ }, { forceNetworkError: true });
});
