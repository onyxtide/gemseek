/** Runs the two-worker job with a stand-in for a remote Cloudflare computer. */
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { runJob } from '../support/run.js'
import { startScenario } from '../support/scenario.js'

let scenario
let result

before(async () => {
  scenario = await startScenario({ computer: true })
  result = await runJob(scenario)
})
after(() => scenario?.close())

test('workers run commands on the computer and get the results back', () => {
  assert.equal(result.code, 0, result.stderr)
  assert.doesNotMatch(result.stderr, /remote computer/)
  const commands = scenario.computer.requests
    .filter(({ body }) => body?.method === 'tools/call').map(({ body }) => body.params.arguments.code)
  assert.deepEqual(commands.sort(), ['test alpha', 'test beta'])
  assert.match(result.stdout, /Both files are written and checked/)
})

test('the orchestrator can use the computer too', () => {
  const [{ body }] = scenario.gemini.requests
  assert.ok(JSON.stringify(body.tools).includes('mcp__computer__code'))
})

test('the computer never receives a model key, and the vendors never receive its token', () => {
  assert.doesNotMatch(JSON.stringify(scenario.computer.requests), /test-gemini-key|test-deepseek-key/)
  assert.doesNotMatch(JSON.stringify([scenario.gemini.requests, scenario.deepseek.requests]), /test-computer-token/)
})

test('a computer that does not answer is reported, and the job still finishes', async () => {
  const offline = await startScenario()
  try {
    // Port 9 is the discard service, which nothing listens on.
    const env = { ...offline.env, GEMSEEK_COMPUTER_URL: 'http://127.0.0.1:9/mcp', GEMSEEK_COMPUTER_TOKEN: 'x' }
    const { code, stderr } = await runJob({ workspace: offline.workspace, env })
    assert.equal(code, 0, stderr)
    assert.match(stderr, /could not connect to the remote computer/)
  } finally {
    await offline.close()
  }
})
