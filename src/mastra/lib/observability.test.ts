import { describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { OtelExporter } from '@mastra/otel-exporter';
import { buildObservability, stripContent, tracingMode, traced, setTracingMastra } from './observability';

describe('tracingMode', () => {
  it('is off unless meta or full', () => {
    expect(tracingMode(undefined)).toBe('off');
    expect(tracingMode('on')).toBe('off');
    expect(tracingMode(' META ')).toBe('meta');
    expect(tracingMode('full')).toBe('full');
  });
});

describe('buildObservability', () => {
  it('stays off without the switch or without a token', () => {
    expect(buildObservability({})).toBeUndefined();
    expect(buildObservability({ MASTRA_TRACING: 'meta' })).toBeUndefined();
    expect(buildObservability({ AXIOM_TOKEN: 'xaat-x' })).toBeUndefined();
  });
  it('builds when both are set', () => {
    expect(buildObservability({ MASTRA_TRACING: 'meta', AXIOM_TOKEN: 'xaat-x' })).toBeDefined();
  });
});

describe('stripContent', () => {
  it('drops input and output, keeps the rest', () => {
    const span: any = { name: 'execute_tool readForumTool', input: { q: 'secret' }, output: 'secret', attributes: { usage: 3 } };
    expect(stripContent.process(span)).toBe(span);
    expect(span.input).toBeUndefined();
    expect(span.output).toBeUndefined();
    expect(span.attributes).toEqual({ usage: 3 });
  });
});

describe('traced', () => {
  it('registers only while tracing is on', () => {
    const calls: unknown[] = [];
    const agent = { __registerMastra: (m: unknown) => calls.push(m) };
    setTracingMastra({ id: 'm' }, false);
    expect(traced(agent)).toBe(agent);
    expect(calls).toHaveLength(0);
    setTracingMastra({ id: 'm' }, true);
    traced(agent);
    expect(calls).toHaveLength(1);
  });
});

// The exporter package is an optional peer: a version @mastra/otel-exporter cannot
// use only logs a warning, and traces quietly stop.
it('sends a finished span to the collector', async () => {
  let received!: (body: string) => void;
  const body = new Promise<string>((done) => (received = done));
  const collector = createServer((req, res) => {
    let text = '';
    req.on('data', (chunk) => (text += chunk));
    req.on('end', () => {
      res.writeHead(200, { 'content-type': 'application/json' }).end('{}');
      received(text);
    });
  });
  await new Promise<void>((done) => collector.listen(0, '127.0.0.1', done));
  const { port } = collector.address() as { port: number };
  const exporter = new OtelExporter({
    provider: { custom: { endpoints: { traces: `http://127.0.0.1:${port}/v1/traces` }, protocol: 'http/json' } },
    signals: { traces: true, logs: false }
  });
  const now = new Date();
  exporter.init({ config: { serviceName: 'test' } } as any);
  await exporter.exportTracingEvent({
    type: 'span_ended',
    exportedSpan: {
      id: 'b7ad6b7169203331', traceId: '0af7651916cd43dd8448eb211c80319c', name: 'agent run', type: 'agent_run',
      startTime: now, endTime: now, isRootSpan: true, isEvent: false, attributes: {}, metadata: {}
    }
  } as any);
  await exporter.shutdown();
  expect(await body).toContain('0af7651916cd43dd8448eb211c80319c');
  collector.close();
});
