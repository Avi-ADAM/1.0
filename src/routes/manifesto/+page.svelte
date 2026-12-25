<!--
  /manifesto - why 1💗1 splits a rikma's money the way it does: cover first,
  then the surplus by everything each partner brought since day one.

  Written for readers who want to go deeper (researchers included). It is
  deliberately not in the menu or the footer; the consent-engine page carries
  one small link to it. The text lives in the `manifesto` namespace; numbers
  that are the same in every language live here, so translators never touch
  them. The simulations behind the numbers are in
  scripts/research/cover-then-surplus/.

  Built like /split-profits: one route, one namespace, Article JSON-LD.
  Every class is prefixed `mf-`: global `.top`/`.label` rules leak into
  scoped styles.
-->
<script>
  import { t, locale } from '$lib/translations';
  import { breadcrumbs, jsonLdBody } from '$lib/seo/jsonLd.js';

  const BASE = 'https://www.1lev1.com/manifesto';

  const MODELS = ['employ', 'freelance', 'gig', 'half', 'money', 'vesting', 'esop', 'coop', 'kibbutz', 'dynamic', 'shapley'];
  const EXTRA = ['x1', 'x2', 'x3', 'x4'];
  const PRINCIPLES = ['p1', 'p2', 'p3', 'p4'];
  const WHY = ['w1', 'w2', 'w3', 'w4'];
  const ALTS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10'];
  const RULES = ['apart', 'merged', 'equal', 'today'];
  const METHOD = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'];
  const COSTS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
  const GAPS = ['g1', 'g2', 'g3'];

  // The worked example (Dana · Avi). Each cell is [Dana, Avi].
  const EXAMPLE = [
    { row: 'r1', income: 6000, missing: [8000, 4000], cover: [4000, 2000], surplus: [0, 0], total: [4000, 2000], old: [4000, 2000] },
    { row: 'r2', income: 9000, missing: [4000, 5000], cover: [4000, 5000], surplus: [0, 0], total: [4000, 5000], old: [4800, 4200] },
    { row: 'r3', income: 12000, missing: [1000, 3000], cover: [1000, 3000], surplus: [3789, 4211], total: [4789, 7211], old: [5684, 6316] }
  ];
  const PROBLEM = [
    { row: 'newTech', brought: 27000, got: 6258 },
    { row: 'leaver', brought: 0, got: 22321 }
  ];
  // fair.py, seeds 0..2999: count of person-months under their own work, and the worst case.
  const FAIR = { apart: [0, 0, 100], merged: [19898, 14.5, 13], equal: [2629, 1.9, 0], today: [38190, 27.9, 3] };
  // million.py, month 37. Columns follow RULES.
  const MILLION = [
    { row: 'noaJoins', v: [38462, 40385, 37902, 53846], strong: [] },
    { row: 'avi', v: [36264, 33791, 35944, 45055], strong: [] },
    { row: 'noa', v: [25275, 25824, 26154, 1099], strong: [3] },
    { row: 'aviLeaves', v: [30506, 19270, 30914, 19270], strong: [1, 3] },
    { row: 'aviIdle', v: [4494, 15730, 4086, 15730], strong: [] }
  ];
  // stress.py, "veteran brought 100k received 200k".
  const GREAT = [
    { row: 'veteran', v: [10000, 9167, 1667, 18333], strong: [2] },
    { row: 'newcomer', v: [10000, 10833, 18333, 1667], strong: [3] }
  ];
  // stress.py, monthly against yearly split: median, 90th percentile, max (percent).
  const FREQ = { apart: [1.7, 5.1, 11.5], merged: [9.9, 22.2, 26.3], equal: [0.7, 3.0, 8.6], today: [9.9, 22.2, 27.2] };
  // The trading-rikma case: the earlier rule, then the chosen one.
  const CASE = [
    { row: 'tech1', v: [21722, 22709] },
    { row: 'tech2', v: [28417, 28762] },
    { row: 'newTech3', v: [6258, 27388] },
    { row: 'leaver3', v: [22321, 1384] },
    { row: 'founders1', v: [41306, 16974] }
  ];
  // Share of income that goes to cover, by month (sim14).
  const COVER_MONTHS = [6, 12, 18, 23];
  const COVER = { apart: [96, 94, 94, 94], merged: [96, 59, 25, 0] };

  const SOURCES = [
    { key: 'own', href: 'https://github.com/Avi-ADAM/1.0/tree/main/scripts/research/cover-then-surplus' },
    { key: 'hw', href: 'https://www.nber.org/digest/aug11/division-founder-equity-new-ventures' },
    { key: 'upa', href: 'https://www.legis.iowa.gov/docs/code/2026/486A.401.pdf' },
    { key: 'carta', href: 'https://carta.com/learn/equity/stock-options/vesting/' },
    { key: 'nceo', href: 'https://www.nceo.org/employee-ownership-faq/how-is-stock-allocated-in-an-esop' },
    { key: 'ica', href: 'https://www.ica.coop/en/cooperatives/cooperative-identity' },
    { key: 'mondragon', href: 'https://en.wikipedia.org/wiki/Mondragon_Corporation' },
    { key: 'marx', href: 'https://www.marxists.org/archive/marx/works/1875/gotha/ch01.htm' },
    { key: 'kibbutz', href: 'https://www.eurekalert.org/pub_releases/2010-01/uoh-ktc012410.php' },
    { key: 'pie', href: 'https://support.slicingpie.com/portal/kb/articles/multipliers' },
    { key: 'shapley', href: 'https://en.wikipedia.org/wiki/Shapley_value' },
    { key: 'books', href: '/broken-deal' }
  ];

  let nf = $derived(new Intl.NumberFormat($locale));
  const n = (/** @type {number} */ x) => nf.format(x);
  const pair = (/** @type {number[]} */ p) => `${n(p[0])} · ${n(p[1])}`;
  const pct = (/** @type {number} */ x) => `${n(x)}%`;

  let pageUrl = $derived($locale === 'he' ? BASE : `${BASE}?lang=${$locale}`);

  const crumbLd = $derived(
    breadcrumbs([
      { name: $t('home.crumb.home'), url: 'https://www.1lev1.com/' },
      { name: $t('manifesto.hero.title'), url: BASE }
    ])
  );
  const articleLd = $derived({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: $t('manifesto.hero.title'),
    description: $t('manifesto.meta.description'),
    inLanguage: $locale,
    datePublished: '2026-12-24',
    author: { '@type': 'Organization', name: '1💗1', url: 'https://www.1lev1.com' },
    publisher: { '@type': 'Organization', name: '1💗1', url: 'https://www.1lev1.com' },
    mainEntityOfPage: pageUrl
  });
</script>

<svelte:head>
  <title>{$t('manifesto.meta.title')}</title>
  <meta name="description" content={$t('manifesto.meta.description')} />
  <link rel="canonical" href={pageUrl} />
  <meta property="og:type" content="article" />
  <meta property="og:url" content={pageUrl} />
  <meta property="og:title" content={$t('manifesto.meta.title')} />
  <meta property="og:description" content={$t('manifesto.meta.description')} />
  {@html `<script type="application/ld+json">${jsonLdBody(articleLd)}<\/script>`}
  {@html `<script type="application/ld+json">${jsonLdBody(crumbLd)}<\/script>`}
</svelte:head>

<article class="mf">
  <header class="mf-hero">
    <p class="mf-eyebrow">{$t('manifesto.hero.eyebrow')}</p>
    <h1>{$t('manifesto.hero.title')}</h1>
    <p class="mf-subtitle">{$t('manifesto.hero.subtitle')}</p>
    <p class="mf-byline">
      <span>{$t('manifesto.hero.byline')}</span>
      <span aria-hidden="true">·</span>
      <span>{$t('manifesto.hero.date')}</span>
    </p>
  </header>

  <!-- ─── Background: other ways of working together ───────── -->
  <section class="mf-section">
    <p class="mf-kicker">{$t('manifesto.bg.kicker')}</p>
    <h2>{$t('manifesto.bg.title')}</h2>
    <p class="mf-lead">{$t('manifesto.bg.lead')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table">
        <thead>
          <tr>
            <th scope="col">{$t('manifesto.bg.colModel')}</th>
            <th scope="col">{$t('manifesto.bg.colHow')}</th>
            <th scope="col">{$t('manifesto.bg.colWeak')}</th>
          </tr>
        </thead>
        <tbody>
          {#each MODELS as m (m)}
            <tr>
              <th scope="row">{$t(`manifesto.bg.rows.${m}.name`)}</th>
              <td>{$t(`manifesto.bg.rows.${m}.how`)}</td>
              <td>{$t(`manifesto.bg.rows.${m}.weak`)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <h3>{$t('manifesto.bg.standTitle')}</h3>
    <p>{$t('manifesto.bg.stand')}</p>
    <p>{$t('manifesto.bg.marx')}</p>
    <p class="mf-beat">{$t('manifesto.bg.bridge')}</p>
  </section>

  <!-- ─── The rule ─────────────────────────────────────────── -->
  <section class="mf-section mf-panel">
    <p class="mf-kicker">{$t('manifesto.rule.kicker')}</p>
    <h2>{$t('manifesto.rule.title')}</h2>
    <p>{$t('manifesto.rule.lead')}</p>
    <ol class="mf-steps">
      <li><strong>{$t('manifesto.rule.s1t')}</strong> {$t('manifesto.rule.s1')}</li>
      <li><strong>{$t('manifesto.rule.s2t')}</strong> {$t('manifesto.rule.s2')}</li>
    </ol>
    <h3>{$t('manifesto.rule.extraTitle')}</h3>
    <ul class="mf-list">
      {#each EXTRA as x (x)}
        <li><strong>{$t(`manifesto.rule.${x}t`)}</strong> {$t(`manifesto.rule.${x}`)}</li>
      {/each}
    </ul>
    <h3>{$t('manifesto.rule.exTitle')}</h3>
    <p>{$t('manifesto.rule.exLede')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table mf-num">
        <thead>
          <tr>
            <th scope="col">{$t('manifesto.rule.colSplit')}</th>
            <th scope="col">{$t('manifesto.rule.colIncome')}</th>
            <th scope="col">{$t('manifesto.rule.colMissing')}</th>
            <th scope="col">{$t('manifesto.rule.colCover')}</th>
            <th scope="col">{$t('manifesto.rule.colSurplus')}</th>
            <th scope="col">{$t('manifesto.rule.colTotal')}</th>
            <th scope="col">{$t('manifesto.rule.colOld')}</th>
          </tr>
        </thead>
        <tbody>
          {#each EXAMPLE as r (r.row)}
            <tr>
              <th scope="row">{$t(`manifesto.rule.${r.row}`)}</th>
              <td>{n(r.income)}</td>
              <td>{pair(r.missing)}</td>
              <td>{pair(r.cover)}</td>
              <td>{pair(r.surplus)}</td>
              <td class="mf-key">{pair(r.total)}</td>
              <td class="mf-muted">{pair(r.old)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mf-formula">{$t('manifesto.rule.oneLine')}</p>
  </section>

  <!-- ─── The problem ──────────────────────────────────────── -->
  <section class="mf-section">
    <p class="mf-kicker">{$t('manifesto.problem.kicker')}</p>
    <h2>{$t('manifesto.problem.title')}</h2>
    <p>{$t('manifesto.problem.p1')}</p>
    <p>{$t('manifesto.problem.p2')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table mf-num">
        <thead>
          <tr>
            <th scope="col">{$t('manifesto.problem.colWho')}</th>
            <th scope="col">{$t('manifesto.problem.colBrought')}</th>
            <th scope="col">{$t('manifesto.problem.colGot')}</th>
          </tr>
        </thead>
        <tbody>
          {#each PROBLEM as r (r.row)}
            <tr>
              <th scope="row">{$t(`manifesto.problem.${r.row}`)}</th>
              <td>{n(r.brought)} ₪</td>
              <td class="mf-key">{n(r.got)} ₪</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p>{$t('manifesto.problem.p3')}</p>
    <p>{$t('manifesto.problem.p4')}</p>
  </section>

  <!-- ─── Principles ───────────────────────────────────────── -->
  <section class="mf-section">
    <p class="mf-kicker">{$t('manifesto.principles.kicker')}</p>
    <h2>{$t('manifesto.principles.title')}</h2>
    <p>{$t('manifesto.principles.lead')}</p>
    <ul class="mf-list">
      {#each PRINCIPLES as p (p)}
        <li><strong>{$t(`manifesto.principles.${p}t`)}</strong> {$t(`manifesto.principles.${p}`)}</li>
      {/each}
    </ul>
    <h3>{$t('manifesto.principles.whyTitle')}</h3>
    <p>{$t('manifesto.principles.whyLead')}</p>
    <ul class="mf-list">
      {#each WHY as w (w)}
        <li><strong>{$t(`manifesto.principles.${w}t`)}</strong> {$t(`manifesto.principles.${w}`)}</li>
      {/each}
    </ul>
    <h3>{$t('manifesto.principles.chosenTitle')}</h3>
    <p>{$t('manifesto.principles.derived')}</p>
    <p>{$t('manifesto.principles.chosen')}</p>
    <p class="mf-beat">{$t('manifesto.principles.chosenWhy')}</p>
  </section>

  <!-- ─── Alternatives ─────────────────────────────────────── -->
  <section class="mf-section">
    <p class="mf-kicker">{$t('manifesto.alts.kicker')}</p>
    <h2>{$t('manifesto.alts.title')}</h2>
    <p>{$t('manifesto.alts.lead')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table">
        <thead>
          <tr>
            <th scope="col">{$t('manifesto.alts.colAlt')}</th>
            <th scope="col">{$t('manifesto.alts.colSays')}</th>
            <th scope="col">{$t('manifesto.alts.colWhy')}</th>
          </tr>
        </thead>
        <tbody>
          {#each ALTS as a (a)}
            <tr>
              <th scope="row">{$t(`manifesto.alts.rows.${a}.name`)}</th>
              <td>{$t(`manifesto.alts.rows.${a}.says`)}</td>
              <td>{$t(`manifesto.alts.rows.${a}.why`)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p>{$t('manifesto.alts.note')}</p>
  </section>

  <!-- ─── The simulations ──────────────────────────────────── -->
  <section class="mf-section">
    <p class="mf-kicker">{$t('manifesto.tests.kicker')}</p>
    <h2>{$t('manifesto.tests.title')}</h2>
    <p class="mf-lead">{$t('manifesto.tests.lead')}</p>
    <p>{$t('manifesto.tests.ran')}</p>

    <h3>{$t('manifesto.tests.rulesTitle')}</h3>
    <ul class="mf-list">
      {#each RULES as r (r)}
        <li><strong>{$t(`manifesto.tests.${r}`)}:</strong> {$t(`manifesto.tests.${r}D`)}</li>
      {/each}
    </ul>

    <h3>{$t('manifesto.tests.t1Title')}</h3>
    <p>{$t('manifesto.tests.t1Lead')}</p>
    <ul class="mf-list">
      <li>{$t('manifesto.tests.t1a')}</li>
      <li>{$t('manifesto.tests.t1b')}</li>
      <li>{$t('manifesto.tests.t1c')}</li>
    </ul>

    <h3>{$t('manifesto.tests.t2Title')}</h3>
    <p>{$t('manifesto.tests.t2Lead')}</p>
    <ol class="mf-steps">
      {#each METHOD as m (m)}
        <li>{$t(`manifesto.tests.${m}`)}</li>
      {/each}
    </ol>
    <p>{$t('manifesto.tests.t2Count')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table mf-num">
        <thead>
          <tr>
            <th scope="col"><span class="mf-sr">{$t('manifesto.tests.t2Title')}</span></th>
            {#each RULES as r (r)}<th scope="col">{$t(`manifesto.tests.${r}`)}</th>{/each}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{$t('manifesto.tests.rowLess')}</th>
            {#each RULES as r (r)}
              <td class={{ 'mf-key': r === 'apart' }}>{n(FAIR[r][0])} ({pct(FAIR[r][1])})</td>
            {/each}
          </tr>
          <tr>
            <th scope="row">{$t('manifesto.tests.rowWorst')}</th>
            {#each RULES as r (r)}<td>{pct(FAIR[r][2])}</td>{/each}
          </tr>
        </tbody>
      </table>
    </div>

    <h3>{$t('manifesto.tests.t3Title')}</h3>
    <p>{$t('manifesto.tests.million')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table mf-num">
        <thead>
          <tr>
            <th scope="col">{$t('manifesto.tests.colMonth')}</th>
            {#each RULES as r (r)}<th scope="col">{$t(`manifesto.tests.${r}`)}</th>{/each}
          </tr>
        </thead>
        <tbody>
          {#each MILLION as r (r.row)}
            <tr>
              <th scope="row">{$t(`manifesto.tests.${r.row}`)}</th>
              {#each r.v as v, i (i)}<td class={{ 'mf-key': r.strong.includes(i) }}>{n(v)}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p>{$t('manifesto.tests.great')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table mf-num">
        <thead>
          <tr>
            <th scope="col">{$t('manifesto.tests.colMonth')}</th>
            {#each RULES as r (r)}<th scope="col">{$t(`manifesto.tests.${r}`)}</th>{/each}
          </tr>
        </thead>
        <tbody>
          {#each GREAT as r (r.row)}
            <tr>
              <th scope="row">{$t(`manifesto.tests.${r.row}`)}</th>
              {#each r.v as v, i (i)}<td class={{ 'mf-key': r.strong.includes(i) }}>{n(v)}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <h3>{$t('manifesto.tests.t4Title')}</h3>
    <p>{$t('manifesto.tests.t4')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table mf-num">
        <thead>
          <tr>
            <th scope="col"><span class="mf-sr">{$t('manifesto.tests.t4Title')}</span></th>
            <th scope="col">{$t('manifesto.tests.colMedian')}</th>
            <th scope="col">{$t('manifesto.tests.col90')}</th>
            <th scope="col">{$t('manifesto.tests.colMax')}</th>
          </tr>
        </thead>
        <tbody>
          {#each RULES as r (r)}
            <tr>
              <th scope="row">{$t(`manifesto.tests.${r}`)}</th>
              {#each FREQ[r] as v, i (i)}<td>{pct(v)}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <h3>{$t('manifesto.tests.t5Title')}</h3>
    <p>{$t('manifesto.tests.t5')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table mf-num">
        <thead>
          <tr>
            <th scope="col">{$t('manifesto.tests.colItem')}</th>
            <th scope="col">{$t('manifesto.tests.today')}</th>
            <th scope="col">{$t('manifesto.tests.apart')}</th>
          </tr>
        </thead>
        <tbody>
          {#each CASE as r (r.row)}
            <tr>
              <th scope="row">{$t(`manifesto.tests.${r.row}`)}</th>
              <td>{n(r.v[0])}</td>
              <td class="mf-key">{n(r.v[1])}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p>{$t('manifesto.tests.coverLead')}</p>
    <div class="mf-table-wrap">
      <table class="mf-table mf-num">
        <thead>
          <tr>
            <th scope="col"><span class="mf-sr">{$t('manifesto.tests.coverLead')}</span></th>
            {#each COVER_MONTHS as m, i (m)}
              <th scope="col">
                {i === COVER_MONTHS.length - 1
                  ? $t('manifesto.tests.monthOn', { num: m })
                  : $t('manifesto.tests.month', { num: m })}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each ['apart', 'merged'] as r (r)}
            <tr>
              <th scope="row">{$t(`manifesto.tests.${r}`)}</th>
              {#each COVER[r] as v, i (i)}<td>{pct(v)}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <ul class="mf-list">
      <li>{$t('manifesto.tests.x1')}</li>
      <li>{$t('manifesto.tests.x2')}</li>
      <li>{$t('manifesto.tests.x3')}</li>
    </ul>
  </section>

  <!-- ─── Costs and open questions ─────────────────────────── -->
  <section class="mf-section">
    <p class="mf-kicker">{$t('manifesto.costs.kicker')}</p>
    <h2>{$t('manifesto.costs.title')}</h2>
    <p>{$t('manifesto.costs.lead')}</p>
    <ul class="mf-list">
      {#each COSTS as c (c)}
        <li><strong>{$t(`manifesto.costs.${c}t`)}</strong> {$t(`manifesto.costs.${c}`)}</li>
      {/each}
    </ul>
    <h3>{$t('manifesto.costs.gapsTitle')}</h3>
    <ul class="mf-list">
      {#each GAPS as g (g)}
        <li><strong>{$t(`manifesto.costs.${g}t`)}</strong> {$t(`manifesto.costs.${g}`)}</li>
      {/each}
    </ul>
  </section>

  <!-- ─── Sources ──────────────────────────────────────────── -->
  <section class="mf-section">
    <h2>{$t('manifesto.sources.title')}</h2>
    <ol class="mf-sources">
      {#each SOURCES as s (s.key)}
        <li><a href={s.href} rel={s.href.startsWith('http') ? 'noopener' : undefined}>{$t(`manifesto.sources.${s.key}`)}</a></li>
      {/each}
    </ol>
  </section>

  <nav class="mf-close">
    <a href="/consensus">{$t('manifesto.close.consensus')}</a>
    <a href="/broken-deal">{$t('manifesto.close.brokenDeal')}</a>
  </nav>
</article>

<style>
  .mf {
    --mf-muted: var(--tm, #94a3b8);
    --mf-card: var(--s1, rgba(255, 255, 255, 0.06));
    --mf-card-2: var(--s2, rgba(255, 255, 255, 0.04));
    --mf-radius: var(--radius-theme, 0.9rem);

    max-width: 50rem;
    margin: 0 auto;
    padding: 2.5rem 1rem 5rem;
    color: var(--text);
    font-size: 1.05rem;
    line-height: 1.85;
  }

  /* ── hero ── */
  .mf-hero {
    text-align: center;
    margin-bottom: 3rem;
  }
  .mf-eyebrow,
  .mf-kicker {
    margin: 0 0 0.5rem;
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--barbi-pink);
  }
  h1 {
    margin: 0 0 0.6rem;
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: clamp(2rem, 7vw, 3.4rem);
    font-weight: 800;
    line-height: 1.15;
    color: var(--gold);
  }
  .mf-subtitle {
    margin: 0 auto 1rem;
    max-width: 36rem;
    font-size: clamp(1.05rem, 3vw, 1.3rem);
    font-weight: 600;
    line-height: 1.55;
  }
  .mf-byline {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
    margin: 0;
    font-size: 0.92rem;
    color: var(--mf-muted);
  }

  /* ── text ── */
  .mf-section {
    margin-bottom: 3.25rem;
  }
  h2 {
    margin: 0 0 1rem;
    font-size: clamp(1.4rem, 4vw, 1.85rem);
    font-weight: 800;
    line-height: 1.3;
    color: var(--gold);
  }
  h3 {
    margin: 1.75rem 0 0.5rem;
    font-size: 1.15rem;
    font-weight: 800;
    line-height: 1.4;
  }
  p {
    margin: 0 0 1rem;
  }
  .mf-lead {
    font-size: 1.15rem;
    font-weight: 600;
  }
  .mf-beat {
    font-weight: 800;
    color: var(--barbi-pink);
  }
  .mf-panel {
    padding: 1.5rem 1.25rem 0.75rem;
    border-radius: var(--mf-radius);
    background: var(--mf-card);
  }
  .mf-formula {
    padding: 0.75rem 1rem;
    border-radius: var(--mf-radius);
    background: var(--mf-card-2);
    border-inline-start: 4px solid var(--gold);
    font-weight: 800;
  }
  .mf-steps,
  .mf-list,
  .mf-sources {
    margin: 0 0 1.25rem;
    padding-inline-start: 1.4rem;
  }
  .mf-steps li,
  .mf-list li,
  .mf-sources li {
    margin-bottom: 0.6rem;
  }
  .mf-sources {
    font-size: 0.95rem;
  }
  .mf-sources a,
  .mf-close a {
    color: var(--gold);
  }

  /* ── tables ── */
  .mf-table-wrap {
    overflow-x: auto;
    margin: 0 0 1.25rem;
  }
  .mf-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.95rem;
    line-height: 1.5;
  }
  .mf-table th,
  .mf-table td {
    padding: 0.55rem 0.7rem;
    text-align: start;
    vertical-align: top;
    border-bottom: 1px solid var(--mf-card-2);
  }
  .mf-table thead th {
    color: var(--gold);
    font-weight: 800;
  }
  .mf-table tbody th {
    font-weight: 600;
    color: var(--mf-muted);
  }
  .mf-num td {
    white-space: nowrap;
  }
  .mf-key {
    font-weight: 800;
    color: var(--barbi-pink);
  }
  .mf-muted {
    color: var(--mf-muted);
  }
  .mf-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  .mf-close {
    display: flex;
    flex-wrap: wrap;
    gap: 1.25rem;
    justify-content: center;
    font-weight: 700;
  }
</style>
