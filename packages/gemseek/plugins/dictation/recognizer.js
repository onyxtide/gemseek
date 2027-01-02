/**
 * Runs the worker thread that recognizes speech.
 * @module gemseek/plugins/dictation/recognizer
 */
import { Worker } from 'node:worker_threads'

/** A recording could not be written down. `file` names a downloaded file that is damaged, if that is why. */
export class RecognitionError extends Error {
  constructor(message, file) {
    super(message)
    this.file = file
  }
}

/** One worker thread, started for the first job and stopped after a quiet while to give its memory back. */
export class Recognizer {
  #directory
  #idleMs
  #worker
  #idle
  #last = Promise.resolve()

  /**
   * @param {string} directory - the folder of downloaded files.
   * @param {number} idleMs - how long to keep the worker after its last job.
   */
  constructor(directory, idleMs) {
    this.#directory = directory
    this.#idleMs = idleMs
  }

  /**
   * Write down one recording. Jobs wait for each other.
   * @param {{ samples: Float32Array, languages: readonly { code: string, file: string }[] }} job - what to recognize.
   * @param {AbortSignal} signal - gives the job up.
   * @returns {Promise<{ text: string, seconds: number }>} the words, and the time it took.
   */
  async run(job, signal) {
    signal.throwIfAborted()
    const turn = this.#last
    const result = turn.then(() => this.#run(job, signal))
    this.#last = result.catch(() => {})
    // A job that is given up before its turn ends at once, and leaves the one before it alone.
    const { promise: givenUp, reject } = Promise.withResolvers()
    const onAbort = () => reject(signal.reason)
    signal.addEventListener('abort', onAbort, { once: true })
    void turn.then(() => signal.removeEventListener('abort', onAbort))
    return Promise.race([result, givenUp])
  }

  async #run(job, signal) {
    signal.throwIfAborted()
    clearTimeout(this.#idle)
    const worker = this.#worker ??= new Worker(new URL('./worker.js', import.meta.url), { workerData: { directory: this.#directory } })
    const { promise, resolve, reject } = Promise.withResolvers()
    const onExit = () => reject(new RecognitionError('The recognizer stopped'))
    const onAbort = () => reject(signal.reason)
    worker.once('message', resolve)
    worker.once('error', reject)
    worker.once('exit', onExit)
    signal.addEventListener('abort', onAbort, { once: true })
    try {
      worker.postMessage(job)
      const answer = await promise
      if (answer.error !== undefined) throw new RecognitionError(answer.error, answer.file)
      this.#idle = setTimeout(() => void this.stop(), this.#idleMs).unref()
      return answer
    } catch (error) {
      // The worker cannot be interrupted, and after a failure its memory may hold half a model.
      await this.stop()
      throw error
    } finally {
      signal.removeEventListener('abort', onAbort)
      worker.off('message', resolve).off('error', reject).off('exit', onExit)
    }
  }

  /** Stop the worker and free its memory. The next job starts a new one. */
  async stop() {
    clearTimeout(this.#idle)
    const worker = this.#worker
    this.#worker = undefined
    await worker?.terminate()
  }
}
