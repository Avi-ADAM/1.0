import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readable } from 'svelte/store';

/**
 * One open vote per field: a field that already has an open vote is shown, not
 * edited; changing it is a counter-proposal on THAT vote, never a second vote
 * that would mature later and overwrite it (rikma 76, 2.12).
 */

vi.mock('$app/navigation', () => ({ invalidateAll: vi.fn() }));
vi.mock('$app/state', () => ({ page: { params: {} } }));
vi.mock('$lib/translations', () => ({
  t: readable((key: string, vars?: Record<string, unknown>) => (vars ? `${key} ${JSON.stringify(vars)}` : key)),
  isRtl: readable(true)
}));
vi.mock('$lib/stores/lang.js', () => ({ lang: readable('en') }));
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: vi.fn(async () => ({ data: { vallues: { data: [] } } })) }));
vi.mock('$lib/client/actionClient.js', () => ({ executeAction: vi.fn(async () => ({ success: true, data: {} })) }));
vi.mock('svelte-multiselect', () => ({ default: () => {} }));
vi.mock('$lib/celim/ui/richText.svelte', () => ({ default: () => {} }));
vi.mock('$lib/components/userPr/uploadPic.svelte', () => ({ default: () => {} }));
vi.mock('$lib/components/money/CurrencyPicker.svelte', () => ({ default: () => {} }));

const EditProjectDetails = (await import('./EditProjectDetails.svelte')).default;
const { executeAction } = await import('$lib/client/actionClient.js');
const exec = executeAction as unknown as ReturnType<typeof vi.fn>;

const base = {
  projectName: 'סתיו',
  linkToWebsite: 'https://old.example',
  githublink: '',
  restime: 'feh',
  vallues: { data: [] },
  openDetailDecisions: {
    data: [
      {
        id: '41',
        attributes: {
          kind: 'newWlink',
          newWlink: 'https://stav.example',
          timegrama: { data: { attributes: { date: '2026-12-14T19:36:42.000Z' } } }
        }
      }
    ]
  }
};

async function open(onSuccess = vi.fn()) {
  exec.mockClear();
  const view = render(EditProjectDetails as any, { props: { projectBase: base, projectId: '7', memberCount: 2, onSuccess } });
  await tick();
  return { view, onSuccess, site: () => view.container.querySelector('#epd-website') as HTMLInputElement | null };
}

const calls = (key: string) => exec.mock.calls.filter((c) => c[0] === key);

describe('EditProjectDetails — a field with an open vote', () => {
  it('is locked, shows the version on the table and links to the vote', async () => {
    const { view, site } = await open();
    expect(site()).toBeNull();
    expect(view.container.textContent).toContain('project.editDetails.openVoteTitle');
    expect(view.container.textContent).toContain('https://stav.example');
    const link = view.getAllByText('project.editDetails.openVoteLink')[0] as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/moach/7/votes/decision/41');
    // a field with no vote is still editable
    expect(view.container.querySelector('#epd-name')).not.toBeNull();
  });

  it('saving the rest of the form leaves it out — no new vote, no counter', async () => {
    const { view } = await open();
    await fireEvent.click(view.getByText('project.editDetails.save'));
    await tick();
    const [, params] = calls('updateProjectDetails')[0];
    expect(params.linkToWebsite).toBeUndefined();
    expect(params.projectName).toBe('סתיו');
    expect(calls('counterDecision')).toHaveLength(0);
  });

  it('"propose another version" puts the new version on the same vote as a counter-proposal', async () => {
    const { view, site, onSuccess } = await open();
    await fireEvent.click(view.getByText('project.editDetails.openVoteCounter'));
    await tick();
    expect(site()?.value).toBe('https://stav.example');
    expect(view.container.textContent).toContain('project.editDetails.counterNote');
    await fireEvent.input(site()!, { target: { value: 'https://stav-group.com' } });
    await fireEvent.click(view.getByText('project.editDetails.save'));
    await tick();
    await tick();
    expect(calls('updateProjectDetails')[0][1].linkToWebsite).toBeUndefined();
    expect(calls('counterDecision')).toEqual([
      ['counterDecision', { projectId: '7', decisionId: '41', terms: { text: 'https://stav-group.com' } }]
    ]);
    expect(onSuccess).toHaveBeenCalled();
  });

  it("whether the name is a brand: shown as the rikma has it, sent with the form, 'auto' until it was said", async () => {
    // happy-dom does not match an <option> with :checked, so the choice comes from the rikma and not from a click.
    for (const [stored, shown] of [[null, 'auto'], ['brand', 'brand']] as const) {
      exec.mockClear();
      const view = render(EditProjectDetails as any, {
        props: { projectBase: { ...base, nameKind: stored }, projectId: '7', memberCount: 2, onSuccess: vi.fn() }
      });
      await tick();
      expect((view.container.querySelector('#epd-namekind') as HTMLSelectElement).value).toBe(shown);
      await fireEvent.click(view.getByText('project.editDetails.save'));
      await tick();
      expect(calls('updateProjectDetails')[0][1].nameKind).toBe(shown);
      view.unmount();
    }
  });

  it('countering with the version already on the table sends nothing', async () => {
    const { view } = await open();
    await fireEvent.click(view.getByText('project.editDetails.openVoteCounter'));
    await tick();
    await fireEvent.click(view.getByText('project.editDetails.save'));
    await tick();
    expect(calls('counterDecision')).toHaveLength(0);
  });

  it('a vote opened by someone else meanwhile is reported, with its link, and the form stays', async () => {
    const { view, onSuccess } = await open();
    exec.mockResolvedValueOnce({ success: true, data: { decisionsCreated: 0, onOpenVote: [{ kind: 'name', decisionId: '55' }] } });
    await fireEvent.input(view.container.querySelector('#epd-name')!, { target: { value: 'סתיו AI' } });
    await fireEvent.click(view.getByText('project.editDetails.save'));
    await tick();
    await tick();
    const alert = view.getByText('project.editDetails.onOpenVote').closest('[role="alert"]') as HTMLElement;
    expect(alert.querySelector('a')?.getAttribute('href')).toBe('/moach/7/votes/decision/55');
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
