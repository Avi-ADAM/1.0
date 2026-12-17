// A stand-in for OpenAI, Anthropic and Gemini, to try the member's-own-key chat
// locally without a real key (docs/inprogress/PLAN_OWN_AI_KEY.md):
//
//   node scripts/own-key-stub.mjs            # http://127.0.0.1:4899
//   OWN_KEY_STUB_URL=http://127.0.0.1:4899   # in the dev server's environment
//
// The key decides the answer: one ending in `-bad` is refused, `-broke` has no
// credit, `-down` gets a 503; any other key works.
import http from 'node:http';

const PORT = Number(process.env.PORT || 4899);

http
  .createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const key = String(req.headers['x-api-key'] || req.headers['x-goog-api-key'] || req.headers.authorization || '');
    const provider = req.url.split('/')[1];
    const send = (status, body) => {
      console.log(`${provider} ${req.url} -> ${status}`);
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (key.endsWith('-bad')) return send(401, { error: { message: `Incorrect API key provided: ${key}` } });
    if (key.endsWith('-broke')) return send(429, { error: { message: 'no quota', code: 'insufficient_quota' } });
    if (key.endsWith('-down')) return send(503, { error: { message: 'overloaded' } });

    const isIntent = /IntentAgent|"type": ?\\?"general/.test(raw) || raw.includes('Return ONLY valid JSON');
    const text = isIntent
      ? '{"type":"general","confidence":0.9,"details":{"action":"help","target":null,"context":null}}'
      : `[stub ${provider}] answered on the member's own key`;

    if (provider === 'openai')
      return send(200, {
        id: 'stub', object: 'chat.completion', created: 0, model: 'stub-openai',
        choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 }
      });
    if (provider === 'anthropic')
      return send(200, {
        id: 'stub', type: 'message', role: 'assistant', model: 'stub-anthropic',
        content: [{ type: 'text', text }], stop_reason: 'end_turn', stop_sequence: null,
        usage: { input_tokens: 1, output_tokens: 1 }
      });
    return send(200, {
      candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP', index: 0 }],
      usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 }
    });
  })
  .listen(PORT, '127.0.0.1', () => console.log(`own-key stub on http://127.0.0.1:${PORT}`));
