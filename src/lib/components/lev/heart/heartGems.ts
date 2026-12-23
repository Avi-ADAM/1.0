import ChartPie from '@lucide/svelte/icons/chart-pie';
import CircleCheck from '@lucide/svelte/icons/circle-check';
import HandCoins from '@lucide/svelte/icons/hand-coins';
import Lightbulb from '@lucide/svelte/icons/lightbulb';
import PackageCheck from '@lucide/svelte/icons/package-check';
import PackagePlus from '@lucide/svelte/icons/package-plus';
import PackageSearch from '@lucide/svelte/icons/package-search';
import PartyPopper from '@lucide/svelte/icons/party-popper';
import Timer from '@lucide/svelte/icons/timer';
import UserPlus from '@lucide/svelte/icons/user-plus';
import Vote from '@lucide/svelte/icons/vote';

/**
 * The heart's eleven diamonds: which kind each one filters to, the sign engraved
 * on it, what the tooltip says about it, where it is set and what colour it is.
 *
 * The signs follow the site's own vocabulary (`celim/icons/entityIcons.ts`):
 * whatever is about a resource is a package, and what sets it apart is what is
 * happening to it. Imported one by one, so the whole table is not pulled in.
 *
 * The places are the drawn heart's own, so a member's hand still finds each one
 * where it was. The colours were its violets; they are golds and pinks now, with
 * every stone still tellable from its neighbours.
 */
export type GemKind = {
  /** The `milon` key this diamond filters to. */
  key: string;
  /** The sign engraved on the stone. */
  icon: typeof Timer;
  /** The sentence for the page's tooltip. */
  hint: string;
  /** Heart units from the middle, y down. */
  x: number;
  y: number;
  color: readonly [number, number, number];
};

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

export const GEMS: readonly GemKind[] = [
  { key: 'askmap', icon: PackagePlus, hint: 'lev.diamonds.onlyJoinAndInvestRequests', x: -190, y: -262, color: rgb('#ff6fb5') },
  { key: 'desi', icon: ChartPie, hint: 'lev.diamonds.onlyMoneySplitVotes', x: 190, y: -262, color: rgb('#ffc02e') },
  { key: 'pmashs', icon: HandCoins, hint: 'lev.diamonds.onlyResourceInvestmentOffers', x: -143, y: -170, color: rgb('#e6007e') },
  { key: 'ppmash', icon: PackageSearch, hint: 'lev.diamonds.onlyResourceRequestVotes', x: 143, y: -170, color: rgb('#ffe08a') },
  { key: 'asks', icon: UserPlus, hint: 'lev.diamonds.onlyJoinRequests', x: -236, y: -104, color: rgb('#f59a1b') },
  { key: 'pend', icon: Vote, hint: 'lev.diamonds.onlyNewMissionVotes', x: 236, y: -104, color: rgb('#a3004f') },
  { key: 'fiap', icon: CircleCheck, hint: 'lev.diamonds.onlyFinishedApprovals', x: -157, y: -18, color: rgb('#ff3d9a') },
  { key: 'welc', icon: PartyPopper, hint: 'lev.diamonds.onlyWelcomes', x: 157, y: -18, color: rgb('#ff9a7a') },
  { key: 'sugg', icon: Lightbulb, hint: 'lev.diamonds.onlySuggestedMissions', x: -146, y: 93, color: rgb('#e85bd0') },
  { key: 'pmaap', icon: PackageCheck, hint: 'lev.diamonds.onlyResourceReceiptApprovals', x: 146, y: 93, color: rgb('#c4155f') },
  { key: 'betaha', icon: Timer, hint: 'lev.diamonds.onlyInProgress', x: 0, y: 246, color: rgb('#ffd3e6') }
];
