/**
 * Builds the DeepSeek Harness launch for each gemseek command.
 *
 * gemseek adds configuration and plugins to the published `dsh` launcher. It
 * does not change or copy the launcher.
 * @module gemseek
 */
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join, parse as parsePath, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)

/** A mistake in the command line; the message is complete and needs no stack. */
export class UsageError extends Error {}

/** Permission names gemseek accepts, mapped to the harness presets. */
const PERMISSIONS = { 'read-only': 'read-only', workspace: 'workspace-write', full: 'danger-full-access' }

const SHARED_OPTIONS = {
  orchestrator: { type: 'string' },
  worker: { type: 'string' },
  workers: { type: 'string' },
  budget: { type: 'string' },
  workspace: { type: 'string', short: 'C' },
  permission: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
}

const COMMANDS = {
  run: {
    profile: 'headless',
    patches: ['core', 'headless'],
    options: { json: { type: 'boolean' }, session: { type: 'string' } },
  },
  web: {
    profile: 'web',
    patches: ['core', 'web'],
    options: {
      'host': { type: 'string' },
      'port': { type: 'string' },
      'no-open': { type: 'boolean' },
      'public-url': { type: 'string' },
      'trusted-host': { type: 'string', multiple: true },
      'tls-cert': { type: 'string' },
      'tls-key': { type: 'string' },
    },
  },
}

/** Text printed by `gemseek --help`. */
export const HELP = `gemseek: Gemini plans and checks, DeepSeek workers write the code.

Usage:
  gemseek run [options] "<task>"   run one task in this folder, print the result
  gemseek web [options]            open the app in a browser
  gemseek doctor                   check keys and setup without calling a model

Options for run and web:
  -C, --workspace <dir>     folder to work in (default: current folder,
                            or ~/gemseek when web starts in the home folder)
      --orchestrator <id>   Gemini model that plans (default: gemini-4-neon)
      --worker <id>         DeepSeek model that works (default: deepseek-flash)
      --workers <n>         most workers running at once (default: 8)
      --budget <usd>        stop at this estimated spend; 0 for no limit (default: 5)
      --permission <mode>   read-only, workspace or full (default: workspace)

Options for run:
      --json                print events as JSON lines
      --session <id>        continue an earlier run

Options for web:
      --port <n>  --host <ip>  --no-open
      --public-url <url>  --trusted-host <host>  --tls-cert <file>  --tls-key <file>

Keys come from GEMINI_API_KEY and DEEPSEEK_API_KEY, or from the app's settings.
To add a remote Linux computer, set GEMSEEK_COMPUTER_URL and GEMSEEK_COMPUTER_TOKEN.
All of these can also go in the file ~/.gemseek/.env.
gemseek signs in with API keys only. It never uses a Google product login.
`

/**
 * The folder holding gemseek's settings, keys and session logs.
 * @param {NodeJS.ProcessEnv} env - launch environment.
 * @returns {string} absolute path.
 */
export function gemseekHome(env) {
  return resolve(env.GEMSEEK_HOME || join(homedir(), '.gemseek'))
}

/** @returns {string} absolute path of the installed `dsh` entry point. */
export function dshEntry() {
  const manifest = require.resolve('@deepseek-ai/dsh/package.json')
  return join(dirname(manifest), require(manifest).bin.dsh)
}

function number(name, value, { min, integer }) {
  const parsed = Number(value)
  if (value.trim() === '' || !Number.isFinite(parsed) || parsed < min || (integer && !Number.isInteger(parsed))) {
    throw new UsageError(`--${name} must be ${integer ? 'a whole number' : 'a number'} of at least ${min}, not "${value}"`)
  }
  return String(parsed)
}

function parse(args, options) {
  try {
    return parseArgs({ args, options, allowPositionals: true })
  } catch (error) {
    throw new UsageError(error.message)
  }
}

/**
 * Turn a gemseek command line into a `dsh` launch.
 * @param {readonly string[]} argv - arguments after the program name.
 * @param {NodeJS.ProcessEnv} env - launch environment.
 * @param {string} cwd - folder the command was started in.
 * @returns {{ help: true } | { help: false, args: string[], env: NodeJS.ProcessEnv, cwd: string, createFolder: boolean }} the launch.
 * @throws {UsageError} when the command line is not valid.
 */
export function planLaunch(argv, env, cwd) {
  const [name, ...rest] = argv
  const command = Object.hasOwn(COMMANDS, name ?? '') ? COMMANDS[name] : undefined
  if (command === undefined) throw new UsageError(`unknown command "${name}"`)
  const { values, positionals } = parse(rest, { ...SHARED_OPTIONS, ...command.options })
  if (values.help) return { help: true }

  const permission = values.permission ?? 'workspace'
  if (!Object.hasOwn(PERMISSIONS, permission)) {
    throw new UsageError(`--permission must be one of ${Object.keys(PERMISSIONS).join(', ')}, not "${permission}"`)
  }

  const appArgs = []
  if (name === 'run') {
    const task = positionals.join(' ').trim()
    if (task === '') throw new UsageError('run needs a task, for example: gemseek run "fix the failing test"')
    if (values.json) appArgs.push('--json')
    if (values.session) appArgs.push('--session-id', values.session)
    appArgs.push('--', task)
  } else {
    if (positionals.length > 0) throw new UsageError(`web takes no task, but got "${positionals.join(' ')}"`)
    for (const key of ['host', 'port', 'public-url', 'tls-cert', 'tls-key']) {
      if (values[key] !== undefined) appArgs.push(`--${key}`, values[key])
    }
    for (const host of values['trusted-host'] ?? []) appArgs.push('--trusted-host', host)
    if (values['no-open']) appArgs.push('--no-open')
  }

  const launchEnv = {
    ...env,
    DSH_HOME: gemseekHome(env),
    DSH_PERMISSION_MODE: PERMISSIONS[permission],
    // Turns off both upstream telemetry channels, including rows a later upstream version adds.
    DSH_TELEMETRY_DISABLED: '1',
    GEMSEEK_ORCHESTRATOR_PROMPT: join(ROOT, 'config', 'orchestrator.md'),
    GEMSEEK_REPORT_SPEND: '1',
  }
  if (values.orchestrator) launchEnv.GEMSEEK_ORCHESTRATOR_MODEL = values.orchestrator
  if (values.worker) launchEnv.GEMSEEK_WORKER_MODEL = values.worker
  if (values.workers) launchEnv.GEMSEEK_MAX_WORKERS = number('workers', values.workers, { min: 1, integer: true })
  if (values.budget) launchEnv.GEMSEEK_BUDGET_USD = number('budget', values.budget, { min: 0, integer: false })

  let folder = resolve(cwd, values.workspace ?? '.')
  // Started from a launcher or a fresh terminal, the current folder is the home folder or the root of
  // the disk. Agents should not get all of it by accident, so the app falls back to a folder of its own.
  const ownFolder = name === 'web' && values.workspace === undefined
    && (folder === homedir() || folder === parsePath(folder).root)
  if (ownFolder) folder = join(homedir(), 'gemseek')

  const patches = command.patches.flatMap(file => ['--patch', join(ROOT, 'config', `${file}.patch.yml`)])
  return {
    help: false,
    args: [dshEntry(), '--profile', command.profile, ...patches, ...appArgs],
    env: launchEnv,
    cwd: folder,
    createFolder: ownFolder,
  }
}
