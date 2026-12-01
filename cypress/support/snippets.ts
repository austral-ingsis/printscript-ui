// Helpers shared by the specs that run against a deployed environment.

type Credentials = ['AUTH0_USERNAME', 'AUTH0_PASSWORD'] | ['AUTH0_USERNAME_2', 'AUTH0_PASSWORD_2']

export const OWNER: Credentials = ['AUTH0_USERNAME', 'AUTH0_PASSWORD']

/** Logs in, opens the home page and yields the user's bearer token, taken from the app's first list request. */
export function loginAndGetToken(credentials: Credentials = OWNER): Cypress.Chainable<string> {
  const [userKey, passKey] = credentials
  cy.env([userKey, passKey]).then(env => cy.loginToAuth0(env[userKey], env[passKey]))
  cy.intercept('GET', '**/api/snippets?*').as('list')
  cy.visit('/')
  return cy.wait('@list').then(({request}) => request.headers.authorization as string)
}

/** Creates a printscript snippet through the create modal and yields its id. */
export function createSnippetViaUi(name: string, code: string): Cypress.Chainable<string> {
  cy.intercept('POST', '**/api/snippets').as('create')
  cy.contains('button', 'Add Snippet').click()
  cy.contains('li', 'Create snippet').click()
  cy.get('#name').type(name)
  cy.get('#demo-simple-select').click()
  cy.get('[data-testid="menu-option-printscript"]').click()
  cy.get('[data-testid="add-snippet-code-editor"] textarea').type(code, {parseSpecialCharSequences: false})
  cy.contains('button', 'Save Snippet').click()
  return cy.wait('@create').then(({response}) => {
    expect(response?.statusCode).to.eq(201)
    return response?.body.id as string
  })
}

export function searchAndOpen(name: string) {
  cy.get('input[aria-label="search"]').clear().type(name)
  cy.contains('[data-testid="snippet-row"]', name, {timeout: 10000}).click()
}

export function deleteSnippet(token: string | undefined, id: string | undefined) {
  if (token && id) {
    cy.request({method: 'DELETE', url: `/api/snippets/${id}`, headers: {Authorization: token}, failOnStatusCode: false})
  }
}

/**
 * Lint runs asynchronously after create/save: polls the API until the snippet leaves PENDING (or the attempts run
 * out) and yields its final status.
 */
export function waitForLintStatus(token: string, name: string, attempts = 20): Cypress.Chainable<string> {
  return cy.request({url: '/api/snippets', qs: {relation: 'BOTH', name}, headers: {Authorization: token}})
      .then(({body}) => {
        const status = body.items.find((s: { name: string }) => s.name === name)?.lintStatus as string
        if (status !== 'PENDING' || attempts <= 1) return cy.wrap(status)
        return cy.wait(1500).then(() => waitForLintStatus(token, name, attempts - 1))
      })
}

/** The row in the list shows the given compliance (the list is reloaded so it is not a cached value). */
export function expectRowCompliance(name: string, compliance: string) {
  cy.visit('/')
  cy.get('input[aria-label="search"]').clear().type(name)
  cy.contains('[data-testid="snippet-row"]', name, {timeout: 10000})
      .find('td').eq(3).should('have.text', compliance) // Name, Language, Author, Conformance, Tests
}

export type Rule = { id: string, name: string, isActive: boolean, value?: string | number | null }

export function getRules(token: string, kind: 'lint' | 'format'): Cypress.Chainable<Rule[]> {
  return cy.request({url: `/api/rules/${kind}`, headers: {Authorization: token}}).its('body')
}

export function putRules(token: string, kind: 'lint' | 'format', rules: Rule[]) {
  return cy.request({method: 'PUT', url: `/api/rules/${kind}`, headers: {Authorization: token}, body: rules})
}
