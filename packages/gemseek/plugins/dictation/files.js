/**
 * Keeps the downloaded files: what is missing, and how to get it.
 * @module gemseek/plugins/dictation/files
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { open, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'

/** A connection that sends nothing for this long is given up. */
const STALL_MS = 60_000

/** A download that did not work. `download` has the fields that the voice settings page explains. */
export class DownloadError extends Error {
  constructor(message, download, options) {
    super(message, options)
    this.download = download
  }
}

/** Name the kind of failure for the settings page. */
function reasonFor(error) {
  const code = error.cause?.code ?? error.code ?? ''
  if (/^(?:ENOTFOUND|EAI_AGAIN)$/.test(code)) return 'dns'
  if (/CERT|SIGNED|TLS|SSL/.test(code)) return 'certificate'
  if (/^(?:ENOSPC|EACCES|EPERM|EROFS|EDQUOT)$/.test(code)) return 'storage'
  if (error.name === 'TimeoutError' || /TIMEDOUT|TIMEOUT/.test(code)) return 'timeout'
  return 'network'
}

/** One folder of files that were checked when they were downloaded. */
export class Files {
  #directory
  #source
  #known

  /**
   * @param {string} directory - where files are kept; made when the first one arrives.
   * @param {string} source - address of the folder to download from.
   * @param {Record<string, { bytes: number, sha256: string }>} known - what each file must be.
   */
  constructor(directory, source, known) {
    this.#directory = directory
    this.#source = source
    this.#known = known
  }

  /** @returns {string} the folder. */
  get directory() {
    return this.#directory
  }

  /**
   * @param {readonly string[]} names - files that are needed.
   * @returns {string[]} those that still have to be downloaded.
   */
  missing(names) {
    return names.filter(name => !existsSync(join(this.#directory, name)))
  }

  /**
   * @param {readonly string[]} names - file names.
   * @returns {number} their size together.
   */
  size(names) {
    return names.reduce((sum, name) => sum + this.#known[name].bytes, 0)
  }

  /** @param {string} name - a file that turned out to be unusable. */
  discard(name) {
    rmSync(join(this.#directory, name), { force: true })
  }

  /**
   * Download one file and keep it if it is the expected one.
   * @param {string} name - file name.
   * @param {AbortSignal} signal - stops the download.
   * @param {(bytes: number) => void} progress - told how many bytes have arrived.
   * @throws {DownloadError} when the file cannot be had or is not the expected one.
   */
  async download(name, signal, progress) {
    const { bytes, sha256 } = this.#known[name]
    const url = `${this.#source}/${name}`
    // Each process writes its own partial file, so that two of them do not mix.
    const partial = join(this.#directory, `${name}.${process.pid}.part`)
    const failure = (reason, message, details, options) =>
      new DownloadError(message, { resource: name, source: new URL(url).origin, reason, ...details }, options)
    const stalled = new AbortController()
    const timer = setTimeout(() => stalled.abort(new DOMException('The download stopped moving', 'TimeoutError')), STALL_MS)
    try {
      mkdirSync(this.#directory, { recursive: true })
      const response = await fetch(url, { signal: AbortSignal.any([signal, stalled.signal]) })
      if (!response.ok) {
        await response.body?.cancel()
        throw failure('http', `${url} answered ${response.status}`, { status: response.status })
      }
      const hash = createHash('sha256')
      let arrived = 0
      const file = await open(partial, 'w')
      try {
        for await (const chunk of response.body) {
          timer.refresh()
          arrived += chunk.length
          if (arrived > bytes) break
          hash.update(chunk)
          await file.writeFile(chunk)
          progress(arrived)
        }
      } finally {
        await file.close()
      }
      if (arrived !== bytes || hash.digest('hex') !== sha256) {
        throw failure('integrity', `${url} is not the file that was expected`)
      }
      await rename(partial, join(this.#directory, name))
    } catch (error) {
      signal.throwIfAborted()
      if (error instanceof DownloadError) throw error
      const reason = reasonFor(error)
      const code = error.cause?.code ?? error.code
      throw failure(reason, `Could not download ${url}: ${error.cause?.message ?? error.message}`, typeof code === 'string' ? { code } : {}, { cause: error })
    } finally {
      clearTimeout(timer)
      await rm(partial, { force: true })
    }
  }
}
