/**
 * Runs the gemseek server as a child process.
 * @module gemseek-desktop/lib/server
 */
import { spawn } from 'node:child_process'

/** The first start after an install took 35 seconds on a fast Windows machine, because its virus scanner reads every file first. */
const START_TIMEOUT_MS = 240_000
const STOP_TIMEOUT_MS = 5_000
/** Enough of the newest output to explain a failure. */
const KEPT_OUTPUT = 4_000

/**
 * Start the server and wait until it prints its address.
 * @param {{ args: string[], env: NodeJS.ProcessEnv, cwd: string }} launch - from `planLaunch`.
 * @param {(output: string) => void} onExit - called when a server that had started stops.
 * @returns {Promise<{ address: string, origin: string, stop: () => Promise<void> }>} the running server.
 * @throws {Error} with the newest output when the server does not start.
 */
export async function startServer({ args, env, cwd }, onExit) {
  const child = spawn(process.execPath, args, {
    cwd,
    // The app's own executable is also a Node.js runtime. The harness keeps this variable away from programs it starts.
    env: { ...env, ELECTRON_RUN_AS_NODE: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })
  const exited = new Promise(resolve => child.once('close', resolve))
  let output = ''
  let address
  const report = () => output.replace(/token=\S+/g, 'token=…').trim()

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      reject(new Error(`The server did not start within ${START_TIMEOUT_MS / 1000} seconds.\n${report()}`))
    }, START_TIMEOUT_MS)
    const read = (text) => {
      output = (output + text).slice(-KEPT_OUTPUT)
      address ??= /http:\/\/127\.0\.0\.1:\d+\/\?token=\S+/.exec(output)?.[0]
      if (address !== undefined) {
        clearTimeout(timer)
        resolve()
      }
    }
    child.stdout.setEncoding('utf8').on('data', read)
    child.stderr.setEncoding('utf8').on('data', read)
    child.once('error', (error) => {
      clearTimeout(timer)
      reject(error)
    })
    void exited.then((code) => {
      clearTimeout(timer)
      if (address === undefined) reject(new Error(`The server stopped with code ${code}.\n${report()}`))
      else onExit(report())
    })
  })

  return {
    address,
    origin: new URL(address).origin,
    async stop() {
      if (child.exitCode !== null || child.signalCode !== null) return
      if (process.platform === 'win32') {
        // Windows has no SIGTERM, and ending only the server would leave its commands running.
        spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true })
      } else {
        child.kill('SIGTERM')
      }
      const timer = setTimeout(() => child.kill('SIGKILL'), STOP_TIMEOUT_MS)
      await exited
      clearTimeout(timer)
    },
  }
}
