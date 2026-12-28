import { describe, expect, it } from 'vitest';
import {
  emptyForm,
  exactTemplate,
  formProblems,
  readTemplates,
  suggestTemplates,
  templateFill,
  toActionParams,
  type ResourceTemplate
} from './personalResource';

const row = (id: number, attributes: Record<string, unknown>) => ({ id, attributes });
const tpl = (over: Partial<ResourceTemplate>): ResourceTemplate => ({
  id: '1', name: 'Projector', descrip: '', kindOf: null, price: 0, linkto: '', ...over
});

describe('readTemplates', () => {
  it('takes the reader’s language when the row has it, and the words of a rich description', () => {
    const rows = [
      row(1, {
        name: 'Projector',
        descrip: '<p>Full HD</p><p>with a cable</p>',
        kindOf: 'daily',
        price: 350,
        localizations: { data: [{ attributes: { locale: 'he', name: 'מקרן' } }] }
      })
    ];
    expect(readTemplates(rows, 'he')[0]).toEqual({
      id: '1', name: 'מקרן', descrip: 'Full HD\n\nwith a cable', kindOf: 'daily', price: 350, linkto: ''
    });
    // A Hebrew row is not what a French reader should be shown.
    expect(readTemplates(rows, 'fr')[0].name).toBe('Projector');
  });

  it('reads the retired "for a fixed period" as one price', () => {
    expect(readTemplates([row(1, { name: 'Van', kindOf: 'rent' })], 'en')[0].kindOf).toBe('total');
  });

  it('survives rows with nothing in them', () => {
    expect(readTemplates([row(1, {}), row(2, { name: 'Van', kindOf: 'nonsense', price: null })], 'en')).toEqual([
      tpl({ id: '2', name: 'Van' })
    ]);
    expect(readTemplates(null, 'he')).toEqual([]);
  });
});

describe('finding a template by what was typed', () => {
  const list = ['Home cinema projector', 'Projector', 'Projector screen', 'Van'].map((name, i) =>
    tpl({ id: String(i + 1), name })
  );
  it('is exact whatever the case and the spaces', () => {
    expect(exactTemplate('  proJector ', list)?.id).toBe('2');
    expect(exactTemplate('Proj', list)).toBeNull();
    expect(exactTemplate('  ', list)).toBeNull();
  });
  it('suggests the closest first, and nothing for one letter', () => {
    expect(suggestTemplates('proj', list).map((x) => x.name)).toEqual([
      'Projector', 'Projector screen', 'Home cinema projector'
    ]);
    expect(suggestTemplates('p', list)).toEqual([]);
    expect(suggestTemplates('proj', list, 1)).toHaveLength(1);
  });
  it('finds it inside a longer name', () => {
    expect(suggestTemplates('Epson projector', list).map((x) => x.name)).toEqual(['Projector']);
  });
});

describe('templateFill', () => {
  const full = tpl({ descrip: 'Full HD', kindOf: 'daily', price: 350, linkto: 'https://a.example' });
  it('completes an empty form', () => {
    expect(templateFill(full, emptyForm())).toEqual({
      descrip: 'Full HD', kindOf: 'daily', price: 350, linkto: 'https://a.example'
    });
  });
  it('never replaces what the person said', () => {
    const form = { ...emptyForm(), descrip: 'mine', price: 200 };
    expect(templateFill(full, form, { kindOf: true })).toEqual({ linkto: 'https://a.example' });
  });
  it('has nothing to offer from a bare template', () => {
    expect(templateFill(tpl({ kindOf: 'total' }), emptyForm())).toEqual({});
  });
});

describe('formProblems', () => {
  it('asks only for a name when it goes to rikmas', () => {
    expect(formProblems(emptyForm())).toEqual(['name']);
    expect(formProblems({ ...emptyForm(), name: 'Van' })).toEqual([]);
  });
  it('asks for a price when it is on sale', () => {
    const form = { ...emptyForm(), name: 'Van', offerScope: 'both' as const };
    expect(formProblems(form)).toEqual(['price']);
    expect(formProblems({ ...form, price: 1 })).toEqual([]);
  });
  it('looks at the dates only of a kind that has them', () => {
    const form = { ...emptyForm(), name: 'Van', start: '2027-02-01', end: '2027-01-01' };
    expect(formProblems(form)).toEqual([]);
    expect(formProblems({ ...form, kindOf: 'daily' })).toEqual(['dates']);
  });
});

describe('toActionParams', () => {
  it('sends the pictures in their order, the main one first', () => {
    const pic = (id: string) => ({ id, url: id, thumb: id });
    expect(toActionParams({ ...emptyForm(), name: 'Van', pictures: [pic('4'), pic('2')] }, null).picIds).toEqual(['4', '2']);
    expect(toActionParams({ ...emptyForm(), name: 'Van' }, null).picIds).toBeUndefined();
  });
  it('sends numbers and trimmed words, also from cleared fields', () => {
    const form = { ...emptyForm(), name: ' Van ', price: null, myp: null, quantity: null };
    expect(toActionParams(form, null)).toMatchObject({
      name: 'Van', price: 0, myp: 0, quantity: 1, offerScope: 'rikma', mashaabimId: undefined
    });
  });
  it('keeps dates and quantity only where they mean something', () => {
    const form = { ...emptyForm(), name: 'Van', quantity: 4, start: '2027-01-01', end: '2027-02-01' };
    expect(toActionParams(form, '7')).toMatchObject({ quantity: 1, startDate: undefined, endDate: undefined, mashaabimId: '7' });
    expect(toActionParams({ ...form, kindOf: 'perUnit' }, '7').quantity).toBe(4);
    expect(toActionParams({ ...form, kindOf: 'daily' }, '7').startDate).toBe('2027-01-01T00:00:00.000Z');
  });
  it('the value asked of a rikma is the price unless said otherwise, and always when it only sells', () => {
    const form = { ...emptyForm(), name: 'Van', price: 100 };
    expect(toActionParams(form, null).myp).toBe(100);
    expect(toActionParams({ ...form, myp: 0 }, null).myp).toBe(0);
    expect(toActionParams({ ...form, myp: 130, offerScope: 'customers' }, null).myp).toBe(100);
  });
});
