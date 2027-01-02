/**
 * Local stand-ins for the Gemini and DeepSeek APIs.
 *
 * Each stand-in answers a request by calling `reply(body, index)`, so a test
 * describes a model as a function of the conversation it receives. Both speak
 * the streaming wire format the harness adapters use.
 */
import { createServer } from 'node:http'

const json = value => `data: ${JSON.stringify(value)}\n\n`

async function listen(handler) {
  const requests = []
  const server = createServer(async (request, response) => {
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    const text = Buffer.concat(chunks).toString('utf8')
    const body = text === '' ? undefined : JSON.parse(text)
    const entry = { method: request.method, url: request.url, headers: request.headers, body }
    requests.push(entry)
    try {
      await handler(entry, response, requests)
    } catch (error) {
      response.writeHead(500, { 'content-type': 'text/plain' }).end(String(error.stack))
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    requests,
    close: () => new Promise((resolve) => {
      server.closeAllConnections()
      server.close(resolve)
    }),
  }
}

/**
 * Start a Gemini stand-in.
 * @param {(body: object, index: number) => { text?: string, calls?: { name: string, args: object }[] }} reply - the model.
 * @returns {Promise<{ url: string, requests: object[], close: () => Promise<void> }>} the running server.
 */
export async function startGemini(reply) {
  let turns = 0
  return listen(async ({ url, body }, response) => {
    if (!url.includes(':streamGenerateContent')) {
      response.writeHead(404).end()
      return
    }
    const turn = turns++
    const { text, calls = [] } = await reply(body, turn)
    const parts = [
      ...text === undefined ? [] : [{ text }],
      ...calls.map((call, i) => ({
        functionCall: { id: `gemini-call-${turn}-${i}`, name: call.name, args: call.args },
        // Gemini signs its calls and rejects a history that returns them unsigned.
        ...i === 0 ? { thoughtSignature: Buffer.from(`signature-${turn}`).toString('base64') } : {},
      })),
    ]
    response.writeHead(200, { 'content-type': 'text/event-stream' })
    response.end(json({
      responseId: `gemini-${turn}`,
      candidates: [{ index: 0, content: { role: 'model', parts }, finishReason: 'STOP' }],
      usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 100, totalTokenCount: 1100 },
    }))
  })
}

/**
 * Start a DeepSeek stand-in for the Messages endpoint.
 * @param {(body: object, index: number) => { text?: string, calls?: { name: string, args: object }[] }} reply - the model.
 * @returns {Promise<{ url: string, requests: object[], close: () => Promise<void> }>} the running server.
 */
export async function startDeepSeek(reply) {
  let turns = 0
  return listen(async ({ url, method, body }, response) => {
    if (method !== 'POST' || !url.endsWith('/v1/messages')) {
      response.writeHead(404).end()
      return
    }
    const turn = turns++
    const { text, calls = [] } = await reply(body, turn)
    const blocks = [
      ...text === undefined ? [] : [{ start: { type: 'text', text: '' }, delta: { type: 'text_delta', text } }],
      ...calls.map((call, i) => ({
        start: { type: 'tool_use', id: `deepseek-call-${turn}-${i}`, name: call.name, input: {} },
        delta: { type: 'input_json_delta', partial_json: JSON.stringify(call.args) },
      })),
    ]
    response.writeHead(200, { 'content-type': 'text/event-stream' })
    response.write(json({ type: 'message_start', message: { id: `deepseek-${turn}`, model: body.model, usage: { input_tokens: 2000, output_tokens: 0 } } }))
    blocks.forEach(({ start, delta }, index) => {
      response.write(json({ type: 'content_block_start', index, content_block: start }))
      response.write(json({ type: 'content_block_delta', index, delta }))
      response.write(json({ type: 'content_block_stop', index }))
    })
    response.write(json({ type: 'message_delta', delta: { stop_reason: calls.length > 0 ? 'tool_use' : 'end_turn' }, usage: { output_tokens: 200 } }))
    response.end(json({ type: 'message_stop' }))
  })
}

/**
 * Start a stand-in for a Cloudflare Computer MCP endpoint with its one `code` tool.
 * @param {string} token - bearer token it accepts.
 * @returns {Promise<{ url: string, requests: object[], close: () => Promise<void> }>} the running server.
 */
export async function startComputer(token) {
  return listen(async ({ method, headers, body }, response) => {
    if (headers.authorization !== `Bearer ${token}`) return void response.writeHead(401).end()
    if (method !== 'POST') return void response.writeHead(405).end()
    if (body.id === undefined) return void response.writeHead(202).end()
    const answer = (result, error) => response.writeHead(200, { 'content-type': 'application/json' })
      .end(JSON.stringify({ jsonrpc: '2.0', id: body.id, ...error === undefined ? { result } : { error } }))
    switch (body.method) {
      case 'initialize':
        return void answer({ protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'computer', version: '0' } })
      case 'tools/list':
        return void answer({ tools: [{ name: 'code', description: 'Run code on the computer.', inputSchema: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'] } }] })
      case 'tools/call':
        return void answer({ content: [{ type: 'text', text: `computer ran: ${body.params.arguments.code}` }] })
      default:
        return void answer(undefined, { code: -32601, message: 'Method not found' })
    }
  })
}
