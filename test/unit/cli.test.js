import assert from 'node:assert/strict'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { gemseekHome, planLaunch, UsageError } from '../../packages/gemseek/lib/index.js'
import { diagnose } from '../../packages/gemseek/lib/doctor.js'

const cwd = tmpdir()

test('run passes the task after -- so a task may start with a dash', () => {
  const launch = planLaunch(['run', '--json', '--', '--fix', 'it'], {}, cwd)
  assert.deepEqual(launch.args.slice(-3), ['--json', '--', '--fix it'])
  assert.equal(launch.args[launch.args.indexOf('--profile') + 1], 'headless')
})

test('options reach the harness through the environment', () => {
  const { env } = planLaunch(['run', '--orchestrator', 'g', '--worker', 'd', '--workers', '3', '--budget', '0', '--permission', 'read-only', 'task'], { KEEP: '1' }, cwd)
  assert.equal(env.GEMSEEK_ORCHESTRATOR_MODEL, 'g')
  assert.equal(env.GEMSEEK_WORKER_MODEL, 'd')
  assert.equal(env.GEMSEEK_MAX_WORKERS, '3')
  assert.equal(env.GEMSEEK_BUDGET_USD, '0')
  assert.equal(env.DSH_PERMISSION_MODE, 'read-only')
  assert.equal(env.KEEP, '1')
})

test('upstream telemetry is always off', () => {
  for (const argv of [['run', 'task'], ['web']]) {
    assert.equal(planLaunch(argv, { DSH_TELEMETRY_DISABLED: '' }, cwd).env.DSH_TELEMETRY_DISABLED, '1')
  }
})

test('settings stay apart from a DeepSeek Harness installation', () => {
  const { env } = planLaunch(['run', 'task'], { DSH_HOME: '/somewhere/.dsh' }, cwd)
  assert.equal(env.DSH_HOME, join(homedir(), '.gemseek'))
  assert.equal(gemseekHome({ GEMSEEK_HOME: '/custom' }), resolve('/custom'))
})

test('web does not open the whole home folder by default', () => {
  const launch = planLaunch(['web'], {}, homedir())
  assert.equal(launch.cwd, join(homedir(), 'gemseek'))
  assert.equal(launch.createFolder, true)
  assert.equal(planLaunch(['web', '-C', '.'], {}, homedir()).cwd, homedir(), 'an explicit choice is kept')
  assert.equal(planLaunch(['web'], {}, cwd).cwd, resolve(cwd))
})

for (const [name, argv, message] of [
  ['an unknown command', ['fly'], /unknown command "fly"/],
  ['an inherited property name', ['toString'], /unknown command/],
  ['a missing task', ['run'], /needs a task/],
  ['a blank task', ['run', '  '], /needs a task/],
  ['an unknown option', ['run', '--nope', 'x'], /nope/],
  ['a run option on web', ['web', '--json'], /json/],
  ['a task for web', ['web', 'x'], /takes no task/],
  ['an unknown permission', ['run', '--permission', 'root', 'x'], /--permission must be one of/],
  ['zero workers', ['run', '--workers', '0', 'x'], /--workers must be/],
  ['half a worker', ['run', '--workers', '1.5', 'x'], /--workers must be/],
  ['a negative budget', ['run', '--budget=-1', 'x'], /--budget must be/],
  ['a budget that is not a number', ['run', '--budget', 'lots', 'x'], /--budget must be/],
]) {
  test(`${name} is a usage error`, () => {
    assert.throws(() => planLaunch(argv, {}, cwd), error => error instanceof UsageError && message.test(error.message))
  })
}

test('doctor names missing keys and never prints a key', () => {
  const env = { GEMSEEK_HOME: join(cwd, 'gemseek-no-such-folder'), GEMINI_API_KEY: 'secret-value' }
  const { ok, text } = diagnose(env)
  assert.equal(ok, false)
  assert.match(text, /Set DEEPSEEK_API_KEY/)
  assert.doesNotMatch(text, /secret-value|Set GEMINI_API_KEY/)
  assert.equal(diagnose({ ...env, DEEPSEEK_API_KEY: 'x' }).ok, true)
})
