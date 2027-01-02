#!/usr/bin/env node
/**
 * Builds `packages/gemseek/plugins/dictation/tinyasr.wasm` from tinyasr's own
 * source, unmodified, at one fixed commit.
 *
 * The result is committed, so that nobody else needs Rust. Run this after
 * changing COMMIT. It needs git and Rust with the target `wasm32-unknown-unknown`.
 *
 * Usage: node scripts/build-dictation.js
 * @module scripts/build-dictation
 */
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const REPOSITORY = 'https://github.com/dkaraush/tinyasr'
/** Older releases had another license. This commit and its models are under Apache-2.0. */
const COMMIT = '82df8aaa266baacd80f54f80459028dd24e55b31'
const OUTPUT = resolve(import.meta.dirname, '..', 'packages', 'gemseek', 'plugins', 'dictation')

const source = mkdtempSync(join(tmpdir(), 'tinyasr-'))
const git = (...args) => execFileSync('git', ['-C', source, ...args], { stdio: 'inherit' })
try {
  git('init', '--quiet')
  // The repository also holds more than a gigabyte of models, which the build does not read.
  git('sparse-checkout', 'set', 'src', 'include', 'web/wasm')
  git('fetch', '--quiet', '--depth', '1', '--filter', 'blob:none', REPOSITORY, COMMIT)
  git('checkout', '--quiet', 'FETCH_HEAD')
  const crate = join(source, 'web', 'wasm')
  const sysroot = execFileSync('rustc', ['--print', 'sysroot'], { encoding: 'utf8' }).trim()
  execFileSync('cargo', ['build', '--release', '--target', 'wasm32-unknown-unknown'], {
    cwd: crate,
    stdio: 'inherit',
    env: {
      ...process.env,
      RUSTFLAGS: [
        // Twice as fast as plain SIMD. Node.js has supported it since version 21.
        '-C target-feature=+simd128,+relaxed-simd',
        // Keeps the folders of whoever builds it out of the file.
        `--remap-path-prefix=${source}=tinyasr`, `--remap-path-prefix=${sysroot}=rust`, `--remap-path-prefix=${homedir()}=home`,
      ].join(' '),
    },
  })
  copyFileSync(join(crate, 'target', 'wasm32-unknown-unknown', 'release', 'tinyasr_web.wasm'), join(OUTPUT, 'tinyasr.wasm'))
  copyFileSync(join(source, 'LICENSE'), join(OUTPUT, 'tinyasr.LICENSE'))
} finally {
  rmSync(source, { recursive: true, force: true })
}
