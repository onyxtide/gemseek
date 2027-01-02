/**
 * Recognizes speech outside the server's own thread, which stays responsive.
 *
 * Takes one job at a time and answers each with `{ text, seconds }` or
 * `{ error, file }`. `file` names a downloaded file that could not be used.
 * @module gemseek/plugins/dictation/worker
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parentPort, workerData } from 'node:worker_threads'
import { gunzipSync } from 'node:zlib'
import { Engine } from './engine.js'
import { LANGUAGE_DETECTOR, VOICE_DETECTOR } from './models.js'

/** A downloaded file that cannot be read or is not what its name says. */
class DamagedFile extends Error {
  constructor(file, cause) {
    super(`${file} cannot be used: ${cause.message}`)
    this.file = file
  }
}

/** Unpack a downloaded file and hand it to the engine. */
function use(file, load) {
  try {
    load(gunzipSync(readFileSync(join(workerData.directory, file))))
  } catch (error) {
    throw new DamagedFile(file, error)
  }
}

let engine

function start() {
  const started = new Engine(readFileSync(new URL('./tinyasr.wasm', import.meta.url)))
  use(LANGUAGE_DETECTOR, bytes => started.loadLanguageDetector(bytes))
  use(VOICE_DETECTOR, bytes => started.loadVoiceDetector(bytes))
  return started
}

function recognize({ samples, languages }) {
  engine ??= start()
  const code = languages.length === 1 ? languages[0].code : engine.detect(samples, languages.map(language => language.code))
  if (code === undefined) return ''
  const { file } = languages.find(language => language.code === code)
  if (!engine.has(file)) use(file, bytes => engine.load(file, bytes))
  return engine.transcribe(file, samples, code)
}

parentPort.on('message', (job) => {
  const started = performance.now()
  try {
    const text = recognize(job)
    parentPort.postMessage({ text, seconds: (performance.now() - started) / 1000 })
  } catch (error) {
    parentPort.postMessage({ error: error.message, file: error.file })
  }
})
