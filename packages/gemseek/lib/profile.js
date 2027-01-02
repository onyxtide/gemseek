/**
 * Turns on the harness's optional voice input for the app.
 * @module gemseek/lib/profile
 */
import { PROFILE_TEMPLATES } from '@deepseek-ai/dsh-official-bundles'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** The harness's optional package with the microphone button and its settings. */
const VOICE_INPUT = '@deepseek-ai/dsh-experimental-voice-input-bundle'

/**
 * Add voice input to the list of optional packages that the app loads.
 *
 * This happens once for each settings folder and is noted in the list, so that
 * somebody who turns voice input off under Plugins keeps it off.
 * @param {string} home - the settings folder.
 */
export function offerDictation(home) {
  const folder = join(home, 'profiles', 'web')
  const path = join(folder, 'package.json')
  const profile = existsSync(path)
    ? read(path)
    // What the harness would write at its first start.
    : { name: 'dsh-profile-web', private: true, dependencies: {}, dsh: { profile: { bundles: [...PROFILE_TEMPLATES.web.bundles] } } }
  const bundles = profile?.dsh?.profile?.bundles
  if (!Array.isArray(bundles) || profile.gemseek?.dictationOffered) return
  if (!bundles.includes(VOICE_INPUT)) bundles.push(VOICE_INPUT)
  profile.gemseek = { ...profile.gemseek, dictationOffered: true }
  mkdirSync(folder, { recursive: true })
  const partial = `${path}.${process.pid}.part`
  writeFileSync(partial, `${JSON.stringify(profile, undefined, 2)}\n`)
  renameSync(partial, path)
}

/** Read the list, or nothing when it is damaged: the harness reports that itself, with advice. */
function read(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    if (error instanceof SyntaxError) return undefined
    throw error
  }
}
