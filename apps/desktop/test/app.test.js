/**
 * Opens the real desktop app, runs the two-worker job in its window against
 * local stand-ins, and quits.
 *
 * Set GEMSEEK_APP to the path of a packaged executable to test that instead of
 * the source.
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { after, before, test } from 'node:test'
import { _electron } from 'playwright-core'
import { startScenario } from '../../../test/support/scenario.js'

const APP = resolve(import.meta.dirname, '..')
const packaged = process.env.GEMSEEK_APP

let scenario
let app
let page

before(async () => {
  scenario = await startScenario()
  const profile = join(scenario.workspace, '..', 'profile')
  app = await _electron.launch({
    executablePath: packaged ?? createRequire(import.meta.url)('electron'),
    args: [
      ...packaged === undefined ? [APP] : [],
      `--user-data-dir=${profile}`,
      // A microphone that plays a beep, so that no real one is needed.
      '--use-fake-device-for-media-stream',
      // An installed app brings the system permission that Chromium's sandbox needs. The source does not.
      ...process.platform === 'linux' && !process.env.GEMSEEK_SANDBOX ? ['--no-sandbox'] : [],
    ],
    env: { ...process.env, NODE_OPTIONS: '', ...scenario.env, GEMSEEK_WORKSPACE: scenario.workspace },
  })
  page = await app.firstWindow()
})
after(async () => {
  await app?.close()
  await scenario?.close()
})

test('the window opens the app under the gemseek name', async () => {
  const failure = page.locator('#detail:not(:empty)')
  await page.getByText('Give the swarm a job').or(failure).first().waitFor({ timeout: 60_000 })
  assert.equal(await failure.count(), 0, await page.innerText('body'))
  assert.equal(await page.title(), 'gemseek')
  assert.equal(new URL(page.url()).hostname, '127.0.0.1')
  if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT })
})

test('the page cannot reach Node.js', async () => {
  assert.equal(await page.evaluate(() => typeof globalThis.require + typeof globalThis.process), 'undefinedundefined')
})

test('the page may use the microphone and not the camera', async () => {
  const record = wanted => page.evaluate(wanted =>
    navigator.mediaDevices.getUserMedia(wanted).then(() => 'allowed', error => error.name), wanted)
  assert.equal(await record({ video: true }), 'NotAllowedError')
  assert.equal(await record({ audio: true, video: true }), 'NotAllowedError')
  const inFrame = await page.evaluate(() => {
    const frame = document.body.appendChild(document.createElement('iframe'))
    return frame.contentWindow.navigator.mediaDevices.getUserMedia({ audio: true })
      .then(() => 'allowed', error => error.name).finally(() => frame.remove())
  })
  assert.equal(inFrame, 'NotAllowedError', 'a frame inside the page may not record')
  // A Mac would ask the person here.
  if (process.platform !== 'darwin') assert.equal(await record({ audio: true }), 'allowed')
})

test('the microphone button offers the setup of dictation', async () => {
  // The button has another name until the server has reported what is set up.
  await page.getByRole('button', { name: 'Open voice input setup' }).waitFor({ timeout: 30_000 })
})

test('a job runs from the window to the workspace', async () => {
  const composer = page.locator('[contenteditable=true], textarea').first()
  await composer.click()
  await composer.pressSequentially('Make two files')
  await page.keyboard.press('Enter')
  await page.getByText('Both files are written and checked.').waitFor({ timeout: 60_000 })
  assert.deepEqual(readdirSync(scenario.workspace).sort(), ['alpha.txt', 'beta.txt'])
  for (const name of ['alpha', 'beta']) {
    const [, search, command] = scenario.workerResults[name]
    assert.match(search, new RegExp(`${name}\\.txt`), 'the app found its search program')
    assert.match(command, new RegExp(`shell-${name}`), 'the app ran a command')
  }
})

test('quitting stops the server', async () => {
  const address = new URL(page.url()).origin
  await app.close()
  app = undefined
  await assert.rejects(fetch(address))
  assert.ok(existsSync(scenario.env.GEMSEEK_HOME), 'sessions are kept')
})
