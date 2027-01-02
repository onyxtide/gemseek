#!/usr/bin/env node
/**
 * Prints the version that a release gets, and fails when the apps do not all
 * have the same one.
 * @module scripts/release-version
 */
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const PLACES = {
  'packages/gemseek/package.json': /"version": "([^"]+)"/,
  'apps/desktop/package.json': /"version": "([^"]+)"/,
  'apps/android/app/build.gradle.kts': /versionName = "([^"]+)"/,
  'apps/ios/project.yml': /MARKETING_VERSION: (\S+)/,
}

const found = Object.entries(PLACES).map(([file, pattern]) => [file, pattern.exec(readFileSync(join(ROOT, file), 'utf8'))?.[1]])
const [[, version]] = found
if (!version || found.some(([, other]) => other !== version)) {
  process.stderr.write(`The versions differ:\n${found.map(([file, v]) => `  ${file}: ${v}`).join('\n')}\n`)
  process.exitCode = 1
} else {
  process.stdout.write(`${version}\n`)
}
