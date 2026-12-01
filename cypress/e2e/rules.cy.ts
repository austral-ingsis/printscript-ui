import {getRules, loginAndGetToken, putRules, Rule} from '../support/snippets'

// Editing the lint and format rules from the Rules screen; the user's original rules are restored afterwards.
describe('Rules screen', () => {
  let token: string
  const original: Partial<Record<'lint' | 'format', Rule[]>> = {}

  before(() => {
    loginAndGetToken().then(t => {
      getRules(t, 'lint').then(rules => original.lint = rules)
      getRules(t, 'format').then(rules => original.format = rules)
    })
  })

  beforeEach(() => {
    loginAndGetToken().then(t => token = t)
  })

  after(() => {
    if (!token) return
    if (original.lint) putRules(token, 'lint', original.lint)
    if (original.format) putRules(token, 'format', original.format)
  })

  const card = (title: string) => cy.contains('.MuiCard-root', title)
  const ruleItem = (title: string, rule: string) => card(title).contains('li', rule)

  const togglesAndPersists = (title: string, kind: 'lint' | 'format', rule: string) => {
    cy.intercept('GET', `**/api/rules/${kind}`).as('rules')
    cy.intercept('PUT', `**/api/rules/${kind}`).as('save')
    cy.visit('/rules')
    cy.wait('@rules')
    ruleItem(title, rule).find('input[type="checkbox"]').then($box => {
      const wasActive = $box.prop('checked') as boolean
      cy.wrap($box).click()
      card(title).contains('button', 'Save').click()
      cy.wait('@save').its('response.statusCode').should('eq', 200)

      cy.visit('/rules')
      ruleItem(title, rule).find('input[type="checkbox"]').should(wasActive ? 'not.be.checked' : 'be.checked')
      getRules(token, kind).then(rules =>
          expect(rules.find(r => r.name === rule)?.isActive).to.eq(!wasActive))
    })
  }

  it('lists the lint and format rules', () => {
    cy.visit('/rules')
    ruleItem('Linting rules', 'identifier-format').should('be.visible')
    ruleItem('Linting rules', 'println-simple-argument').should('be.visible')
    ruleItem('Formatting rules', 'space-before-colon').should('be.visible')
    ruleItem('Formatting rules', 'newlines-before-println').should('be.visible')
  })

  it('toggles a lint rule and keeps it after reloading', () => {
    togglesAndPersists('Linting rules', 'lint', 'println-simple-argument')
  })

  it('changes the value of a lint rule', () => {
    cy.intercept('PUT', '**/api/rules/lint').as('save')
    cy.visit('/rules')
    ruleItem('Linting rules', 'identifier-format').find('input[type="text"], input:not([type])').as('value')
    cy.get('@value').invoke('val').then(current => {
      const next = current === 'snake_case' ? 'camelCase' : 'snake_case'
      cy.get('@value').clear().type(next)
      card('Linting rules').contains('button', 'Save').click()
      cy.wait('@save').its('response.statusCode').should('eq', 200)
      getRules(token, 'lint').then(rules => expect(rules.find(r => r.name === 'identifier-format')?.value).to.eq(next))
    })
  })

  it('rejects an invalid lint rule value', () => {
    getRules(token, 'lint').then(rules =>
        cy.request({
          method: 'PUT', url: '/api/rules/lint', headers: {Authorization: token}, failOnStatusCode: false,
          body: rules.map(r => r.name === 'identifier-format' ? {...r, value: 'kebab-case'} : r),
        }).its('status').should('eq', 400))
  })

  it('toggles a format rule and keeps it after reloading', () => {
    togglesAndPersists('Formatting rules', 'format', 'single-space-separation')
  })
})
