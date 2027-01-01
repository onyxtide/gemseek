/**
 * Counts tokens and estimated cost per vendor for this process, and refuses
 * new model requests once the estimate reaches a limit.
 *
 * Prices are list prices per million tokens, read on the date in `PRICES_AS_OF`.
 * DeepSeek charges half outside its peak hours; the peak price is used at all
 * times, so the estimate does not understate the bill for that reason.
 * Requests already in flight finish after the limit is reached.
 * @module gemseek/plugins/spend
 */
import { LlmError } from '@deepseek-ai/dsh-llm'
import z from '@deepseek-ai/schemastery'

export const name = 'gemseek-spend'
export const inject = ['llm']

/** The day the prices below were read. */
export const PRICES_AS_OF = '2027-01-01'

/** USD per million tokens, by provider route and model. */
export const PRICES = {
  'google/gemini-4-neon': { input: 3, cached: 0.15, output: 15 },
  'google/gemini-4-carbon': { input: 4, cached: 0.2, output: 20 },
  'google/gemini-4-argon': { input: 4, cached: 0.2, output: 20 },
  'google/gemini-4-hydrogen': { input: 1.5, cached: 0.075, output: 7.5 },
  'google/gemini-3.8-flash': { input: 1.5, cached: 0.15, output: 7.5 },
  'deepseek-official/deepseek-flash': { input: 0.3, cached: 0.006, output: 1.2 },
  'deepseek-official/deepseek-v4-pro': { input: 1.32, cached: 0.044, output: 3.96 },
}

export const Config = z.object({
  /** Estimated USD at which new requests are refused; 0 turns the limit off. */
  limitUsd: z.number().min(0).default(5),
  /** Print a summary on stderr when the process stops. */
  report: z.boolean().default(false),
})

/**
 * Estimate the price of one model call.
 * @param {string} route - `provider/model`.
 * @param {{ inputTokens: number, outputTokens: number, cacheReadTokens?: number, cacheWriteTokens?: number }} usage - disjoint token counts.
 * @returns {number | undefined} USD, or undefined for a model with no listed price.
 */
export function estimateUsd(route, usage) {
  const price = PRICES[route]
  if (price === undefined) return undefined
  return ((usage.inputTokens + (usage.cacheWriteTokens ?? 0)) * price.input
    + (usage.cacheReadTokens ?? 0) * price.cached
    + usage.outputTokens * price.output) / 1e6
}

/**
 * Render the per-model totals.
 * @param {Map<string, { calls: number, input: number, output: number, usd: number | undefined }>} totals - totals by route.
 * @returns {string} a heading and one line per model.
 */
export function formatReport(totals) {
  const lines = [...totals].map(([route, t]) => {
    const cost = t.usd === undefined ? 'no listed price' : `~$${t.usd.toFixed(4)}`
    return `  ${route}: ${t.calls} call${t.calls === 1 ? '' : 's'}, ${t.input} in, ${t.output} out, ${cost}`
  })
  return [`gemseek: estimated spend (list prices of ${PRICES_AS_OF})`, ...lines].join('\n')
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx - plugin context.
 * @param {{ limitUsd: number, report: boolean }} config - limit and reporting switch.
 */
export function apply(ctx, config) {
  const totals = new Map()
  const warned = new Set()

  const record = (route, usage) => {
    const total = totals.get(route) ?? { calls: 0, input: 0, output: 0, usd: PRICES[route] && 0 }
    total.calls += 1
    total.input += usage.inputTokens + (usage.cacheReadTokens ?? 0) + (usage.cacheWriteTokens ?? 0)
    total.output += usage.outputTokens
    const usd = estimateUsd(route, usage)
    if (usd !== undefined) total.usd += usd
    totals.set(route, total)
  }

  ctx.on('llm/stream', (options, next) => {
    const route = `${options.provider}/${options.model}`
    if (config.limitUsd > 0) {
      const spent = [...totals.values()].reduce((sum, total) => sum + (total.usd ?? 0), 0)
      if (spent >= config.limitUsd) {
        throw new LlmError(
          `gemseek stopped at its spend limit: about $${spent.toFixed(2)} of $${config.limitUsd.toFixed(2)}. Raise it with --budget or GEMSEEK_BUDGET_USD.`,
          'QUOTA',
        )
      }
      if (PRICES[route] === undefined && !warned.has(route)) {
        warned.add(route)
        process.stderr.write(`gemseek: no list price for ${route}, so the spend limit does not count it\n`)
      }
    }
    return (async function* () {
      // A stream can report usage more than once; the last report covers the whole call.
      let usage
      try {
        for await (const chunk of next()) {
          if (chunk.type === 'usage') usage = chunk.usage
          yield chunk
        }
      } finally {
        if (usage !== undefined) record(route, usage)
      }
    })()
  })

  ctx.effect(() => () => {
    if (config.report && totals.size > 0) process.stderr.write(`${formatReport(totals)}\n`)
  })
}
