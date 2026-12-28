<!--
  /what-stays-with-you - what 1lev1 does for a partnership, and what it leaves
  to the partners: receipts, tax, liability, employment, a written agreement.

  A DRAFT. No lawyer or accountant has read it, so it is `noindex`, not in the
  sitemap, and nothing on the site links to it. Its words, and where each
  statement was checked, are in ./content.js. To publish: have both read it,
  drop the banner, the marks and the robots tag, then add the links and the
  sitemap row.

  Hebrew only for now (SINGLE_LANGUAGE_ROUTES), hence the fixed lang and dir.
-->
<script>
  import { DOES, DOES_NOT, YOURS, AGREE_FIRST, ADVICE, SOURCES } from './content.js';

  const MARK = { law: 'לבדיקה משפטית', tax: 'לבדיקה חשבונאית' };
</script>

<svelte:head>
  <title>מה 1💗1 עושה, ומה נשאר עליכם (טיוטה)</title>
  <meta
    name="description"
    content="1💗1 מודד, מחשב ורושם הסכמות. קבלות, מס, אחריות לחובות והסכם כתוב נשארים אצל השותפים. טיוטה שעוד לא עברה בדיקה מקצועית."
  />
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<!-- dir-ok: written in Hebrew only until it is approved -->
<article class="wd" lang="he" dir="rtl">
  <p class="wd-draft" role="note">
    <strong>טיוטה.</strong> הדף עוד לא עבר בדיקה משפטית וחשבונאית. זה מידע כללי על ישראל, ולא ייעוץ.
  </p>

  <header>
    <h1>מה 1💗1 עושה, ומה נשאר עליכם</h1>
    <p class="wd-lede">
      1💗1 עוזר לשותפות להסכים, למדוד ולחשב. הוא לא הופך אותה לעסק רשום, ולא מטפל בקבלות, במס או בחוזים.
    </p>
  </header>

  <div class="wd-pair">
    <section class="wd-card wd-yes" aria-labelledby="wd-does">
      <h2 id="wd-does">מה 1💗1 עושה</h2>
      <dl>
        {#each DOES as d (d.name)}
          <div>
            <dt>{d.name}</dt>
            <dd>{d.text}</dd>
          </div>
        {/each}
      </dl>
    </section>

    <section class="wd-card" aria-labelledby="wd-not">
      <h2 id="wd-not">מה 1💗1 לא עושה</h2>
      <dl>
        {#each DOES_NOT as d (d.name)}
          <div>
            <dt>{d.name}</dt>
            <dd>{d.text}</dd>
          </div>
        {/each}
      </dl>
    </section>
  </div>

  <section aria-labelledby="wd-yours">
    <h2 id="wd-yours">מה נשאר עליכם</h2>
    {#each YOURS as y (y.q)}
      <div class="wd-q">
        <h3>{y.q}</h3>
        {#each y.a as p (p)}
          <p>{p}</p>
        {/each}
        <p class="wd-check"><span class="wd-mark">{MARK[y.check]}</span> {y.ask}</p>
        {#if y.source}
          <p class="wd-source">
            מקור:
            {#each y.source as s, i (s)}{i ? ' · ' : ''}<a
                href={SOURCES[s].href}
                target="_blank"
                rel="noopener noreferrer">{SOURCES[s].label}</a
              >{/each}
          </p>
        {/if}
      </div>
    {/each}
  </section>

  <section aria-labelledby="wd-first">
    <h2 id="wd-first">על מה כדאי להסכים בכתב לפני הכסף הראשון</h2>
    <ul>
      {#each AGREE_FIRST as a (a)}
        <li>{a}</li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="wd-advice">
    <h2 id="wd-advice">מתי לפנות לייעוץ</h2>
    <div class="wd-pair">
      {#each ADVICE as a (a.name)}
        <div class="wd-card">
          <h3>{a.name}</h3>
          <ul>
            {#each a.when as w (w)}
              <li>{w}</li>
            {/each}
          </ul>
          {#if a.source}
            <p class="wd-source">
              מקור:
              {#each a.source as s (s)}
                <a href={SOURCES[s].href} target="_blank" rel="noopener noreferrer">{SOURCES[s].label}</a>
              {/each}
            </p>
          {/if}
        </div>
      {/each}
    </div>
  </section>

  <p class="wd-foot">המקורות נקראו ב-27.12.2026. מחוץ לישראל הכללים שונים.</p>
</article>

<style>
  .wd {
    max-width: 52rem;
    margin: 0 auto;
    padding: 2rem 1.25rem 5rem;
    color: var(--text);
    font-size: 1.05rem;
    line-height: 1.8;
  }

  .wd-draft {
    margin: 0 0 2rem;
    padding: 0.75rem 1rem;
    border: 2px dashed var(--barbi-pink);
    border-radius: var(--radius-theme, 0.75rem);
  }

  h1 {
    margin: 0 0 0.75rem;
    font-size: clamp(1.8rem, 6vw, 2.7rem);
    font-weight: 800;
    line-height: 1.2;
    color: var(--gold);
  }

  .wd-lede {
    margin: 0 0 2rem;
    font-size: 1.15rem;
  }

  h2 {
    margin: 0 0 1rem;
    font-size: clamp(1.3rem, 4vw, 1.6rem);
    font-weight: 800;
    line-height: 1.35;
    color: var(--gold);
  }

  h3 {
    margin: 0 0 0.5rem;
    font-size: 1.15rem;
    font-weight: 800;
    line-height: 1.4;
  }

  section {
    margin-bottom: 2.75rem;
  }

  p {
    margin: 0 0 0.75rem;
  }

  .wd-pair {
    display: grid;
    gap: 1rem;
    margin-bottom: 2.75rem;
  }

  .wd-pair > section {
    margin-bottom: 0;
  }

  .wd-card {
    padding: 1.25rem;
    border: 1px solid color-mix(in srgb, var(--gold) 45%, transparent);
    border-radius: var(--radius-theme, 0.75rem);
    background: var(--s1, rgba(255, 255, 255, 0.06));
  }

  .wd-yes {
    border-color: var(--gold);
  }

  dl {
    display: grid;
    gap: 0.9rem;
    margin: 0;
  }

  dt {
    font-weight: 800;
  }

  dd {
    margin: 0;
  }

  .wd-q {
    padding: 1.25rem 0;
    border-top: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
  }

  .wd-check {
    font-size: 0.98rem;
  }

  .wd-mark {
    display: inline-block;
    margin-inline-end: 0.35rem;
    padding: 0 0.6rem;
    border: 1px solid var(--barbi-pink);
    border-radius: 999px;
    font-size: 0.85rem;
    font-weight: 700;
  }

  .wd-source,
  .wd-foot {
    font-size: 0.9rem;
    color: var(--tm, #94a3b8);
  }

  ul {
    margin: 0 0 0.75rem;
    padding-inline-start: 1.25rem;
    list-style: disc;
  }

  li {
    margin-bottom: 0.4rem;
  }

  a {
    color: var(--gold);
    text-decoration: underline;
  }

  @media (min-width: 700px) {
    .wd-pair {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
