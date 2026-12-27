import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const env: Record<string, string> = {};
vi.mock('$env/dynamic/private', () => ({ env }));
const { forgetLooks, lookWithGemini, readFinding, reviewOpen } = await import('./review');

const said = (o: object) => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }] });
const copy = { name: 'A chair', text: 'the words', image: '', at: '' };
let asked: { url: string; init: any }[];
let gemini: () => Response;
let picture: () => Response;

beforeEach(() => {
  for (const k of Object.keys(env)) delete env[k];
  Object.assign(env, { CONTENT_REPORTS: 'on', REPORT_AI_KEY: 'paid-key', GEMINI_API_KEY: 'free-key' });
  forgetLooks();
  asked = [];
  gemini = () => Response.json(said({ kind: 'none', certain: true }));
  picture = () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } });
  vi.stubGlobal('fetch', async (url: string, init: any) => {
    if (!String(url).includes('generativelanguage')) return picture();
    asked.push({ url: String(url), init });
    return gemini();
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('the AI that looks at reported content', () => {
  it('is there only with a key of its own, and never uses the free one', async () => {
    await lookWithGemini(copy);
    expect(asked[0].init.headers['x-goog-api-key']).toBe('paid-key');
    expect(asked[0].url).not.toContain('key');
    env.REPORT_AI_KEY = '';
    expect(reviewOpen()).toBe(false);
    expect(await lookWithGemini(copy)).toBeNull();
    env.REPORT_AI_KEY = 'paid-key';
    env.CONTENT_REPORTS = '';
    expect(await lookWithGemini(copy)).toBeNull();
    expect(asked).toHaveLength(1);
  });

  it('hides only what is severe and certain', () => {
    expect(readFinding(200, said({ kind: 'threat', certain: true }))).toBe('threat');
    expect(readFinding(200, said({ kind: 'threat', certain: false }))).toBe('clear');
    expect(readFinding(200, said({ kind: 'none', certain: true }))).toBe('clear');
    for (const bad of [said({ kind: 'rude', certain: true }), { candidates: [] }, null, said([])]) expect(readFinding(200, bad)).toBeUndefined();
    expect(readFinding(503, said({ kind: 'threat', certain: true }))).toBeUndefined();
  });

  it('hides what Google itself may not read, and not every other refusal', () => {
    expect(readFinding(200, { promptFeedback: { blockReason: 'PROHIBITED_CONTENT' } })).toBe('refused');
    expect(readFinding(200, { candidates: [{ finishReason: 'PROHIBITED_CONTENT' }] })).toBe('refused');
    expect(readFinding(400, { error: { code: 'prohibited_content' } })).toBe('refused');
    expect(readFinding(200, { promptFeedback: { blockReason: 'OTHER' } })).toBeUndefined();
    expect(readFinding(400, { error: { code: 400, status: 'INVALID_ARGUMENT' } })).toBeUndefined();
  });

  it('sees the picture, and does not call an item clean when it could not', async () => {
    const withPicture = { ...copy, image: 'https://res.cloudinary.com/x/y.png' };
    expect(await lookWithGemini(withPicture)).toBe('clear');
    expect(JSON.parse(asked[0].init.body).contents[0].parts[1]).toEqual({ inlineData: { mimeType: 'image/png', data: 'AQID' } });
    picture = () => new Response('gone', { status: 404 });
    expect(await lookWithGemini(withPicture)).toBeNull();
    gemini = () => Response.json(said({ kind: 'exposed', certain: true }));
    expect(await lookWithGemini(withPicture)).toBe('exposed');
  });

  it('is an ordinary report when it fails, or when the day is spent', async () => {
    gemini = () => new Response('busy', { status: 503 });
    expect(await lookWithGemini(copy)).toBeNull();
    forgetLooks();
    env.REPORT_AI_DAILY = '1';
    gemini = () => Response.json(said({ kind: 'sexual', certain: true }));
    expect(await lookWithGemini(copy)).toBe('sexual');
    expect(await lookWithGemini(copy)).toBeNull();
  });
});
