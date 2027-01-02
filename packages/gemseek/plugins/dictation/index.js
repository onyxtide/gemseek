/**
 * Dictation: writes down what is said into the microphone, without sending the
 * recording anywhere.
 *
 * DeepSeek Harness draws the microphone button and its settings, and asks a
 * recognizer for the words. This plugin is that recognizer. It runs tinyasr
 * (https://github.com/dkaraush/tinyasr) on the computer that runs gemseek.
 * @module gemseek/plugins/dictation
 */
import { AsyncLocalStorage } from 'node:async_hooks'
import z from '@deepseek-ai/schemastery'
import { DownloadError, Files } from './files.js'
import { FILES, filesFor, LANGUAGES, languagesFor, SOURCE } from './models.js'
import { RecognitionError, Recognizer } from './recognizer.js'

/** The name by which settings refer to this recognizer. */
export const PROVIDER_ID = 'tinyasr-local'

/** Progress is reported to the page at most this often. */
const PROGRESS_MS = 200
const WAVE_HEADER_BYTES = 44
const SAMPLE_RATE = 16_000

/**
 * Runs a function as if it were called from here, when gemseek starts. The harness refuses to save a setting while
 * it turns a plugin on, and tells that by the calling context. From here the save waits for its turn instead.
 */
const outside = AsyncLocalStorage.snapshot()

export const name = 'gemseek-dictation'
export const Config = z.object({
  /** Where the downloaded files are kept. */
  directory: z.string().required(),
  /** Address of the folder that the files come from. They must be the files listed in `models.js`. */
  source: z.string().default(SOURCE),
  /** The computer's language, such as `el-GR`. Empty asks the system. */
  locale: z.string().default(''),
  /** How long the recognizer stays in memory after a recording. */
  idleMinutes: z.number().min(0).default(5),
})

/**
 * Read a recording from the harness, which is always 16-bit mono at 16 kHz behind a 44-byte header.
 * @param {Uint8Array} wave - the whole file.
 * @returns {Float32Array} samples from -1 to 1.
 */
export function samplesOf(wave) {
  const view = new DataView(wave.buffer, wave.byteOffset, wave.byteLength)
  return Float32Array.from({ length: (wave.byteLength - WAVE_HEADER_BYTES) >> 1 }, (_, i) =>
    view.getInt16(WAVE_HEADER_BYTES + i * 2, true) / 32_768)
}

/** The recognizer as the harness sees it. */
export class Dictation {
  #files
  #recognizer
  #locale
  #languages
  #listeners = new Set()
  #state
  #task
  #cancel

  /**
   * @param {Files} files - downloaded files.
   * @param {Recognizer} recognizer - runs the jobs.
   * @param {string} locale - the computer's language.
   */
  constructor(files, recognizer, locale) {
    this.#files = files
    this.#recognizer = recognizer
    this.#locale = locale
    this.choose('auto')
    this.info = {
      id: PROVIDER_ID,
      name: 'tinyasr',
      location: 'host-local',
      languages: LANGUAGES,
      setupEstimate: {
        // Shown in gigabytes, so both are rounded up. One language file is at most 40 MB.
        recommendedDiskBytes: 100e6,
        expectedMemoryBytes: 400e6,
        minimumMinutes: 1,
        maximumMinutes: 5,
      },
    }
    this.preparation = {
      snapshot: () => this.#state,
      subscribe: (listener) => {
        this.#listeners.add(listener)
        return () => this.#listeners.delete(listener)
      },
      prepare: () => this.#prepare(),
      cancel: () => this.cancel(),
    }
  }

  #set(state) {
    this.#state = state
    for (const listener of this.#listeners) listener()
  }

  #missing() {
    return this.#files.missing(filesFor(this.#languages))
  }

  /**
   * Change the language, which may need other files.
   * @param {string} choice - one entry of the language menu.
   */
  choose(choice) {
    this.#languages = languagesFor(choice, this.#locale)
    // A running download looks at the languages again before it finishes.
    if (this.#task === undefined) this.#set({ phase: this.#missing().length === 0 ? 'ready' : 'unprepared' })
  }

  #prepare() {
    if (this.#task !== undefined) return
    this.#cancel = new AbortController()
    this.#task = this.#download(this.#cancel.signal).then(
      () => ({ phase: 'ready' }),
      error => this.#cancel.signal.aborted
        ? { phase: 'cancelled' }
        : { phase: 'failed', message: error.message, ...error instanceof DownloadError ? { download: error.download } : {} },
    ).then((state) => {
      this.#task = undefined
      this.#set(state)
    })
  }

  async #download(signal) {
    for (let missing; (missing = this.#missing()).length > 0;) {
      const [resource] = missing
      const totalBytes = this.#files.size([resource])
      let told = 0
      const progress = (completedBytes) => {
        if (Date.now() - told < PROGRESS_MS) return
        told = Date.now()
        if (!signal.aborted) this.#set({ phase: 'downloading', resource, completedBytes, totalBytes })
      }
      progress(0)
      await this.#files.download(resource, signal, progress)
    }
  }

  /** Stop a running download. Files that arrived whole are kept. */
  async cancel() {
    if (this.#task === undefined) return
    if (!this.#cancel.signal.aborted) {
      this.#cancel.abort()
      this.#set({ phase: 'cancelling', startedAt: Date.now() })
    }
    await this.#task
  }

  /**
   * Write down one recording.
   * @param {{ audio: Uint8Array, language: string }} input - a WAV file and an entry of the language menu.
   * @param {AbortSignal} signal - gives the recording up.
   * @returns {Promise<{ text: string, audioSeconds: number, inferenceSeconds: number }>} the words.
   */
  async transcribe({ audio, language }, signal) {
    const languages = languagesFor(language, this.#locale)
    if (this.#files.missing(filesFor(languages)).length > 0) throw new Error('Dictation is not set up for this language')
    const samples = samplesOf(audio)
    try {
      const { text, seconds } = await this.#recognizer.run({ samples, languages }, signal)
      return { text, audioSeconds: samples.length / SAMPLE_RATE, inferenceSeconds: seconds }
    } catch (error) {
      if (error instanceof RecognitionError && error.file !== undefined) {
        // Offer the download again instead of failing on the same file for good.
        this.#files.discard(error.file)
        if (this.#task === undefined) this.#set({ phase: 'failed', message: error.message })
      }
      throw error
    }
  }

  /** Stop all work and free the memory. */
  async close() {
    await this.cancel()
    await this.#recognizer.stop()
  }
}

/** Keep up with the chosen language, and choose this recognizer where no other one can be. */
async function follow(ctx, dictation, signal) {
  let chosen = 'auto'
  for await (const { providers, selection } of ctx.speechToText.follow(signal)) {
    if (selection.language !== chosen) dictation.choose(chosen = selection.language)
    // The harness's automatic choice only knows recognizers that gemseek turns off.
    if (selection.mode === 'auto' && !providers.some(({ id }) => id === selection.providerId)) {
      await outside(() => ctx.speechToText.configure({ providerId: PROVIDER_ID }))
    }
  }
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx - plugin context.
 * @param {{ directory: string, source: string, locale: string, idleMinutes: number }} config - settings.
 */
export function apply(ctx, { directory, source, locale, idleMinutes }) {
  // Asked for here and not in an `inject` export, because the harness warns about a plugin that keeps waiting, as this
  // one does while voice input is off.
  ctx.inject(['speechToText', 'settings'], (ctx) => {
    const dictation = new Dictation(new Files(directory, source, FILES), new Recognizer(directory, idleMinutes * 60_000),
      locale || Intl.DateTimeFormat().resolvedOptions().locale)
    ctx.effect(() => {
      const unregister = ctx.speechToText.register(dictation)
      const stop = new AbortController()
      follow(ctx, dictation, stop.signal).catch((error) => {
        if (!stop.signal.aborted) process.stderr.write(`gemseek: dictation settings cannot be followed: ${error.message}\n`)
      })
      return async () => {
        stop.abort()
        await unregister()
        await dictation.close()
      }
    })
  })
}
