/**
 * The two-worker job that the end-to-end tests run on every surface.
 *
 * The orchestrator delegates two files, waits for both reports, then answers.
 * Each worker writes the one file its task names.
 */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startComputer, startDeepSeek, startGemini } from './vendors.js'

const MOST_WAITS = 12

/**
 * Start both stand-ins and a temporary workspace.
 * @param {{ computer?: boolean }} [options] - `computer` also starts a remote computer, which each worker uses before it reports.
 * @returns {Promise<object>} the workspace, launch environment, recorded requests and `close`.
 */
export async function startScenario({ computer: withComputer = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'gemseek-test-'))
  const workspace = join(root, 'workspace')
  mkdirSync(workspace)

  let orchestratorTurns = 0
  const gemini = await startGemini((body) => {
    const turn = orchestratorTurns++
    const seen = JSON.stringify(body.contents)
    if (turn === 0) {
      return {
        text: 'Two files, two workers.',
        calls: ['alpha', 'beta'].map(name => ({
          name: 'delegate',
          args: { description: `Write ${name}.txt`, prompt: `You own ${name}.txt and no other file. Write ${name} into it.` },
        })),
      }
    }
    const finished = ['report:alpha', 'report:beta'].every(report => seen.includes(report))
    if (!finished && turn < MOST_WAITS) return { calls: [{ name: 'wait_agent', args: {} }] }
    return { text: finished ? 'Both files are written and checked.' : 'A worker did not report.' }
  })

  const computer = withComputer ? await startComputer('test-computer-token') : undefined

  const deepseek = await startDeepSeek((body) => {
    const seen = JSON.stringify(body.messages)
    // The harness also asks a worker model for a session title; that request carries no tools.
    if (!body.tools?.length) return { text: 'Write two files' }
    const name = seen.includes('You own alpha.txt') ? 'alpha' : 'beta'
    if (!seen.includes('tool_result')) {
      return { calls: [{ name: 'write', args: { file_path: join(workspace, `${name}.txt`), content: `${name}\n` } }] }
    }
    if (withComputer && !seen.includes('computer ran')) {
      return { calls: [{ name: 'mcp__computer__code', args: { code: `test ${name}` } }] }
    }
    return { text: `report:${name}` }
  })

  return {
    workspace,
    gemini,
    deepseek,
    computer,
    env: {
      PATH: process.env.PATH,
      // Windows needs these to start a process and find its temporary folder.
      ...Object.fromEntries(['SystemRoot', 'TEMP', 'TMP', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA', 'PATHEXT', 'ComSpec']
        .filter(name => process.env[name] !== undefined).map(name => [name, process.env[name]])),
      HOME: root,
      GEMSEEK_HOME: join(root, 'home'),
      GEMINI_API_KEY: 'test-gemini-key',
      DEEPSEEK_API_KEY: 'test-deepseek-key',
      GEMSEEK_GEMINI_BASE_URL: `${gemini.url}/v1beta`,
      DEEPSEEK_BASE_URL: deepseek.url,
      NO_PROXY: '127.0.0.1',
      ...computer && { GEMSEEK_COMPUTER_URL: `${computer.url}/mcp`, GEMSEEK_COMPUTER_TOKEN: 'test-computer-token' },
    },
    async close() {
      await Promise.all([gemini.close(), deepseek.close(), computer?.close()])
      rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    },
  }
}
