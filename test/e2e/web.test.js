/** Starts `gemseek web` and checks what it serves. */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { after, before, test } from 'node:test'
import { startScenario } from '../support/scenario.js'

const BIN = resolve(import.meta.dirname, '../../packages/gemseek/bin/gemseek.js')

let scenario
let child
let address

before(async () => {
  scenario = await startScenario()
  child = spawn(process.execPath, [BIN, 'web', '--no-open', '--port', '0', '-C', scenario.workspace], { env: scenario.env })
  let output = ''
  address = await new Promise((done, fail) => {
    const read = (text) => {
      output += text
      const found = /http:\S+token=\S+/.exec(output)
      if (found) done(new URL(found[0]))
    }
    child.stdout.setEncoding('utf8').on('data', read)
    child.stderr.setEncoding('utf8').on('data', read)
    child.on('exit', code => fail(new Error(`gemseek web exited with ${code}\n${output}`)))
  })
})
after(async () => {
  if (child?.exitCode === null) {
    const exited = new Promise(done => child.on('exit', done))
    child.kill('SIGTERM')
    await exited
  }
  await scenario?.close()
})

test('the server listens on this computer only', () => {
  assert.equal(address.hostname, '127.0.0.1')
})

test('a visitor without the token gets the sign-in page', async () => {
  const response = await fetch(address.origin)
  assert.doesNotMatch(await response.text(), /__DSH_BOOT__/)
})

test('the token opens the app with gemseek branding loaded', async () => {
  const signIn = await fetch(address, { redirect: 'manual' })
  const cookie = signIn.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  const page = await (await fetch(address.origin, { headers: { cookie } })).text()
  assert.match(page, /__DSH_BOOT__/)
  assert.match(page, /gemseek-brand/)
  for (const absent of ['dsh-client-ui-brand-official', 'dsh-client-ui-settings-account']) {
    assert.ok(!page.includes(absent), `${absent} is not loaded`)
  }
})
