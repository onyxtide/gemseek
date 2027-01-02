#!/usr/bin/env node
/**
 * Puts gemseek and its exact locked dependencies in `runtime/`, and packs them
 * into `packed/app.asar`, which the packaged app contains. Dependencies are
 * installed for this operating system and processor.
 *
 * The dependencies are more than 40,000 files. Installing that many one by one
 * took Windows several minutes, so nearly all of them are in the one archive.
 * DeepSeek Harness packs its own desktop app in the same way.
 * @module gemseek-desktop/scripts/build-runtime
 */
import { createPackageWithOptions } from '@electron/asar'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..', '..', '..')
const RUNTIME = resolve(import.meta.dirname, '..', 'runtime')
const PACKED = resolve(import.meta.dirname, '..', 'packed')

/** Source maps, types and TypeScript sources, which only people who write code against the packages use. */
const UNUSED = /\.(map|[cm]?tsx?)$/
/** Carries the sources that LibreOffice's license asks for, so it stays whole. */
const WHOLE = /[\\/]@deepseek-ai[\\/]libreoffice-kit/

/** What the operating system opens by itself has to be outside the archive: libraries, programs and the files they read. */
const UNPACKED_FILES = '{*.node,*.dylib,*.dll,*.so,*.so.*,*.exe,spawn-helper,landlock-run,rg,xdg-open}'
const UNPACKED_FOLDERS = 'node_modules/@deepseek-ai/{libreoffice-kit-*,dsh-cua-*/native}'
/** Starts a program by its path inside its own folder, which fails in an archive. Node.js also finds a package beside the archive. */
const BESIDE = /^node-addon-system(-|$)/

rmSync(RUNTIME, { recursive: true, force: true })
for (const path of ['package.json', 'package-lock.json', 'packages', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md']) {
  cpSync(join(ROOT, path), join(RUNTIME, path), { recursive: true, filter: source => !source.endsWith('node_modules') })
}
execFileSync('npm', ['ci', '--omit=dev', '--no-audit', '--no-fund'], { cwd: RUNTIME, stdio: 'inherit', shell: process.platform === 'win32' })
// Links to `packages/gemseek`, which installers cannot carry and nothing in the app uses.
for (const link of ['gemseek', '.bin']) rmSync(join(RUNTIME, 'node_modules', link), { recursive: true, force: true })
for (const entry of readdirSync(join(RUNTIME, 'node_modules'), { recursive: true, withFileTypes: true })) {
  if (entry.isFile() && UNUSED.test(entry.name) && !WHOLE.test(entry.parentPath)) rmSync(join(entry.parentPath, entry.name))
}

rmSync(PACKED, { recursive: true, force: true })
const packages = join('node_modules', '@deepseek-ai')
mkdirSync(join(PACKED, packages), { recursive: true })
const beside = readdirSync(join(RUNTIME, packages)).filter(name => BESIDE.test(name)).map(name => join(packages, name))
for (const path of beside) renameSync(join(RUNTIME, path), join(PACKED, path))
// Some packages look for their unpacked files beside an archive of exactly this name.
await createPackageWithOptions(RUNTIME, join(PACKED, 'app.asar'), { unpack: UNPACKED_FILES, unpackDir: UNPACKED_FOLDERS })
for (const path of beside) cpSync(join(PACKED, path), join(RUNTIME, path), { recursive: true })
