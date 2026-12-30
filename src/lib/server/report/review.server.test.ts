import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const env: Record<string, string> = {};
vi.mock('$env/dynamic/private', () => ({ env }));
const { forgetLooks, lookWithGroq, publishScanOpen, readFinding, readScan, reviewOpen, scanWithGroq } = await import('./review');

const said = (o: object) => ({ choices: [{ message: { content: JSON.stringify(o) } }] });
const copy = { name: 'A chair', text: 'the words', image: '', at: '' };
let asked: { url: string; init: any }[];
let groq: (body: any) => Response;
let picture: () => Response;

beforeEach(() => {
  for (const k of Object.keys(env)) delete env[k];
  Object.assign(env, { CONTENT_REPORTS: 'on', REPORT_AI_KEY: 'groq-key', GEMINI_API_KEY: 'gemini-key' });
  forgetLooks();
  asked = [];
  groq = () => Response.json(said({ kind: 'none', certain: true }));
  picture = () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } });
  vi.stubGlobal('fetch', async (url: string, init: any) => {
    if (!String(url).includes('api.groq.com')) return picture();
    asked.push({ url: String(url), init });
    return groq(JSON.parse(init.body));
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('the AI that looks at reported content', () => {
  it('is there only with a key of its own, and never uses the Gemini one', async () => {
    await lookWithGroq(copy);
    expect(asked[0].init.headers.Authorization).toBe('Bearer groq-key');
    expect(asked[0].url).not.toContain('key');
    env.REPORT_AI_KEY = '';
    expect(reviewOpen()).toBe(false);
    expect(await lookWithGroq(copy)).toBeNull();
    env.REPORT_AI_KEY = 'groq-key';
    env.CONTENT_REPORTS = '';
    expect(await lookWithGroq(copy)).toBeNull();
    expect(asked).toHaveLength(1);
  });

  it('hides only what is severe and certain', () => {
    expect(readFinding(200, said({ kind: 'threat', certain: true }))).toBe('threat');
    expect(readFinding(200, said({ kind: 'threat', certain: false }))).toBe('clear');
    expect(readFinding(200, said({ kind: 'none', certain: true }))).toBe('clear');
    for (const bad of [said({ kind: 'rude', certain: true }), { choices: [] }, null, said([])]) expect(readFinding(200, bad)).toBeUndefined();
    expect(readFinding(503, said({ kind: 'threat', certain: true }))).toBeUndefined();
  });

  it('sees the picture, and does not call an item clean when it could not', async () => {
    const withPicture = { ...copy, image: 'https://res.cloudinary.com/x/y.png' };
    expect(await lookWithGroq(withPicture)).toBe('clear');
    const body = JSON.parse(asked[0].init.body);
    expect(body.model).toContain('qwen');
    expect(body.messages[1].content[1]).toEqual({ type: 'image_url', image_url: { url: 'data:image/png;base64,AQID' } });
    expect(asked).toHaveLength(1);
    picture = () => new Response('gone', { status: 404 });
    expect(await lookWithGroq(withPicture)).toBeNull();
    groq = () => Response.json(said({ kind: 'exposed', certain: true }));
    expect(await lookWithGroq(withPicture)).toBe('exposed');
  });

  it('still reads the words when the one that sees pictures does not answer', async () => {
    const withPicture = { ...copy, image: 'https://res.cloudinary.com/x/y.png' };
    let words = { kind: 'threat', certain: true };
    groq = (body) => (body.model.includes('qwen') ? new Response('gone', { status: 404 }) : Response.json(said(words)));
    expect(await lookWithGroq(withPicture)).toBe('threat');
    words = { kind: 'none', certain: true };
    expect(await lookWithGroq(withPicture)).toBeNull();
    expect(await lookWithGroq({ ...withPicture, name: '', text: '' })).toBeNull();
  });

  it('is an ordinary report when it fails, or when the day is spent', async () => {
    groq = () => new Response('busy', { status: 503 });
    expect(await lookWithGroq(copy)).toBeNull();
    forgetLooks();
    env.REPORT_AI_DAILY = '1';
    groq = () => Response.json(said({ kind: 'sexual', certain: true }));
    expect(await lookWithGroq(copy)).toBe('sexual');
    expect(await lookWithGroq(copy)).toBeNull();
  });
});

describe('the AI that looks at what was published', () => {
  const answer = (kind: string, verdict: string, reason = 'It offers a weapon') => said({ kind, verdict, reason });

  it('follows the switch of reports, and has one of its own', () => {
    expect(publishScanOpen()).toBe(true);
    env.PUBLISH_SCAN = 'off';
    expect(publishScanOpen()).toBe(false);
    expect(reviewOpen()).toBe(true);
    env.PUBLISH_SCAN = '';
    env.CONTENT_REPORTS = '';
    expect(publishScanOpen()).toBe(false);
  });

  it('is severe only for what is hidden, whatever the model says', () => {
    expect(readScan(200, answer('illegal', 'severe'))).toEqual({ verdict: 'severe', kind: 'illegal', why: 'It offers a weapon' });
    expect(readScan(200, answer('illegal', 'doubt'))?.verdict).toBe('doubt');
    expect(readScan(200, answer('scam', 'severe'))?.verdict).toBe('doubt');
    expect(readScan(200, answer('none', 'severe'))?.verdict).toBe('clear');
    expect(readScan(200, answer('threat', 'fine'))).toEqual({ verdict: 'clear', kind: null, why: '' });
    for (const bad of [answer('rude', 'severe'), answer('threat', 'sure'), { choices: [] }, null]) expect(readScan(200, bad)).toBeUndefined();
    expect(readScan(503, answer('threat', 'severe'))).toBeUndefined();
  });

  it('asks for the reason in the language of whoever published', async () => {
    groq = () => Response.json(answer('spam', 'doubt'));
    expect(await scanWithGroq(copy, 'Español')).toMatchObject({ verdict: 'doubt', kind: 'spam' });
    expect(JSON.parse(asked[0].init.body).messages[0].content).toContain('in Español');
  });

  it('leaves a part of the day to reports, and says how long to wait', async () => {
    env.REPORT_AI_DAILY = '5';
    groq = () => Response.json(answer('none', 'fine', ''));
    for (let i = 0; i < 4; i++) expect(await scanWithGroq(copy, 'English')).toMatchObject({ verdict: 'clear' });
    expect(((await scanWithGroq(copy, 'English')) as { wait: number }).wait > 0).toBe(true);
    groq = () => Response.json(said({ kind: 'none', certain: true }));
    expect(await lookWithGroq(copy)).toBe('clear');
  });

  it('asks for a small copy of a big picture, and for the picture itself when there is none', async () => {
    const got: string[] = [];
    vi.stubGlobal('fetch', async (url: string, init: any) => {
      if (String(url).includes('api.groq.com')) return Response.json(answer('none', 'fine', ''));
      got.push(String(url));
      return got.length === 1 ? new Response('no', { status: 400 }) : picture();
    });
    const image = 'https://res.cloudinary.com/x/image/upload/v1/y.heic';
    expect(await scanWithGroq({ ...copy, image }, 'English')).toMatchObject({ verdict: 'clear' });
    expect(got).toEqual(['https://res.cloudinary.com/x/image/upload/c_limit,w_1024,h_1024,f_jpg/v1/y.heic', image]);
  });
});
