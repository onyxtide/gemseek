/**
 * Calls tinyasr, which is compiled to WebAssembly, from JavaScript.
 *
 * The functions are those of tinyasr's C interface (`tinyasr.h` and
 * `tinylid.h`). Memory passed in belongs to the caller and is freed here.
 * @module gemseek/plugins/dictation/engine
 */
const ERROR_BYTES = 512
const LANGUAGE_BYTES = 32
/** Audio handed over per call, in samples: 10 seconds. */
const CHUNK = 160_000

/** Speech recognition and language detection. Load the language detector, then the voice detector, then recognizers. */
export class Engine {
  #wasm
  #vad
  #detector
  #models = new Map()

  /** @param {BufferSource} wasm - the compiled library. */
  constructor(wasm) {
    this.#wasm = new WebAssembly.Instance(new WebAssembly.Module(wasm), { env: { now: () => performance.now() / 1000 } }).exports
  }

  /** @param {Uint8Array} detector - the unpacked language detector. */
  loadLanguageDetector(detector) {
    this.#detector = this.#with(detector, (at, size) => this.#wasm.tinylid_load(at, size))
    if (this.#detector === 0) throw new Error('The language detector is damaged')
  }

  /** @param {Uint8Array} vad - the unpacked voice detector. */
  loadVoiceDetector(vad) {
    if (this.#with(vad, (at, size) => this.#wasm.tinylid_set_vad(this.#detector, at, size)) !== 0) {
      throw new Error('The voice detector is damaged')
    }
    this.#vad = vad
  }

  /** Lend bytes to the library for one call. */
  #with(bytes, call) {
    const at = this.#wasm.tinyasr_alloc(bytes.byteLength)
    try {
      new Uint8Array(this.#wasm.memory.buffer, at, bytes.byteLength)
        .set(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength))
      return call(at, bytes.byteLength)
    } finally {
      this.#wasm.tinyasr_dealloc(at, bytes.byteLength)
    }
  }

  #withText(text, call) {
    return this.#with(new TextEncoder().encode(`${text}\0`), call)
  }

  /** Read a zero-terminated string. */
  #text(at) {
    const memory = new Uint8Array(this.#wasm.memory.buffer)
    return new TextDecoder().decode(memory.subarray(at, memory.indexOf(0, at)))
  }

  /** Run a call that returns an object, or 0 and a reason. */
  #create(call) {
    return this.#with(new Uint8Array(ERROR_BYTES), (reason, size) => {
      const object = call(reason, size)
      if (object === 0) throw new Error(this.#text(reason))
      return object
    })
  }

  /**
   * @param {string} name - a recognizer.
   * @returns {boolean} whether it is in memory.
   */
  has(name) {
    return this.#models.has(name)
  }

  /**
   * Keep a recognizer in memory.
   * @param {string} name - the name to call it by.
   * @param {Uint8Array} model - the unpacked model.
   */
  load(name, model) {
    this.#models.set(name, this.#with(model, (at, size) => this.#with(this.#vad, (vad, vadSize) =>
      this.#create((reason, reasonSize) => this.#wasm.tinyasr_load(at, size, vad, vadSize, reason, reasonSize)))))
  }

  /**
   * Pick the language that is spoken.
   * @param {Float32Array} samples - 16 kHz mono audio.
   * @param {readonly string[]} candidates - language codes to choose from.
   * @returns {string | undefined} one candidate, or undefined when nothing is spoken.
   */
  detect(samples, candidates) {
    return this.#withText(candidates.join(','), codes => this.#with(samples, at =>
      this.#with(new Uint8Array(LANGUAGE_BYTES), (language, size) =>
        this.#wasm.tinylid_detect(this.#detector, at, samples.length, codes, language, size, 0) === 1
          ? this.#text(language) : undefined)))
  }

  /**
   * Write down a whole recording.
   * @param {string} name - a loaded recognizer.
   * @param {Float32Array} samples - 16 kHz mono audio.
   * @param {string} language - one language code of that recognizer.
   * @returns {string} the words, empty when nothing is spoken.
   */
  transcribe(name, samples, language) {
    const recording = this.#withText(language, code => this.#create((reason, size) =>
      this.#wasm.tinyasr_file_new(this.#models.get(name), code, 0, reason, size)))
    let text = ''
    const collect = () => {
      for (let at; (at = this.#wasm.tinyasr_file_next(recording)) !== 0;) {
        for (const word of JSON.parse(this.#text(at))) text += text === '' || word.join ? word.text : ` ${word.text}`
      }
    }
    try {
      for (let from = 0; from < samples.length; from += CHUNK) {
        const part = samples.subarray(from, from + CHUNK)
        this.#with(part, at => this.#wasm.tinyasr_file_push(recording, at, part.length))
        collect()
      }
      this.#wasm.tinyasr_file_finish(recording)
      collect()
      return text
    } finally {
      this.#wasm.tinyasr_file_free(recording)
    }
  }
}
