#!/usr/bin/env node
/**
 * Puts gemseek and its exact locked dependencies in `runtime/`, which the
 * packaged app contains. Dependencies are installed for this operating system
 * and processor.
 * @module gemseek-desktop/scripts/build-runtime
 */
import { execFileSync } from 'node:child_process'
import { cpSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..', '..', '..')
const RUNTIME = resolve(import.meta.dirname, '..', 'runtime')

rmSync(RUNTIME, { recursive: true, force: true })
for (const path of ['package.json', 'package-lock.json', 'packages', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md']) {
  cpSync(join(ROOT, path), join(RUNTIME, path), { recursive: true, filter: source => !source.endsWith('node_modules') })
}
execFileSync('npm', ['ci', '--omit=dev', '--no-audit', '--no-fund'], { cwd: RUNTIME, stdio: 'inherit', shell: process.platform === 'win32' })
// Links to `packages/gemseek`, which installers cannot carry and nothing in the app uses.
for (const link of ['gemseek', '.bin/gemseek', '.bin/gemseek.cmd', '.bin/gemseek.ps1']) {
  rmSync(join(RUNTIME, 'node_modules', link), { recursive: true, force: true })
}
