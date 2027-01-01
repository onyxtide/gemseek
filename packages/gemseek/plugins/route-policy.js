/**
 * Limits model requests to the two API-key routes gemseek supports.
 *
 * Google's Antigravity terms prohibit using Antigravity credentials in
 * third-party software, and accounts have been suspended over it. Settings let
 * a person add provider routes, so the limit is applied to every request
 * rather than left to the shipped configuration.
 * @module gemseek/plugins/route-policy
 */
import { readFileSync } from 'node:fs'
import { LlmError } from '@deepseek-ai/dsh-llm'
import z from '@deepseek-ai/schemastery'

export const name = 'gemseek-route-policy'
export const inject = ['llm']

/** Routes that reach a vendor through a subscription or product login. No configuration can admit them. */
const LOGIN_ROUTES = /antigravity|gemini-cli|google-ai-(ultra|pro)|code-?assist/i

export const Config = z.object({
  /** Provider routes that may serve requests. */
  allow: z.array(z.string().min(1).required()).default(['google', 'deepseek-official']),
})

/**
 * Explain why a route may not serve a request.
 * @param {string} provider - provider route named by the request.
 * @param {readonly string[]} allow - admitted provider routes.
 * @returns {string | undefined} the reason, or undefined when the route is admitted.
 */
export function refusal(provider, allow) {
  if (LOGIN_ROUTES.test(provider)) {
    return `gemseek does not use the "${provider}" route: it signs in with a Google product login, which Google's terms do not allow in third-party software. Use a Gemini API key.`
  }
  if (!allow.includes(provider)) {
    return `gemseek does not use the "${provider}" route. Admitted routes: ${allow.join(', ')}.`
  }
  return undefined
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx - plugin context.
 * @param {{ allow: string[] }} config - admitted routes.
 */
export function apply(ctx, config) {
  const blocked = config.allow.find(provider => LOGIN_ROUTES.test(provider))
  if (blocked !== undefined) throw new Error(refusal(blocked, config.allow))
  // Both vendors see which application is calling. The harness adds this token to its own User-Agent.
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  process.env.DSH_USER_AGENT_SUFFIX = `gemseek/${version}`
  ctx.on('llm/stream', (options, next) => {
    const reason = refusal(options.provider, config.allow)
    if (reason !== undefined) throw new LlmError(reason, 'INVALID_REQUEST')
    return next()
  })
}
