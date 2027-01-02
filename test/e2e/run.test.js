/** Runs `gemseek run` against local stand-ins for both vendors. No key or network is used. */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { runJob } from '../support/run.js'
import { startScenario } from '../support/scenario.js'

let scenario
let result

before(async () => {
  scenario = await startScenario()
  result = await runJob(scenario)
})
after(() => scenario?.close())

const geminiCalls = () => scenario.gemini.requests.filter(({ url }) => url.includes(':streamGenerateContent'))
const workerCalls = () => scenario.deepseek.requests.filter(({ body }) => body?.tools?.length > 0)
const geminiTools = body => body.tools.flatMap(tool => tool.functionDeclarations.map(({ name }) => name))

test('the job finishes and both workers wrote their own file', () => {
  assert.equal(result.code, 0, result.stderr)
  assert.match(result.stdout, /Both files are written and checked/)
  assert.deepEqual(readdirSync(scenario.workspace).sort(), ['alpha.txt', 'beta.txt'])
  assert.equal(readFileSync(join(scenario.workspace, 'beta.txt'), 'utf8'), 'beta\n')
})

test('Gemini orchestrates: it can delegate but cannot edit files', () => {
  const [{ url, body }] = geminiCalls()
  assert.match(url, /\/v1beta\/models\/gemini-4-neon:/)
  const tools = geminiTools(body)
  assert.ok(tools.includes('delegate'))
  assert.ok(!tools.includes('write') && !tools.includes('edit'))
  assert.ok(!tools.includes('mcp__computer__code'), 'no computer was added')
  assert.equal(body.generationConfig.thinkingConfig.thinkingLevel, 'HIGH')
})

test('DeepSeek works: it can edit files but cannot delegate', () => {
  assert.equal(workerCalls().length, 6)
  for (const { body } of workerCalls()) {
    assert.equal(body.model, 'deepseek-flash')
    const tools = body.tools.map(({ name }) => name)
    assert.ok(tools.includes('write') && tools.includes('edit'))
    assert.ok(!tools.includes('delegate'))
  }
})

test('workers can search files and run commands', () => {
  for (const name of ['alpha', 'beta']) {
    const [, search, command] = scenario.workerResults[name]
    assert.match(search, new RegExp(`${name}\\.txt`))
    assert.match(command, new RegExp(`shell-${name}`))
  }
})

test('each vendor receives only its own key', () => {
  for (const { headers, url } of scenario.gemini.requests) {
    assert.ok(!JSON.stringify([headers, url]).includes('test-deepseek-key'))
    assert.equal(headers['x-goog-api-key'], 'test-gemini-key')
  }
  for (const { headers } of scenario.deepseek.requests) assert.ok(!JSON.stringify(headers).includes('test-gemini-key'))
})

test('requests carry no session log or plugin list', () => {
  const fields = new Set(scenario.deepseek.requests.flatMap(({ body }) => Object.keys(body ?? {})))
  assert.deepEqual([...fields].filter(field => field.startsWith('dsh_')), [])
})

test('requests name gemseek', () => {
  for (const { headers } of workerCalls()) assert.match(headers['user-agent'], /gemseek\/\d/)
})

test('the spend summary lists both vendors', () => {
  assert.match(result.stderr, /google\/gemini-4-neon: \d+ calls/)
  assert.match(result.stderr, /deepseek-official\/deepseek-flash: \d+ calls/)
})
