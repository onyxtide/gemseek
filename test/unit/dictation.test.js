import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { offerDictation } from '../../packages/gemseek/lib/profile.js'
import { Files } from '../../packages/gemseek/plugins/dictation/files.js'
import { Dictation, samplesOf } from '../../packages/gemseek/plugins/dictation/index.js'
import { FILES, filesFor, LANGUAGES, languagesFor } from '../../packages/gemseek/plugins/dictation/models.js'
import { Recognizer } from '../../packages/gemseek/plugins/dictation/recognizer.js'

const ENGLISH = filesFor(languagesFor('auto', 'en-US'))
/** Not real models: correct downloads that the recognizer must refuse. */
const CONTENT = gzipSync(Buffer.from('not a model'))
const KNOWN = Object.fromEntries(Object.keys(FILES).map(name =>
  [name, { bytes: CONTENT.length, sha256: createHash('sha256').update(CONTENT).digest('hex') }]))
/** A second of silence. */
const WAVE = new Uint8Array(44 + 32_000)

let server
let source
let answer
let home
const open = []

before(async () => {
  server = createServer((request, response) => answer(request, response)).listen(0, '127.0.0.1')
  await once(server, 'listening')
  source = `http://127.0.0.1:${server.address().port}`
})
beforeEach(() => {
  const folder = home = mkdtempSync(join(tmpdir(), 'gemseek-dictation-'))
  open.push(() => rmSync(folder, { recursive: true, force: true }))
  answer = (_request, response) => response.end(CONTENT)
})
after(async () => {
  server.closeAllConnections()
  server.close()
  for (const close of open.reverse()) await close()
})

function dictation(locale = 'en-US') {
  const directory = join(home, 'dictation')
  const made = new Dictation(new Files(directory, source, KNOWN), new Recognizer(directory, 1000), locale)
  open.push(() => made.close())
  const { preparation } = made
  /** Wait until the state is one of these. */
  const reach = (...phases) => new Promise((done) => {
    const look = () => { if (phases.includes(preparation.snapshot().phase)) { stop(); done(preparation.snapshot()) } }
    const stop = preparation.subscribe(look)
    look()
  })
  return { made, preparation, reach, directory }
}

test('the automatic choice listens for English and the computer\'s language', () => {
  const codes = locale => languagesFor('auto', locale).map(({ code }) => code)
  assert.deepEqual(codes('el-GR'), ['en', 'el'])
  assert.deepEqual(codes('en-GB'), ['en'])
  assert.deepEqual(codes('nb-NO'), ['en', 'no-Bokmål'])
  assert.deepEqual(codes('zh-TW'), ['en', 'zh-Hant'])
  assert.deepEqual(codes('sr-RS'), ['en', 'sr'])
  assert.deepEqual(codes('eo'), ['en'], 'a language that tinyasr does not know')
})

test('a chosen language needs its own file and the two detectors', () => {
  assert.deepEqual(filesFor(languagesFor('Ελληνικά', 'en-US')), ['el.tzf.gz', 'tinylid.bin.gz', 'silero_vad.onnx.gz'])
  for (const language of LANGUAGES.slice(1)) {
    for (const file of filesFor(languagesFor(language, 'en'))) assert.ok(FILES[file], `${language}: ${file}`)
  }
  assert.equal(new Set(LANGUAGES).size, LANGUAGES.length)
})

test('recordings are read as numbers from -1 to 1', () => {
  const wave = new Uint8Array(50)
  new DataView(wave.buffer).setInt16(46, -32_768, true)
  new DataView(wave.buffer).setInt16(48, 16_384, true)
  assert.deepEqual([...samplesOf(wave)], [0, -1, 0.5])
})

test('preparing downloads what is missing and nothing else', async () => {
  const asked = []
  answer = (request, response) => { asked.push(request.url.slice(1)); response.end(CONTENT) }
  const { made, preparation, reach, directory } = dictation()
  assert.equal(preparation.snapshot().phase, 'unprepared')
  assert.ok(!existsSync(directory), 'nothing is downloaded before the person asks')
  preparation.prepare()
  preparation.prepare()
  await reach('ready', 'failed')
  assert.deepEqual(asked, ENGLISH)
  assert.deepEqual(readdirSync(directory).sort(), [...ENGLISH].sort())

  made.choose('Ελληνικά')
  assert.equal(preparation.snapshot().phase, 'unprepared')
  preparation.prepare()
  await reach('ready', 'failed')
  assert.deepEqual(asked.slice(ENGLISH.length), ['el.tzf.gz'])
  made.choose('en')
  assert.equal(preparation.snapshot().phase, 'ready')
})

test('a file that is not the expected one is not kept', async () => {
  const { preparation, reach, directory } = dictation()
  for (const [wrong, reason] of [[CONTENT.subarray(1), 'integrity'], [Buffer.alloc(CONTENT.length), 'integrity'], [Buffer.alloc(1e6), 'integrity'], [undefined, 'http']]) {
    answer = (_request, response) => wrong ? response.end(wrong) : response.writeHead(503).end()
    preparation.prepare()
    await reach('downloading')
    const { phase, download } = await reach('ready', 'failed')
    assert.equal(phase, 'failed')
    assert.equal(download.reason, reason)
    assert.equal(download.resource, ENGLISH[0])
    assert.deepEqual(readdirSync(directory), [])
  }
  assert.equal(preparation.snapshot().download.status, 503)
})

test('a download can be stopped and started again', async () => {
  const { preparation, reach, directory } = dictation()
  const arrived = new Promise((done) => {
    answer = (_request, response) => { response.write(CONTENT.subarray(0, 5)); done() }
  })
  preparation.prepare()
  await arrived
  await preparation.cancel()
  assert.equal(preparation.snapshot().phase, 'cancelled')
  assert.deepEqual(readdirSync(directory), [])
  answer = (_request, response) => response.end(CONTENT)
  preparation.prepare()
  await reach('ready', 'failed')
  assert.equal(preparation.snapshot().phase, 'ready')
})

test('a damaged file is removed, so that it can be downloaded again', async () => {
  const { made, preparation, reach, directory } = dictation()
  const input = { audio: WAVE, language: 'auto' }
  await assert.rejects(made.transcribe(input, new AbortController().signal), /not set up/)
  preparation.prepare()
  await reach('ready', 'failed')
  await assert.rejects(made.transcribe(input, new AbortController().signal), /tinylid\.bin\.gz cannot be used: The language detector is damaged/)
  assert.equal(preparation.snapshot().phase, 'failed')
  assert.ok(!existsSync(join(directory, 'tinylid.bin.gz')))
  assert.ok(existsSync(join(directory, ENGLISH[0])))
})

test('a recording that is given up stops at once', async () => {
  const { made, preparation, reach } = dictation()
  preparation.prepare()
  await reach('ready', 'failed')
  const stop = new AbortController()
  const result = made.transcribe({ audio: WAVE, language: 'en' }, stop.signal)
  stop.abort(new Error('given up'))
  await assert.rejects(result, /given up/)
  assert.equal(preparation.snapshot().phase, 'ready')
})

test('a recording that is given up while it waits does not wait for the one before it', async () => {
  const recognizer = new Recognizer(home, 1000)
  open.push(() => recognizer.stop())
  const job = { samples: new Float32Array(16_000), languages: languagesFor('en', 'en') }
  const order = []
  const first = recognizer.run(job, new AbortController().signal).catch(({ message }) => order.push(message))
  const stop = new AbortController()
  const second = recognizer.run(job, stop.signal).catch(({ message }) => order.push(message))
  stop.abort(new Error('given up'))
  await Promise.all([first, second])
  assert.equal(order[0], 'given up')
  assert.match(order[1], /tinylid\.bin\.gz cannot be used/, 'the first one ran to its own end')
})

const VOICE = '@deepseek-ai/dsh-experimental-voice-input-bundle'
const profile = () => join(home, 'profiles', 'web', 'package.json')
const bundles = () => JSON.parse(readFileSync(profile(), 'utf8')).dsh.profile.bundles

test('voice input is turned on once, and stays off when the person turns it off', () => {
  offerDictation(home)
  assert.deepEqual(bundles(), ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', VOICE])
  const changed = JSON.parse(readFileSync(profile(), 'utf8'))
  changed.dsh.profile.bundles.pop()
  writeFileSync(profile(), JSON.stringify(changed))
  offerDictation(home)
  assert.ok(!bundles().includes(VOICE))
})

test('an existing settings folder keeps its own packages', () => {
  mkdirSync(join(home, 'profiles', 'web'), { recursive: true })
  writeFileSync(profile(), JSON.stringify({ name: 'mine', dependencies: { a: '1' }, dsh: { profile: { bundles: ['a'] } } }))
  offerDictation(home)
  assert.deepEqual(bundles(), ['a', VOICE])
  assert.deepEqual(JSON.parse(readFileSync(profile(), 'utf8')).dependencies, { a: '1' })
  writeFileSync(profile(), '{ damaged')
  offerDictation(home)
  assert.equal(readFileSync(profile(), 'utf8'), '{ damaged')
})
