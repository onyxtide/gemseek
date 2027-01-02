#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { constants } from 'node:os'
import { HELP, planLaunch, UsageError } from '../lib/index.js'
import { diagnose } from '../lib/doctor.js'
import { offerDictation } from '../lib/profile.js'

const argv = process.argv.slice(2)

if (argv.length === 0 || ['-h', '--help', 'help'].includes(argv[0])) {
  process.stdout.write(HELP)
} else if (argv[0] === 'doctor') {
  const { text, ok } = diagnose(process.env)
  process.stdout.write(text)
  process.exitCode = ok ? 0 : 1
} else {
  try {
    const launch = planLaunch(argv, process.env, process.cwd())
    if (launch.help) process.stdout.write(HELP)
    else {
      if (argv[0] === 'web') offerDictation(launch.env.DSH_HOME)
      start(launch)
    }
  } catch (error) {
    if (!(error instanceof UsageError)) throw error
    process.stderr.write(`gemseek: ${error.message}\nRun "gemseek --help" for usage.\n`)
    process.exitCode = 2
  }
}

function start({ args, env, cwd, createFolder }) {
  if (createFolder) mkdirSync(cwd, { recursive: true })
  if (!existsSync(cwd)) throw new UsageError(`the workspace folder does not exist: ${cwd}`)
  const child = spawn(process.execPath, args, { env, cwd, stdio: 'inherit' })
  // The terminal already sends Ctrl+C to the child, so this process only waits for it.
  process.on('SIGINT', () => {})
  process.on('SIGTERM', () => child.kill('SIGTERM'))
  child.on('error', (error) => {
    process.stderr.write(`gemseek: could not start: ${error.message}\n`)
    process.exitCode = 1
  })
  child.on('exit', (code, signal) => {
    process.exitCode = code ?? 128 + (constants.signals[signal] ?? 0)
  })
}
