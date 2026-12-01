import {createSnippetViaUi, deleteSnippet, loginAndGetToken, searchAndOpen} from '../support/snippets'

// Test cases of a snippet: create, run (pass and fail) and remove them from the Test modal.
describe('Snippet test cases', () => {
  const name = `cypress-tests-${Date.now()}`
  const code = 'println("hola");'
  let token: string
  let snippetId: string | undefined

  beforeEach(() => {
    loginAndGetToken().then(t => token = t)
  })

  after(() => deleteSnippet(token, snippetId))

  const panel = () => cy.get('[role="tabpanel"]').filter(':visible')

  const openTests = () => {
    cy.intercept('GET', '**/api/snippets/*/tests').as('tests')
    searchAndOpen(name)
    cy.get('[aria-label="Test"]').click()
    cy.wait('@tests')
  }

  const addTest = (testName: string, output: string) => {
    cy.intercept('POST', '**/api/snippets/*/tests').as('saveTest')
    cy.get('[role="tablist"] button').last().click()
    panel().find('input').eq(0).type(testName)
    panel().find('input').eq(2).type(`${output}{enter}`)
    panel().contains('button', 'Save').click()
    cy.wait('@saveTest').its('response.statusCode').should('be.oneOf', [200, 201])
    // shortcut: after saving, the modal leaves a blank panel selected (UI bug), so the saved test is opened from its
    // tab; drop this click once the modal selects the saved test by itself.
    cy.contains('[role="tab"]', testName).click()
  }

  const runShows = (label: 'Pass' | 'Fail') => {
    cy.intercept('POST', '**/api/snippets/*/tests/run').as('run')
    panel().contains('button', /^Test$/).click()
    cy.wait('@run').its('response.statusCode').should('be.oneOf', [200, 202])
    // tests run asynchronously in printscript-service: the UI polls the results
    panel().contains('.MuiChip-root', label, {timeout: 20000}).should('be.visible')
  }

  it('creates the snippet', () => {
    createSnippetViaUi(name, code).then(id => snippetId = id)
  })

  it('adds a test whose expected output matches and it passes', () => {
    openTests()
    addTest('prints hola', 'hola')
    runShows('Pass')
  })

  it('adds a test whose expected output does not match and it fails', () => {
    openTests()
    addTest('prints chau', 'chau')
    runShows('Fail')
  })

  it('removes a test', () => {
    cy.intercept('DELETE', '**/api/snippets/*/tests/*').as('remove')
    openTests()
    cy.contains('[role="tab"]', 'prints chau').click()
    panel().contains('button', 'Remove').click()
    cy.wait('@remove').its('response.statusCode').should('be.oneOf', [200, 204])
    cy.contains('[role="tab"]', 'prints chau').should('not.exist')
    cy.then(() => cy.request({url: `/api/snippets/${snippetId}/tests`, headers: {Authorization: token}}))
        .its('body').should('have.length', 1)
  })
})
