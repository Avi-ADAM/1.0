# Cover-then-surplus: the simulations behind the split rule

These scripts compared four ways of splitting a rikma's income before the
cover-then-surplus rule was chosen (December 2026). The public write-up is the
manifesto page, `/manifesto` (`src/routes/manifesto/+page.svelte`). The build
plan (`PLAN_COVER_THEN_SURPLUS.md`) and the rule's code arrive with the work
that builds the rule.

They are research code, not part of the site: plain Python 3, no packages,
nothing imports them. Run each from this folder:

```
python3 -I fair.py     # test 2: 3,000 random rikmas (2,791 counted, 136,772 person-months)
python3 -I million.py  # test 3: a million shekels with no income, then Noa joins / Avi leaves
python3 -I stress.py   # test 3-4: the great year, month order, monthly against yearly split
```

`rules.py` holds the four rules:

| Name in code | On the page | What it does |
|---|---|---|
| `apart` | Apart (the chosen rule) | Cover what is missing, the surplus by lifetime value; a surplus never counts as cover |
| `merged` | Everything counts | The same, but everything received counts as cover |
| `equal` | Symmetric | Everyone's total received / total brought is pulled to one ratio |
| `today` | The earlier rule | Each income by lifetime value |

Re-run on 2026-12-24: every number matched the original output.

Not here: the trading-rikma case study (test 5 on the page) and the
20,000-case property check of the formula (test 1). Both ran on files that
stayed on the author's machine (`sim6.py`, `sim13.py`, `cover.mjs`), so their
numbers on the page come from the recorded output, not from a script in this
folder.
