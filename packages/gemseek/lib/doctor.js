/**
 * Checks a gemseek setup without calling a model or the network.
 * @module gemseek/lib/doctor
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { dshEntry, gemseekHome } from './index.js'

const KEYS = [
  ['GEMINI_API_KEY', 'Gemini (orchestrator)', 'https://aistudio.google.com/apikey'],
  ['DEEPSEEK_API_KEY', 'DeepSeek (workers)', 'https://platform.deepseek.com/api_keys'],
]

/**
 * Describe the setup. Key values are never included.
 * @param {NodeJS.ProcessEnv} env - launch environment.
 * @returns {{ text: string, ok: boolean }} a report, and whether both keys were found.
 */
export function diagnose(env) {
  const home = gemseekHome(env)
  const stored = ['.credentials.yaml', '.env']
    .map(file => join(home, file))
    .filter(file => existsSync(file))
    .map(file => readFileSync(file, 'utf8'))
    .join('\n')
  const lines = [`Settings folder  ${home}`, `Harness          ${dshEntry()}`]
  let ok = true
  for (const [name, label, url] of KEYS) {
    const source = env[name] ? 'found in the environment' : stored.includes(name) ? 'found in the settings folder' : undefined
    if (source === undefined) ok = false
    lines.push(`${label.padEnd(22)} ${source ?? `missing. Set ${name}, or add it in the app's settings. Get one at ${url}`}`)
  }
  return { text: `${lines.join('\n')}\n`, ok }
}
