import {
  createSnippetViaUi, deleteSnippet, expectRowCompliance, getRules, loginAndGetToken, putRules, Rule, searchAndOpen,
  waitForLintStatus,
} from '../support/snippets'

// Lint runs asynchronously; the list must show the result of the CURRENT content, also after an edit
// (regression: edits used to keep the old non-compliant result until the lint rules were saved).
describe('Snippet compliance', () => {
  const name = `cypress-lint-${Date.now()}`
  const snakeCase = 'let my_value: number = 1;\nprintln(my_value);'
  const camelCase = 'let myValue: number = 1;\nprintln(myValue);'
  let token: string
  let snippetId: string | undefined
  let originalRules: Rule[] | undefined

  beforeEach(() => {
    loginAndGetToken().then(t => token = t)
  })

  before(() => {
    // known rules: only camelCase identifiers are compliant
    loginAndGetToken().then(t => getRules(t, 'lint').then(rules => {
      originalRules = rules
      putRules(t, 'lint', rules.map(r => r.name === 'identifier-format' ? {...r, isActive: true, value: 'camelCase'} : r))
    }))
  })

  after(() => {
    deleteSnippet(token, snippetId)
    if (token && originalRules) putRules(token, 'lint', originalRules)
  })

  it('flags a new snippet that breaks the lint rules', () => {
    createSnippetViaUi(name, snakeCase).then(id => snippetId = id)
    cy.then(() => waitForLintStatus(token, name)).should('eq', 'INVALID')
    expectRowCompliance(name, 'not-compliant')
  })

  it('becomes compliant after fixing and saving it', () => {
    cy.intercept('PUT', '**/api/snippets/*').as('update')
    searchAndOpen(name)
    cy.get('textarea').first().clear().type(camelCase)
    cy.get('[aria-label="Save changes"]').click()
    cy.wait('@update').its('response.statusCode').should('eq', 200)

    cy.then(() => waitForLintStatus(token, name)).should('eq', 'VALID')
    expectRowCompliance(name, 'compliant')
  })

  it('becomes non-compliant again when the lint rules change', () => {
    getRules(token, 'lint').then(rules =>
        putRules(token, 'lint', rules.map(r => r.name === 'identifier-format' ? {...r, value: 'snake_case'} : r)))
    cy.then(() => waitForLintStatus(token, name)).should('eq', 'INVALID')
    expectRowCompliance(name, 'not-compliant')
  })
})
