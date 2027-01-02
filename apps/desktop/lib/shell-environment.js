/**
 * Reads the environment of the person's login shell.
 *
 * An app started from the Dock gets a short PATH and no variables from shell
 * startup files, so agents would not find tools such as git or npm, and API
 * keys set there would look missing.
 * @module gemseek-desktop/lib/shell-environment
 */
import { execFile } from 'node:child_process'
import { userInfo } from 'node:os'

const TIMEOUT_MS = 8_000
const MARK = '__gemseek_environment__'
/** Set by the app or by the probe itself, so the shell's copies are not wanted. */
const IGNORED = new Set(['ELECTRON_RUN_AS_NODE', 'PWD', 'OLDPWD', 'SHLVL', '_'])

/**
 * Pull the variables out of what the shell printed around them.
 * @param {string} output - shell output, which can include greetings and prompts.
 * @returns {NodeJS.ProcessEnv | undefined} the variables, or undefined when they are not there.
 */
export function parseShellOutput(output) {
  const [, text] = output.split(MARK)
  if (text === undefined) return undefined
  return Object.fromEntries(text.split('\0').filter(line => line.includes('='))
    .map(line => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)])
    .filter(([name]) => !IGNORED.has(name)))
}

/**
 * @returns {Promise<NodeJS.ProcessEnv>} this process's variables, with the login shell's over them
 *   on Mac. When the shell cannot be read, this process's variables alone.
 */
export async function readShellEnvironment() {
  const own = { ...process.env }
  if (process.platform !== 'darwin') return own
  const shell = process.env.SHELL || userInfo().shell || '/bin/zsh'
  const output = await new Promise((resolve) => {
    const script = `printf '%s' '${MARK}'; command env -0; printf '%s' '${MARK}'`
    const child = execFile(shell, ['-ilc', script], { timeout: TIMEOUT_MS, maxBuffer: 4_000_000, env: { ...own, DISABLE_AUTO_UPDATE: 'true' } },
      (_error, stdout) => resolve(stdout))
    child.stdin.end()
  })
  return { ...own, ...parseShellOutput(output) }
}
