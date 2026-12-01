/**
 * Mastra tracing → Axiom (OTLP over HTTP).
 *
 * One trace per agent/workflow run: which agent answered, which tools it
 * called, each model call's model, latency and token usage.
 *
 * The switch is `MASTRA_TRACING`:
 *   - `off`  (default, also any unknown value) — no Observability, no export.
 *   - `meta` — spans are exported with their `input` / `output` stripped, so
 *              what members wrote never leaves the server. Names, timings,
 *              models, token counts and errors stay.
 *   - `full` — content too. For a short debugging window only: it ships
 *              members' messages and tool results to Axiom.
 *
 * Needs `AXIOM_TOKEN` (an ingest token) and writes to `AXIOM_TRACES_DATASET`
 * (default `mastra-traces`). The dataset must exist in Axiom as an
 * OpenTelemetry traces dataset. Either missing ⇒ tracing stays off.
 *
 * Agents built per request (`new Agent()` inside a route or workflow step) are
 * not in the Mastra registry, so they are not traced on their own; pass them
 * through `traced()` before calling generate/stream.
 */
import { Observability } from '@mastra/observability';
import { OtelExporter } from '@mastra/otel-exporter';
import type { AnySpan, SpanOutputProcessor } from '@mastra/core/observability';

export type TracingMode = 'off' | 'meta' | 'full';

export function tracingMode(raw: string | undefined | null): TracingMode {
  const v = (raw || '').trim().toLowerCase();
  return v === 'meta' || v === 'full' ? v : 'off';
}

export const AXIOM_TRACES_ENDPOINT = 'https://api.axiom.co/v1/traces';

/** Strips what members wrote from every span; keeps structure, timing and usage. */
export const stripContent: SpanOutputProcessor = {
  name: 'strip-content',
  process(span?: AnySpan) {
    if (!span) return span;
    (span as any).input = undefined;
    (span as any).output = undefined;
    return span;
  },
  async shutdown() {}
};

export function buildObservability(env: Record<string, string | undefined> = process.env): Observability | undefined {
  const mode = tracingMode(env.MASTRA_TRACING);
  const token = env.AXIOM_TOKEN;
  if (mode === 'off' || !token) return undefined;
  const dataset = env.AXIOM_TRACES_DATASET || 'mastra-traces';
  return new Observability({
    configs: {
      axiom: {
        serviceName: env.MASTRA_SERVICE_NAME || '1lev1-agents',
        exporters: [
          new OtelExporter({
            provider: {
              custom: {
                endpoints: { traces: AXIOM_TRACES_ENDPOINT },
                protocol: 'http/json',
                headers: { Authorization: `Bearer ${token}`, 'X-Axiom-Dataset': dataset }
              }
            },
            signals: { traces: true, logs: false },
            metadataMapping: { userId: 'user.id' }
          })
        ],
        spanOutputProcessors: mode === 'meta' ? [stripContent] : []
      }
    }
  });
}

// The Mastra instance, set by src/mastra/index.ts (not imported here: index
// imports the agents, and the agents' callers import this).
let registry: { __registered?: true } | undefined;
let registerFn: ((agent: any) => void) | undefined;

export function setTracingMastra(mastra: any, enabled: boolean) {
  registry = mastra;
  registerFn = enabled ? (agent) => agent.__registerMastra?.(mastra) : undefined;
}

/** Joins a per-request agent to the Mastra instance so its runs are traced. No-op while tracing is off. */
export function traced<A>(agent: A): A {
  if (registry && registerFn) registerFn(agent);
  return agent;
}
