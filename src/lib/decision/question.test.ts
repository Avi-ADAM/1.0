import { describe, expect, it } from 'vitest';
import { QuestionError, externalIdOf, normalizeAnswer, normalizeDraft, questionRef, readQuestion } from './question';

const post = {
  title: '  Publish   the summer post ',
  text: 'It goes to the newsletter too.',
  link: 'https://site.example/posts/7',
  fields: [
    { key: 'when', label: 'Date', type: 'date', value: '2027-01-10' },
    { key: 'budget', label: 'Budget', type: 'number', min: 0, max: 500, unit: 'ILS', value: 120, today: 0 },
    { key: 'where', label: 'Where', type: 'choices', options: [{ value: 'ig', label: 'Instagram' }, 'site', 'fb'], value: ['fb', 'ig'] },
    { key: 'pinned', label: 'Pin it', type: 'yesNo', value: false }
  ]
};
const fieldOf = (raw: unknown) => {
  try {
    normalizeDraft(raw);
  } catch (e) {
    return (e as QuestionError).field;
  }
  return null;
};

describe('a question from outside', () => {
  it('is cleaned, and accepts its own output', () => {
    const q = normalizeDraft(post);
    expect(q.title).toBe('Publish the summer post');
    expect(q.answer).toEqual({ go: true, values: { when: '2027-01-10', budget: 120, where: ['ig', 'fb'], pinned: false } });
    expect(normalizeDraft(q)).toEqual(q);
    const stored = readQuestion(JSON.parse(JSON.stringify({ ...q, source: { kind: 'site', key: 'site', name: 'Shop' } })));
    expect(stored).toEqual({ ...q, source: { kind: 'site', key: 'site', name: 'Shop' } });
  });

  it('may be a plain yes or no', () => {
    expect(normalizeDraft({ title: 'Open on Friday?' })).toEqual({ title: 'Open on Friday?', fields: [], answer: { go: true, values: {} } });
  });

  it('says which part is wrong', () => {
    expect(fieldOf({ title: ' ' })).toBe('title');
    expect(fieldOf({ ...post, link: 'javascript:alert(1)' })).toBe('link');
    expect(fieldOf({ title: 'x', fields: [{ key: '1a', label: 'x', type: 'text' }] })).toBe('fields[0].key');
    expect(fieldOf({ title: 'x', fields: [{ key: 'a', label: 'x', type: 'choice', options: ['one'] }] })).toBe('fields[0].options');
    expect(fieldOf({ title: 'x', fields: [{ key: 'a', label: 'x', type: 'html' }] })).toBe('fields[0].type');
    expect(fieldOf({ title: 'x', fields: [{ key: 'a', label: 'x', type: 'number', max: 5, value: 9 }] })).toBe('values.a');
    expect(fieldOf({ title: 'x', fields: [], values: { b: 1 } })).toBe('values.b');
    expect(fieldOf({ title: 'x', fields: [{ key: 'a', label: 'x', type: 'date', value: '2027-02-31' }] })).toBe('values.a');
  });
});

describe('another version', () => {
  const { fields } = normalizeDraft(post);

  it('is held to the same fields', () => {
    expect(normalizeAnswer(fields, { go: true, values: { budget: 80 } }).values).toEqual({ when: null, budget: 80, where: null, pinned: null });
    expect(() => normalizeAnswer(fields, { values: { budget: 900 } })).toThrow(/at most 500/);
    expect(() => normalizeAnswer(fields, { values: { where: ['tiktok'] } })).toThrow(QuestionError);
  });

  it('"leave it as it is" carries no values', () => {
    expect(normalizeAnswer(fields, { go: false, values: { budget: 80 } })).toEqual({ go: false, values: {} });
  });
});

it('a ref keeps the asker’s own id, whatever is in it', () => {
  const ref = questionRef({ kind: 'plugin', key: 'promo' }, 'item:yt:abc');
  expect(ref).toBe('promo:item:yt:abc');
  expect(externalIdOf(ref)).toBe('item:yt:abc');
  expect(questionRef({ kind: 'site', key: 'whatever' }, '7')).toBe('site:7');
  expect(externalIdOf('nothing')).toBeNull();
});

describe('brought by a member', () => {
  const stored = {
    title: 'A new package',
    text: 'Three meetings instead of one',
    link: 'https://docs.example/plan',
    source: { kind: 'member', key: '7', name: 'Noa' },
    preview: { name: 'The plan', picture: '/uploads/plan.png' }
  };

  it('is kept as brought, with what our server read of the link', () => {
    expect(readQuestion(stored)).toMatchObject({ source: stored.source, preview: stored.preview, answer: { go: true, values: {} } });
    expect(readQuestion(readQuestion(stored))).toEqual(readQuestion(stored));
  });

  it('is found under the members, never as a site’s or a plugin’s', () => {
    expect(questionRef({ kind: 'member', key: '7' }, 'a1')).toBe('member:a1');
  });

  it('no asker names the linked page itself, and a picture is only a web address or a path of ours', () => {
    expect(normalizeDraft(stored)).not.toHaveProperty('preview');
    const picture = (p: unknown) => readQuestion({ ...stored, preview: { name: 'x', picture: p } })?.preview?.picture;
    expect(picture('https://media.example/a.png')).toBe('https://media.example/a.png');
    for (const bad of ['javascript:alert(1)', '//evil.example/a.png', '/\\evil.example', 'data:image/svg+xml,x', 5]) expect(picture(bad)).toBeUndefined();
  });
});
