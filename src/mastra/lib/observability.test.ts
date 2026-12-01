import { describe, expect, it } from 'vitest';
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
