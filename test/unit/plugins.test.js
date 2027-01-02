import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as computer from '../../packages/gemseek/plugins/computer.js'
import * as policy from '../../packages/gemseek/plugins/route-policy.js'
import * as spend from '../../packages/gemseek/plugins/spend.js'

/** The parts of a plugin context that the two plugins use. */
function context() {
  const listeners = []
  const disposers = []
  return {
    on: (_event, listener) => listeners.push(listener),
    effect: run => disposers.push(run()),
    stream: (options, chunks) => listeners[0](options, async function* () { yield* chunks }),
    dispose: () => disposers.forEach(dispose => dispose()),
  }
}

const drain = async (stream) => { for await (const _ of stream) { /* read to the end */ } }
const NEON = { provider: 'google', model: 'gemini-4-neon' }

test('only the two API-key routes are admitted', () => {
  const ctx = context()
  policy.apply(ctx, policy.Config({}))
  assert.doesNotThrow(() => ctx.stream(NEON, []))
  assert.doesNotThrow(() => ctx.stream({ provider: 'deepseek-official', model: 'deepseek-flash' }, []))
  for (const provider of ['google-antigravity', 'google-gemini-cli', 'google-ai-ultra', 'google-ai-pro', 'deepseek-account', 'openai']) {
    assert.throws(() => ctx.stream({ provider, model: 'x' }, []), /gemseek does not use/, provider)
  }
})

test('settings cannot admit a Google product login', () => {
  assert.throws(() => policy.apply(context(), { allow: ['google', 'google-antigravity'] }), /terms do not allow/)
})

test('requests name gemseek to both vendors', () => {
  policy.apply(context(), policy.Config({}))
  assert.match(process.env.DSH_USER_AGENT_SUFFIX, /^gemseek\/\d+\.\d+\.\d+$/)
})

test('the estimate prices cached input apart from new input', () => {
  const usd = spend.estimateUsd('google/gemini-4-neon', { inputTokens: 1e6, cacheReadTokens: 1e6, outputTokens: 1e6 })
  assert.ok(Math.abs(usd - (3 + 0.15 + 15)) < 1e-9)
  assert.equal(spend.estimateUsd('google/unknown', { inputTokens: 1, outputTokens: 1 }), undefined)
})

test('new requests stop once the estimate reaches the limit', async () => {
  const ctx = context()
  spend.apply(ctx, spend.Config({ limitUsd: 1 }))
  const usage = { type: 'usage', usage: { inputTokens: 0, outputTokens: 100_000 } }
  await drain(ctx.stream(NEON, [{ type: 'usage', usage: { inputTokens: 0, outputTokens: 50_000 } }, usage]))
  assert.throws(() => ctx.stream(NEON, []), /spend limit: about \$1\.50 of \$1\.00/, 'only the last usage report of a call counts')
})

test('a limit of 0 never stops a request', async () => {
  const ctx = context()
  spend.apply(ctx, spend.Config({ limitUsd: 0 }))
  await drain(ctx.stream(NEON, [{ type: 'usage', usage: { inputTokens: 1e9, outputTokens: 1e9 } }]))
  assert.doesNotThrow(() => ctx.stream(NEON, []))
})

test('a call that is cut short is still counted', async () => {
  const ctx = context()
  spend.apply(ctx, spend.Config({ limitUsd: 1 }))
  for await (const _ of ctx.stream(NEON, [{ type: 'usage', usage: { inputTokens: 0, outputTokens: 1e6 } }, { type: 'text' }])) {
    if (_.type === 'text') break
  }
  assert.throws(() => ctx.stream(NEON, []), /spend limit/)
})

test('a remote computer needs an encrypted address and a token', () => {
  assert.equal(computer.problem('https://computer.example.workers.dev/mcp', 't'), undefined)
  assert.equal(computer.problem('http://127.0.0.1:8787/mcp', 't'), undefined)
  assert.match(computer.problem('http://computer.example/mcp', 't'), /must start with https/)
  assert.match(computer.problem('http://127.0.0.1.example.com/mcp', 't'), /must start with https/)
  assert.match(computer.problem('computer', 't'), /not an address/)
  assert.match(computer.problem('https://computer.example/mcp', ''), /TOKEN is not set/)
})
