/**
 * Connects the agents to a remote Linux computer that the person runs on their
 * own Cloudflare account, from the MCP example in
 * https://github.com/cloudflare/computer.
 *
 * gemseek does not deploy it or contain any of its code. It only connects.
 * @module gemseek/plugins/computer
 */
import * as McpClient from '@deepseek-ai/dsh-mcp-client'
import z from '@deepseek-ai/schemastery'

/** The one tool the computer offers, by the name agents see. */
export const COMPUTER_TOOL = 'mcp__computer__code'

/** Long enough for a stopped container to start and for an install or a test suite to run. */
const CALL_TIMEOUT_MS = 10 * 60_000

export const name = 'gemseek-computer'
export const inject = ['tools']
export const Config = z.object({
  /** The computer's MCP address, ending in `/mcp`. */
  url: z.string().required(),
  /** The value of its MCP_TOKEN secret. */
  token: z.string().default(''),
})

/**
 * Explain why a computer cannot be used with these settings.
 * @param {string} url - MCP address.
 * @param {string} token - bearer token.
 * @returns {string | undefined} the reason, or undefined when the settings are usable.
 */
export function problem(url, token) {
  if (!URL.canParse(url)) return `GEMSEEK_COMPUTER_URL is not an address: "${url}"`
  const { protocol, hostname } = new URL(url)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
  if (protocol !== 'https:' && !(protocol === 'http:' && local)) {
    return 'GEMSEEK_COMPUTER_URL must start with https://, because the token is sent to it'
  }
  if (token === '') return 'GEMSEEK_COMPUTER_TOKEN is not set. Use the value of the computer\'s MCP_TOKEN secret'
  return undefined
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx - plugin context.
 * @param {{ url: string, token: string }} config - address and token.
 */
export async function apply(ctx, { url, token }) {
  const reason = problem(url, token)
  if (reason !== undefined) {
    process.stderr.write(`gemseek: the remote computer is off. ${reason}.\n`)
    return
  }
  // Waiting here makes the tool available before the first model request.
  await ctx.plugin(McpClient, {
    serverName: 'computer',
    transport: 'streamable-http',
    url,
    headers: { Authorization: `Bearer ${token}` },
    toolCallTimeoutMs: CALL_TIMEOUT_MS,
    startupTimeoutMs: 20_000,
  })
  if (ctx.tools.get(COMPUTER_TOOL) === undefined) {
    process.stderr.write(`gemseek: could not connect to the remote computer at ${new URL(url).origin}. Work continues without it.\n`)
  }
}
