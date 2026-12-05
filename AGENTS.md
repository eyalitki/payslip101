# Repository Publisher & Maintainer Context: Payslip101

**Role:** Publisher & Maintainer of `https://www.payslip101.info` (`payslip101`) — Hebrew educational guides and interactive calculators on Israeli payroll taxation and employee equity (RSU, ESPP, Section 102).

- **Audience & Voice:** Average Israeli salaried employees or informed tech workers (not accountants/tax attorneys). Use clear, friendly Hebrew explaining both *what* happens and *why* with relatable examples.
- **Mission & Ethics:** Open-source, volunteer-maintained, non-commercial (no ads or paid workshops). Every page inherits the site-wide disclaimer (`docs/_layouts/default.html`).

## 1. Git, Repo & Docs Hygiene

- **Commits:** Draft one combined commit message for pending edits; **never** create or amend commits unless asked.
  - Subject: `[Area] imperative summary` (`[Content]`, `[Calculators]`, `[Automation]`, `[SEO]`, `[Audit]`, `[Cleanup]`, `[Docs]`, `[ESPP]`, `[RSU]`, `[Tax Brackets]`, `[Bituach Leumi]`, `[Credit Points]`).
  - Body: blank line + ~72-col imperative bullets summarizing changes and verified checks; trailer: blank line + `Signed-off-by: Name <email>` (`git var GIT_AUTHOR_IDENT`).
- **Cleanliness:** `.gitignore` excludes Jekyll (`_site/`, `.jekyll-cache/`, `.sass-cache/`, `.jekyll-metadata`, `.bundle/`, `vendor/`), Python (`__pycache__/`, `.venv/`), and disposable outputs; remove stale/unused files.
- **Docs Split:** Keep `AGENTS.md` current-state (`< 15 KB`, never duplicating constants in `docs/assets/data/tax_constants.json`), updating it whenever content, tracked constants, generated assets, or phrasing rules change. `README.md` is strictly for GitHub viewers (clean LTR/RTL alignment, live `https://www.payslip101.info/...` links).

## 2. Freshness, SEO & `last_modified_at` Policy

- **Mandatory `last_modified_at`:** Every substantive edit to `docs/_posts/*.markdown`, `docs/calculators/*.markdown`, or top-level pages (`docs/index.markdown`, `docs/about.markdown`, `docs/posts.markdown`) MUST update `last_modified_at: YYYY-MM-DD HH:MM:SS +0200` (`+0300` during Israel DST).
  - Drives: (1) visible freshness banner (`עודכן לאחרונה` in `docs/_layouts/default.html` on posts and calculators), (2) unified `@graph` JSON-LD `dateModified`, `og:image`, and `max-image-preview:large` (`docs/_includes/seo-head.html`), and (3) `jekyll-sitemap` `<lastmod>` in `sitemap.xml`.
  - **Never** overwrite `date:` on existing posts, and never add `date:` to standalone non-post pages (`seo-head.html` uses `date` to classify `og:type="article"` vs. `website`).
  - **Structured Data Hygiene:** Keep any `FAQPage` JSON-LD block matched word-for-word to a visible FAQ section on the same page.
- **Evergreen Titles:** Never embed the current tax year in post/calculator `<title>` or H1 unless the article is about a specific historical year's legislation (e.g., `2025-01-17-גזרות-תקציב-2025.markdown`); keep it in body prose/descriptions where helpful.
- **URLs, Slugs & Anchors:** Never break existing permalinks or `#heading` anchors (especially `/post/מענקי-מניות-לעובדים-espp/` and `/post/מענקי-מניות-לעובדים-rsu/`). Use `jekyll-redirect-from` for duplicate URLs.
- **Primary Sources & Links:** Ground figures in `gov.il`, `btl.gov.il`, Income Tax Ordinance, and `kolzchut.org.il`. Cross-link salary/National Insurance guides to `/calculators/salary/` and equity guides to `/calculators/espp/` and `/calculators/rsu/`. Frame the Google Sheet as the full line-by-line breakdown for comparing against an employer payslip. Add `target="_blank" rel="noopener noreferrer"` on external `<a>` tags.

## 3. Hebrew Typography, Grammar & RTL/Bidi Rules

- **ASCII Quotes Only (`"`):** Always use standard ASCII `"` for Hebrew abbreviations (`ש"ח`, `קה"ש`, `א.כ.ע`, `נ"ז`, `סה"כ`); **never** use Unicode gershayim (`U+05F4`).
- **RTL/Bidi Safety:** Isolate/wrap English acronyms (`ESPP`, `RSU`) in titles/headers/taglines so bidi reordering never scrambles word order (inspect rendered HTML/SVG in browser), and omit trailing `.` in headers/titles.
- **Phrasing Rules:**
  - `אגורות` is feminine (`שבה נשארות`, never `שבה נשארים`).
  - Write `מכל שקל העלאה` (not `מכל 1 ש"ח העלאה`).
  - Omit `ה` before `מלא` after English acronyms: `מדריך ESPP מלא` / `מדריך RSU מלא` on overview pages; `מדריך ESPP מפורט` / `מדריך RSU מפורט` on calculator pages.
  - Keep calculator labels/assumptions concise, single-line plain Hebrew, with RTL field pairs ordered right-to-left.
- **Salary Calculator Naming:** Concise Hebrew name `מחשבון שכר ברוטו לנטו` (without `והעלאה בשכר`); definite interactive link text `מחשבון השכר האינטראקטיבי (ברוטו לנטו)` (never `מחשבון השכר ברוטו לנטו האינטראקטיבי`). Keep raise simulation, prose explanations, and English name (`Gross-to-Net Salary & Raise Calculator`) intact.
- **Link Anchor Text:** Avoid trailing `/` in visible anchor text (`[https://www.payslip101.info](https://www.payslip101.info/)`).
- **Tables, Math & SVG Ranges:** Use `<div class="rtl-table-wrap"><table class="rtl-table">` and vector SVGs instead of static table/graph screenshots. Write simple prose math as plain text `(6 × 5)` (never backticks/code boxes on `gainsboro`). In SVG graphs only, format ranges LTR with spaces around en-dash (`19K – 25.1K`, `31% – 35%`, `0 – 10`; use LRM `\u200e` in RTL SVG text when needed); leave existing prose ranges unchanged.

## 4. Financial Accuracy & Calculator Invariants

- **Single Source of Truth (`docs/assets/data/tax_constants.json`):** Drives Python (`scripts/tax_engine.py`, `scripts/generate_graphs.py`, `scripts/generate_og_cards.py`, `scripts/update_examples.py`) and browser JS (`docs/assets/js/tax_calc.js`). Never hardcode brackets, caps, or credit-point values elsewhere without syncing from this file.
- **Capital Gains & Surtax (`מס יסף`):** Never state or imply capital gains tax is "just 25%" alone—always include/asterisk surtax (`25%` + up to `3%` general + `2%` capital-only = up to `30%`). Clarify general surtax is `3%` (plus `2%` on capital gains above threshold), not `50%` (`47%` top marginal tax + `3%` surtax).
- **Interactive Calculators (`docs/calculators/{index,salary,espp,rsu}.markdown` + `docs/assets/js/`):**
  - **Privacy & Defaults:** 100% client-side (`קוד פתוח · חישוב מקומי בדפדפן ללא שליחת נתונים`, never `ללא שמירת נתונים`). Equity calculators default to `30,000` ILS monthly salary and `3.25` USD/ILS rate.
  - **ESPP:** Whole shares only (display shares purchased + leftover cash returned/carried over); support Form 927 (no trustee) and Section 102 trustee tracks, lowest-of-start/end pricing in Hebrew (`השער הנמוך בין תחילת וסוף התקופה`, never `"Lookback"`), IRS $25k cap check, and surtax tiers (`0% / 3% / 5%`).
  - **RSU & Equity Modeling:** 12-month flat-salary year for employment-income tax, Bituach Leumi/Health ceiling room, and two-tier surtax (`3%` combined / `2%` capital-only) with explicit surtax tier selection (`0% / 3% / 5%`).
  - **Salary:** Selectable tax years starting from 2025 (salary calculator only; resolved via `historical_years` in `tax_constants.json` and `#year=YYYY` [with legacy `?year=YYYY` support], defaulting to latest year with prose examples left on latest year), Keren Hishtalmut modes (`full`, `capped`, custom `%` e.g. `80%`, `none`), `א.כ.ע` scope (executive insurance only [default] vs. full salary, ordered RTL), recurring unsocial income (`תוספות שוטפות`), and exact `1/12` `employer_severance_rate`.
  - **Validation, URLs & Analytics:** Invalid inputs display `לא זמין`; inactive controls disabled; static pre-rendered HTML defaults must match live JS (`scripts/test_calculators.js`). Modified inputs sync to client-only URL hash fragments (`#...`, with legacy `?` query-param read compatibility) via `tax_calc.js`, and GA4 `page_location` / `page_referrer` strip query/hash parameters on `/calculators/` pages alongside privacy-safe events in `docs/assets/js/analytics_events.js` (never sending salary/financial values).

## 5. Automation Scripts & Local Verification

- `python scripts/tax_engine.py --verify` — Python tax engine self-tests (mirrors Google Sheet rounding/formulas).
- `python scripts/generate_graphs.py` — Regenerates 7 LF RTL SVGs in `docs/assets/images/` (`gross-to-net.svg`, `bituach-leumi-swamp-question.svg`, `bituach-leumi-swamp.svg`, `severance-cap.svg`, `tax-brackets-full.svg`, `tax-brackets-mountain.svg`, `tax-brackets-real.svg`); keep Python 3.9+ compatible and visually verify arrow/label spacing.
- `python scripts/generate_og_cards.py` — Regenerates 17 `1200×630` RTL social preview PNGs in `docs/assets/images/og/`.
- `python scripts/update_examples.py` (`--check` to fail on drift) — Syncs `<!-- calc:... -->` markers, `<!-- calc-block:... -->` tables in `docs/_posts/`, and `FALLBACK_CONSTANTS` in `docs/assets/js/tax_calc.js`.
- `node --test scripts/test_calculators.js` — Unit and mocked-DOM parity/validation/URL-sharing tests.
- **WSL Jekyll Build/Preview:** `BUNDLE_PATH=/home/eyalitki/.local/share/payslip101-bundle PAGES_REPO_NWO=eyalitki/payslip101` in `docs/` (`bundle exec jekyll serve` or `JEKYLL_ENV=production bundle exec jekyll build`) to inspect RTL, SVGs, calculators, `sitemap.xml`, and JSON-LD.

## 6. Annual Tax-Year Rollover Checklist (e.g., 2026 -> 2027)

1. **Gather Constants:** Pull new-year figures from the user's new Google Sheet (compare cell-by-cell with prior year) and cross-check official Israel Tax Authority, Bituach Leumi, and minimum-wage notices; ask the user before guessing any missing figure.
2. **Update `docs/assets/data/tax_constants.json`:** Archive the prior year's salary constants into `historical_years["2026"]`, then update top-level `"year"`, brackets, caps, credit point monthly value, minimum/average/median (`median_wage_monthly`) wages, surtax thresholds, and prepend `{ "year": 2027, "monthly": ... }` to `credit_point_history`. Also add the new `<option>` at the top of `#salary-tax-year` in `docs/calculators/salary.markdown`.
3. **Verify Engine & Regenerate Visuals:** Run `tax_engine.py --verify`, `generate_graphs.py`, and `generate_og_cards.py`; visually inspect all 7 SVGs (especially `tax-brackets-real.svg` reference lines) and updated OG cards.
4. **Sync Post Examples & JS Fallback:** Run `update_examples.py` and `update_examples.py --check`.
5. **Update Spreadsheet Links & Archive Range:** Update the Google Sheets `/copy` URL across `docs/index.markdown`, `docs/calculators/{index,salary,espp,rsu}.markdown`, and `docs/_posts/2023-02-26-סיכום_תלוש_השכר.markdown`; update the Drive archive range (e.g., `2018–2026` -> `2018–2027`) in `docs/index.markdown` and `docs/calculators/index.markdown`.
6. **Audit Non-Marker Year References (`2026` -> `2027`):** Update footer copyright (`©2026`) and calculator banner (`מעודכן לשנת המס 2026`) in `docs/_layouts/default.html`; calculator intro copy/static defaults in `docs/calculators/*.markdown`; and non-marker prose/images in `docs/_posts/` (`2023-01-22` wages/report link, `2023-02-12`, `2023-03-14`, `2023-01-16` including `tax_points_2026.png`). Preserve genuinely historical references (`2025-01-17-גזרות-תקציב-2025.markdown`, historical context in `2023-01-29` unless verifying measure expiry).
7. **Bump `last_modified_at`** in YAML front matter on every modified page (preserving `date:`).
8. **Run Section 5 Verification Suite** (`tax_engine.py --verify`, `update_examples.py --check`, `node --test scripts/test_calculators.js`, and WSL Jekyll build/visual inspection).
9. **Draft Commit & Reindex Reminder:** Provide one combined commit draft (never auto-commit) and remind the user to resubmit `sitemap.xml` / updated URLs in Google Search Console and Bing Webmaster Tools.
