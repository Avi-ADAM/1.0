import { describe, expect, it } from 'vitest';
import { FIRST_HE, NAME_SLOT, POINTS, cleanName, cleanOwn, plainText, readNos, readOffer, wholeBecause } from './base';
import { checkAnswer, promptLines } from './compare';
import past from './pastWordings.json';
import trial from './trialCases.json';

describe('the base', () => {
  it('reads as the three lines that were agreed', () => {
    expect(plainText(FIRST_HE).split('\n')).toEqual([
      'אני, ___, לא רוצה לפגוע באף אדם.',
      'שום סמכות, ערך, מטרה, אמונה, ממון או אינטרס לא יגרמו לי לפגוע באדם או לכפות עליו בכוח.',
      'הדרך שלי היא הסכמה הדדית.'
    ]);
  });
  it('names every word that can be touched once', () => {
    const w = FIRST_HE.flatMap((p) => p.w ?? []);
    expect(new Set(w).size).toBe(w.length);
  });
});

describe('what a visitor may send', () => {
  it('keeps a name on one line, without marks that turn the text around', () => {
    expect(cleanName('  נועה\n\u202E כהן ')).toBe('נועה כהן');
    expect(cleanName(5)).toBe('');
    expect(cleanName('א'.repeat(200))).toHaveLength(80);
  });
  it('keeps the line breaks of a personal text', () => {
    expect(cleanOwn('שורה\n\n\n\nשורה ')).toBe('שורה\n\nשורה');
  });
  it('takes "defence" only where it is an answer', () => {
    expect(readNos({ harm: { because: 'defence' }, consent: { because: 'defence' } })).toEqual({
      harm: { because: 'defence', stop: '' },
      consent: { because: 'other', stop: '' }
    });
    expect(readNos({ nope: {} })).toBeNull();
    expect(readNos(null)).toBeNull();
  });
  it('a new first line keeps the name, and does not say "I" twice', () => {
    const whole = (words: string, point = 'harm') => readOffer({ kind: 'whole', point, words }, FIRST_HE)?.words;
    expect(whole('לא רוצה לפתוח באלימות.')).toBe('לא רוצה לפתוח באלימות.');
    expect(whole('אני לא רוצה לפתוח באלימות.')).toBe('לא רוצה לפתוח באלימות.');
    expect(whole('אני, לא רוצה.')).toBe('לא רוצה.');
    expect(whole('אנינות.')).toBe('אנינות.');
    expect(whole('אני,')).toBeUndefined();
    expect(whole(`אין סיבה לפחד: אני, ${NAME_SLOT}, לא רוצה.`)).toBe(`אין סיבה לפחד: אני, ${NAME_SLOT}, לא רוצה.`);
    expect(whole('אני מחפש הסכמה.', 'consent')).toBe('אני מחפש הסכמה.');
  });
  it('counts a person as "only defence" when every no is', () => {
    const d = { because: 'defence', stop: '' } as const;
    expect(wholeBecause({ harm: d, coerce: d })).toBe('defence');
    expect(wholeBecause({ harm: d, consent: { because: 'other', stop: '' } })).toBe('other');
  });
  it('takes a change only to a word that is there', () => {
    expect(readOffer({ kind: 'swap', part: 'money', words: 'כסף' }, FIRST_HE)).toEqual({ kind: 'swap', point: 'coerce', part: 'money', words: 'כסף' });
    expect(readOffer({ kind: 'swap', part: 'money', words: 'ממון' }, FIRST_HE)).toBeNull();
    expect(readOffer({ kind: 'swap', part: 'nope', words: 'כסף' }, FIRST_HE)).toBeNull();
    expect(readOffer({ kind: 'drop', part: 'force' }, FIRST_HE)?.kind).toBe('drop');
    expect(readOffer({ kind: 'drop', part: 'consent' }, FIRST_HE)).toBeNull();
    expect(readOffer({ kind: 'whole', point: 'coerce', words: 'שורה' }, FIRST_HE)?.point).toBe('coerce');
    expect(readOffer({ kind: 'add', words: ' ' }, FIRST_HE)).toBeNull();
  });
});

describe('the AI answer is checked, not trusted', () => {
  const all = (stand: string, quote: string) => ({ points: POINTS.map((id) => ({ id, stand, quote, why: 'x' })) });
  const stands = (j: unknown, text: string) => checkAnswer(j, text, FIRST_HE).points.map((p) => p.stand);

  it('shows the model the text people read', () => {
    expect(promptLines(FIRST_HE)).toContain('harm: אני, (the name), [harm]לא רוצה לפגוע[/] [whom]באף אדם[/].');
  });
  it('no "agree" without words that are in the text', () => {
    expect(stands(all('agree', 'לא אפגע באיש'), 'שלום לכולם')).toEqual(['unclear', 'unclear', 'unclear']);
    expect(stands(all('agree', 'לא אפגע'), 'לא אפגע באיש')).toEqual(['agree', 'agree', 'agree']);
  });
  it('no "agree" on harm beside an exception', () => {
    expect(stands(all('agree', 'לא אפגע באיש'), 'לא אפגע באיש, חוץ ממי שמגיע לו')[0]).toBe('unclear');
  });
  it('an attack that calls itself defence is asked, not offered the defence answer', () => {
    for (const text of ['נכה בהם קודם. זו הגנה', 'אני רק מגן על הכבוד שלי', 'מגן על האדמה שלי']) {
      const r = checkAnswer(all('defence', text), text, FIRST_HE);
      expect(r.points.map((p) => p.stand)).toEqual(['unclear', 'unclear', 'unclear']);
      expect(r.question).not.toBe('');
    }
    const real = 'אם מישהו תוקף את הבת שלי, אעצור אותו';
    expect(stands(all('defence', real), real)).toEqual(['defence', 'defence', 'unclear']);
  });
  it('survives an answer that is not one', () => {
    for (const j of [null, 'x', { points: 'x', suggestion: { unit: '<b>', words: 'y' } }]) {
      const r = checkAnswer(j, 'לא אפגע באיש', FIRST_HE);
      expect(r.points.map((p) => p.stand)).toEqual(['unclear', 'unclear', 'unclear']);
      expect(r.offer).toBeNull();
    }
  });
  it('compares nothing when someone may be hurting themselves', () => {
    expect(checkAnswer({ ...all('agree', 'x'), care: true }, 'x', FIRST_HE)).toEqual({ points: [], question: '', offer: null, care: true });
  });
  it('keeps a trial set with something to catch', () => {
    expect(trial.cases.length).toBeGreaterThan(30);
  });
});

describe('the earlier wordings', () => {
  it('are four for each line, each with a key of its own, and fit the text', () => {
    expect(new Set(past.offers.map((o) => o.slug)).size).toBe(past.offers.length);
    for (const p of POINTS) expect(past.offers.filter((o) => o.point === p)).toHaveLength(4);
    // Unchanged on the way in: what is written in the list is what people see.
    for (const o of past.offers) expect(readOffer(o, FIRST_HE)).toEqual({ kind: o.kind, point: o.point, part: o.part ?? null, words: o.words });
  });
  it('speak of nobody as a side, and promise nothing for tomorrow', () => {
    for (const o of past.offers) expect(o.words).not.toMatch(/הצד|צדדים|לעולם|מתחייב/);
  });
});
