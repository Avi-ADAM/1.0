/**
 * The shape of /structure's map: which boxes exist, where they sit, which
 * arrows join them, and the two stories that walk across it.
 *
 * Pure data, so a test can hold the stories to the boxes and the translations
 * to the keys without rendering anything.
 *
 * Coordinates are in a 100 × VIEW_H box, measured from the START edge (left in
 * LTR, right in RTL). Boxes are placed with `inset-inline-start`, so they
 * mirror by themselves; the arrows are one SVG flipped with `scaleX(-1)` under
 * RTL, so they land on the same boxes in both directions.
 *
 * The layout reads top to bottom, because that is the only direction that
 * fits a phone, and it is one current with no crossings:
 *
 *   founder → dream ┐          ┌ wish ← customer
 *                   └→ rikma ←─┘          │ (she pays)
 *          mission (A) ←┘  └→ resource (B) │
 *                └→ product ←┘             │
 *                     ↓                    │
 *                   income ←───────────────┘
 *                     ↓
 *                   split
 *         partner A ←┘  └→ partner B
 *
 * The product is built FROM the mission and the resource - that is what a
 * product in a rikma is (its recipe is the missions and resources it is made
 * of) - so the money that comes in for it runs straight back down to the two
 * people who built it, each by their share of the rikma. One arrow runs back
 * up to the rikma, because the circle does not end there.
 */

/** Height of the drawing box; the width is 100. */
export const VIEW_H = 142;

/** Half a box's height, in the same units. */
export const HALF_H = 6;

/**
 * @typedef {{
 *   key: string,
 *   icon: import('$lib/celim/icons/entityIcons').EntityIconKind,
 *   x: number,
 *   y: number,
 *   w: number,
 *   entry?: boolean,
 *   people?: ('a' | 'b')[],
 *   holder?: 'a' | 'b'
 * }} MapNode
 */

/**
 * `people` carries the partnership itself onto the map: partner A takes the
 * mission, partner B brings the resource, and both colours meet in the
 * product they built. `holder` is the partner box at the foot, in the same
 * colour, where that partner's part of the income lands - by their share of
 * the rikma, not half and half.
 * @type {MapNode[]}
 */
export const NODES = [
  { key: 'founder', icon: 'opportunity', x: 20, y: 8, w: 26, entry: true },
  { key: 'customer', icon: 'person', x: 80, y: 8, w: 26, entry: true },
  { key: 'dream', icon: 'wish', x: 20, y: 26, w: 26 },
  { key: 'wish', icon: 'concierge', x: 80, y: 26, w: 26 },
  { key: 'rikma', icon: 'rikma', x: 50, y: 44, w: 36 },
  { key: 'mission', icon: 'mission', x: 26, y: 62, w: 30, entry: true, people: ['a'] },
  { key: 'resource', icon: 'resource', x: 74, y: 62, w: 30, people: ['b'] },
  { key: 'product', icon: 'product', x: 50, y: 80, w: 32, people: ['a', 'b'] },
  { key: 'sale', icon: 'money', x: 50, y: 98, w: 30 },
  { key: 'split', icon: 'split', x: 50, y: 116, w: 30 },
  { key: 'partnerA', icon: 'members', x: 26, y: 134, w: 30, holder: 'a' },
  { key: 'partnerB', icon: 'members', x: 74, y: 134, w: 30, holder: 'b' }
];

/** The consent frame drawn around everything after the two ways in. */
export const CONSENT_FRAME = { x: 3, y: 16.5, w: 94, h: 124.5 };

/**
 * A vertical S-curve from the bottom of one box to the top of the next.
 * @param {number} fx  start x
 * @param {number} fy  centre y of the upper box
 * @param {number} tx  end x
 * @param {number} ty  centre y of the lower box
 */
function down(fx, fy, tx, ty) {
  const y1 = fy + HALF_H;
  const y2 = ty - HALF_H - 0.8; // room for the arrowhead
  const mid = (y1 + y2) / 2;
  return `M ${fx} ${y1} C ${fx} ${mid}, ${tx} ${mid}, ${tx} ${y2}`;
}

/** @typedef {{ key: string, from: string, to: string, d: string }} MapEdge */

/** @type {MapEdge[]} */
export const EDGES = [
  { key: 'customerWish', from: 'customer', to: 'wish', d: down(80, 8, 80, 26) },
  { key: 'founderDream', from: 'founder', to: 'dream', d: down(20, 8, 20, 26) },
  { key: 'wishRikma', from: 'wish', to: 'rikma', d: down(80, 26, 60, 44) },
  { key: 'dreamRikma', from: 'dream', to: 'rikma', d: down(20, 26, 40, 44) },
  { key: 'rikmaMission', from: 'rikma', to: 'mission', d: down(42, 44, 26, 62) },
  { key: 'rikmaResource', from: 'rikma', to: 'resource', d: down(58, 44, 74, 62) },
  // The product is made of the mission and the resource.
  { key: 'missionProduct', from: 'mission', to: 'product', d: down(26, 62, 42, 80) },
  { key: 'resourceProduct', from: 'resource', to: 'product', d: down(74, 62, 58, 80) },
  { key: 'productSale', from: 'product', to: 'sale', d: down(50, 80, 50, 98) },
  // The customer pays: runs down the end-side margin, outside the boxes, and
  // comes in to the income from its end side.
  {
    key: 'customerSale',
    from: 'customer',
    to: 'sale',
    d: 'M 93 8 C 99 8, 99 8, 99 14 L 99 92 C 99 98, 99 98, 93 98 L 66.5 98'
  },
  { key: 'saleSplit', from: 'sale', to: 'split', d: down(50, 98, 50, 116) },
  { key: 'splitA', from: 'split', to: 'partnerA', d: down(42, 116, 26, 134) },
  { key: 'splitB', from: 'split', to: 'partnerB', d: down(58, 116, 74, 134) },
  // The circle closes: the rikma goes on to the next request. Runs up the
  // start-side margin.
  {
    key: 'splitRikma',
    from: 'split',
    to: 'rikma',
    d: 'M 35 116 C 1 116, 1 116, 1 108 L 1 52 C 1 44, 1 44, 31 44'
  }
];

/**
 * @typedef {{ text: string, nodes: string[], edges: string[], consent?: boolean }} MapStep
 */

/** Steps three to seven are the same whichever way you came in. @type {MapStep[]} */
const SHARED = [
  { text: 's3', nodes: ['rikma', 'mission', 'resource'], edges: ['rikmaMission', 'rikmaResource'] },
  {
    text: 's4',
    nodes: ['mission', 'resource', 'product'],
    edges: ['missionProduct', 'resourceProduct']
  },
  {
    text: 's5',
    nodes: ['product', 'customer', 'sale'],
    edges: ['productSale', 'customerSale']
  },
  {
    text: 's6',
    nodes: ['sale', 'split', 'partnerA', 'partnerB'],
    edges: ['saleSplit', 'splitA', 'splitB']
  },
  { text: 's7', nodes: ['split', 'rikma'], edges: ['splitRikma'], consent: true }
];

/** @type {Record<'request' | 'dream', MapStep[]>} */
export const STORIES = {
  request: [
    { text: 'request1', nodes: ['customer', 'wish'], edges: ['customerWish'] },
    { text: 'request2', nodes: ['wish', 'rikma'], edges: ['wishRikma'] },
    ...SHARED
  ],
  dream: [
    { text: 'dream1', nodes: ['founder', 'dream'], edges: ['founderDream'] },
    { text: 'dream2', nodes: ['dream', 'rikma'], edges: ['dreamRikma'] },
    ...SHARED
  ]
};

/**
 * The four ways in, at the foot of the page.
 * @type {{ key: string, icon: import('$lib/celim/icons/entityIcons').EntityIconKind, href: string }[]}
 */
export const DOORS = [
  { key: 'customer', icon: 'concierge', href: '/made-for-you' },
  { key: 'founder', icon: 'opportunity', href: '/vision' },
  { key: 'partner', icon: 'mission', href: '/demand' },
  { key: 'supplier', icon: 'offerings', href: '/join/supplier' }
];
