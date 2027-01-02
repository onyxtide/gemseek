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

function use(file, load) {
  try {
    return load(gunzipSync(readFileSync(join(workerData.directory, file))))
  } catch (error) {
    throw error instanceof DamagedFile ? error : new DamagedFile(file, error)
  }
}

let engine

function recognize({ samples, languages }) {
  engine ??= use(VOICE_DETECTOR, voice => use(LANGUAGE_DETECTOR, language =>
    new Engine(readFileSync(new URL('./tinyasr.wasm', import.meta.url)), voice, language)))
  const code = languages.length === 1 ? languages[0].code : engine.detect(samples, languages.map(language => language.code))
  if (code === undefined) return ''
  const { file } = languages.find(language => language.code === code)
  use(file, model => engine.load(file, model))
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
