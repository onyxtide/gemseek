import { spawn } from 'node:child_process'
import { resolve } from 'node:path'

const BIN = resolve(import.meta.dirname, '../../packages/gemseek/bin/gemseek.js')

/**
 * Run `gemseek run` in a scenario's workspace until it exits.
 * @param {{ workspace: string, env: NodeJS.ProcessEnv }} scenario - from `startScenario`.
 * @returns {Promise<{ code: number, stdout: string, stderr: string }>} what it printed.
 */
export async function runJob({ workspace, env }) {
  const child = spawn(process.execPath, [BIN, 'run', '-C', workspace, 'Make two files'], { env })
  let stdout = ''
  let stderr = ''
  child.stdout.setEncoding('utf8').on('data', (text) => { stdout += text })
  child.stderr.setEncoding('utf8').on('data', (text) => { stderr += text })
  const code = await new Promise(done => child.on('close', done))
  return { code, stdout, stderr }
}
