// Logs in through the Auth0 Universal Login page and waits until it redirects back to the app.
export function loginViaAuth0Ui(username: string, password: string) {
  cy.visit('/')

  cy.origin(
      `https://${Cypress.expose('AUTH0_DOMAIN')}`,
      {args: {username, password}},
      ({username, password}) => {
        cy.get('input#username').type(username)
        cy.get('input#password').type(password, {log: false})
        cy.get('button[type=submit][name=action]').filter(':visible').first().click()
      }
  )

  // the redirect back from Auth0 takes longer than the default 4s on CI runners
  cy.location('origin', {timeout: 30000}).should('equal', Cypress.config('baseUrl'))
  cy.contains('Printscript', {timeout: 30000}).should('be.visible')
}
