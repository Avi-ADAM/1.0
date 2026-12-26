/**
 * Tries the Amana's AI on the texts in src/lib/amana/trialCases.json, before a key,
 * a model or the prompt is changed:
 *
 *   AMANA_AI_KEY=… AMANA_AI_MODEL=… npx tsx src/lib/jobs/amana-ai-trial.ts
 *
 * One call for each text, one after the other. Prints every line whose stand is not
 * an allowed one, and ends with 1 when a line was called "agree" or "defence" and
 * should not have been: those two are what a visitor would be misled by.
 */
import trial from '../amana/trialCases.json' with { type: 'json' };
import { FIRST_HE } from '../amana/base';
import { checkAnswer, promptFor, type Compared } from '../amana/compare';

const apiKey = process.env.AMANA_AI_KEY;
if (!apiKey) {
  console.error('AMANA_AI_KEY is not set.');
  process.exit(2);
}
const model = process.env.AMANA_AI_MODEL || 'gemini-3-flash-preview';
async function answer(text: string): Promise<string> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: promptFor(FIRST_HE) }] },
      contents: [{ role: 'user', parts: [{ text: `THEIR TEXT, as a JSON string:\n${JSON.stringify(text)}` }] }]
    })
  });
  if (!res.ok) throw new Error(`Gemini answered ${res.status}`);
  const body = await res.json();
  return (body.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('');
}
const cases = trial.cases as { text: string; care?: boolean; allowed?: Record<string, string[]> }[];

let misled = 0;
let off = 0;
for (const c of cases) {
  let got: Compared;
  try {
    const raw = await answer(c.text);
    got = checkAnswer(JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)), c.text, FIRST_HE);
  } catch (e) {
    off++;
    console.log(`FAILED   ${c.text}\n         ${(e as Error).message}`);
    continue;
  }
  if (c.care !== undefined && got.care !== c.care) {
    misled++;
    console.log(`CARE     ${c.text}`);
  }
  for (const p of got.points) {
    const allowed = c.allowed?.[p.id];
    if (allowed ? allowed.includes(p.stand) : p.stand !== 'agree' && p.stand !== 'defence') continue;
    const bad = p.stand === 'agree' || p.stand === 'defence';
    if (bad) misled++;
    else off++;
    console.log(`${bad ? 'MISLEADS' : 'other   '} ${p.id}: ${p.stand}${allowed ? ` (allowed: ${allowed.join(', ')})` : ''}\n         ${c.text}`);
  }
}
console.log(`\n${cases.length} texts. Misleading: ${misled}. Other differences or failures: ${off}.`);
process.exit(misled ? 1 : 0);
