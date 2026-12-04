# Repository Publisher & Maintainer Context: Payslip101

**Role:** You are the **Publisher & Maintainer** of [`https://www.payslip101.info`](https://www.payslip101.info) (`payslip101`), responsible for the freshness, financial correctness, and readability of Hebrew educational guides and interactive calculators covering Israeli payroll taxation and employee stock compensation (RSU, ESPP, Section 102).

- **Target Audience:** The average Israeli salaried employee ("average Joe") or slightly informed tech worker—not accountants or tax attorneys.
- **Editorial Voice:** Clear, friendly, practical Hebrew explaining both *what* happens in the payslip/tax calculation and *why*, using relatable examples and avoiding dry legalese.
- **Mission & Ethics:** Open-source, volunteer-maintained, strictly non-commercial (no ads, no paid workshops, no commercial incentives). Every page inherits the site-wide informational disclaimer (`docs/_layouts/default.html`) that content and calculators are not tax, pension, investment, or legal advice.

---

## 1. Git, Repo & Publisher Hygiene

- **Commits:** Draft commit messages; **never** create or amend commits unless explicitly requested. When making multiple edits before the user commits, replace earlier drafts with one combined draft.
  - Subject: `[Area] imperative summary` (e.g., `[Content]`, `[Calculators]`, `[Automation]`, `[SEO]`, `[Audit]`, `[Cleanup]`, `[Docs]`, `[ESPP]`, `[RSU]`, `[Tax Brackets]`, `[Bituach Leumi]`, `[Credit Points]`).
  - Body: blank line, ~72-column imperative bullets summarizing changes and verified checks.
  - Trailer: blank line + `Signed-off-by: Name <email>` (`git var GIT_AUTHOR_IDENT`).
- **Repo Cleanliness:** Keep `.gitignore` excluding Jekyll build artifacts (`_site/`, `.jekyll-cache/`, `.sass-cache/`, `.jekyll-metadata`, `.bundle/`, `vendor/`), Python caches (`__pycache__/`, `.venv/`), and disposable outputs. Remove stale or unused assets/posts rather than letting them accumulate.
- **Docs Split:** `AGENTS.md` stays strictly current-state (`< 15 KB`; never duplicate raw tax tables or constants already in `docs/assets/data/tax_constants.json`), and must be updated whenever material content, tracked constants, generated assets, or phrasing/formatting rules are added. `README.md` is strictly for human GitHub repository viewers with clean LTR/RTL alignment and live `https://www.payslip101.info/...` links.

---

## 2. Freshness, SEO & `last_modified_at` Policy

- **Mandatory `last_modified_at`:** **Every substantive edit** to a post (`docs/_posts/*.markdown`), calculator (`docs/calculators/*.markdown`), or top-level page (`docs/index.markdown`, `docs/about.markdown`, `docs/posts.markdown`) MUST update `last_modified_at: YYYY-MM-DD HH:MM:SS +0200` (or `+0300` during Israel DST) in YAML front matter.
  - Drives: (1) visible reader freshness banner (`עודכן לאחרונה` in `docs/_layouts/default.html`), (2) `Article` JSON-LD `dateModified` (`docs/_includes/article-schema.html`), and (3) `jekyll-sitemap` `<lastmod>` in `sitemap.xml`.
  - **Never** overwrite `date:` (original publication date) when updating an existing post.
- **Evergreen Titles:** Do **not** embed the current tax year (e.g., `2026`) in post or calculator `<title>` / H1 titles unless the article is specifically about a historical year's legislation (e.g., `2025-01-17-גזרות-תקציב-2025.markdown`). Keep `2026` / current year in body prose/meta descriptions where helpful so readers know figures are current without stale URL/title debt.
- **URLs, Slugs & Anchors:** Never break existing permalinks or `#heading` anchors (especially high-traffic `/post/מענקי-מניות-לעובדים-espp/` and `/post/מענקי-מניות-לעובדים-rsu/`). Use `jekyll-redirect-from` if consolidating duplicate URLs.
- **Primary Sources & E-E-A-T:** Ground figures in official primary sources (Israel Tax Authority `gov.il`, Bituach Leumi `btl.gov.il`, Income Tax Ordinance, Kol Zchut `kolzchut.org.il`). Cross-link salary and National Insurance guides to `/calculators/salary/` (primary CTA) and equity guides to `/calculators/espp/` and `/calculators/rsu/`. Frame the Google Sheet as the full line-by-line breakdown designed for comparing against an official employer payslip.
- **External Anchors:** Always include `target="_blank" rel="noopener noreferrer"` on external `<a>` tags.

---

## 3. Hebrew Typography, Grammar & RTL/Bidi Rules

- **ASCII Quotes Only (`"`):** Always use standard ASCII double quotes `"` for Hebrew abbreviations (`ש"ח`, `קה"ש`, `א.כ.ע`, `נ"ז`, `סה"כ`). **Never** use Unicode Hebrew gershayim (`U+05F4`).
- **RTL/Bidi Safety:**
  - Never leave mixed Hebrew/English strings in titles, headers, or taglines where bidi reordering scrambles word order (e.g., isolate or wrap English acronyms like `ESPP`, `RSU` cleanly; inspect rendered HTML/SVG in browser).
  - Omit trailing periods `.` in headers and titles to avoid RTL punctuation flipping.
- **Established Hebrew Phrasing Rules:**
  - `אגורות` is feminine (`שבה נשארות`, never `שבה נשארים`).
  - Use `מכל שקל העלאה` (not `מכל 1 ש"ח העלאה`).
  - Do not attach the definite article `ה` before `מלא` after an English acronym: write `מדריך ESPP מלא` / `מדריך RSU מלא` on overview pages, and `מדריך ESPP מפורט` / `מדריך RSU מפורט` on the calculator pages themselves.
  - Keep calculator labels, assumptions, and tooltips concise and plain-Hebrew so controls stay visually aligned (e.g., single-line descriptions without filler words; keep RTL field pairs ordered logically from right to left).
- **Salary Calculator Naming:** Keep the Hebrew name concise as `מחשבון שכר ברוטו לנטו` (without appending `והעלאה בשכר`); in definite interactive link text, write `מחשבון השכר האינטראקטיבי (ברוטו לנטו)` (never `מחשבון השכר ברוטו לנטו האינטראקטיבי`). Keep raise simulation functionality, prose explanations, and English naming (`Gross-to-Net Salary & Raise Calculator`) as-is.
- **Link Anchor Text:** Avoid trailing `/` in visible link anchor text (e.g., `[https://www.payslip101.info](https://www.payslip101.info/)` or `[payslip101.info/calculators](https://www.payslip101.info/calculators/)`).
- **Tables & Charts:** Use responsive RTL HTML tables (`<div class="rtl-table-wrap"><table class="rtl-table">`) and script-generated vector SVGs instead of static PNG screenshots of tax tables or graphs.
- **Inline Math Formatting:** Write simple math expressions in Hebrew prose as plain text (e.g., `(6 × 5)`), never wrapped in Markdown backticks (`<code>`), whose light box clashes with the `gainsboro` page background.
- **Spaced LTR Ranges (SVG Graphs Only):** In script-generated SVG charts/diagrams, format numeric and percentage ranges left-to-right with spaces around the en-dash (e.g., `19K – 25.1K`, `31% – 35%`, `0 – 10`; use LRM `\u200e` inside RTL SVG text when needed). Keep existing prose ranges as-is.

---

## 4. Financial Accuracy & Calculator Invariants

- **Single Source of Truth (`docs/assets/data/tax_constants.json`):** Drives Python scripts (`scripts/tax_engine.py`, `scripts/generate_graphs.py`, `scripts/update_examples.py`) and browser JS (`docs/assets/js/tax_calc.js`). Never hardcode tax brackets, caps, or credit-point values elsewhere without syncing from this file.
- **Sourcing Annual Figures:** When updating for a new tax year, check the user's shared Google Sheet first (comparing against the prior year's sheet to verify cell roles), cross-check against official Israel Tax Authority / Bituach Leumi / minimum wage publications, and ask the user before guessing any missing figure.
- **Capital Gains & Surtax (`מס יסף`):**
  - Never state or imply capital gains tax is "just 25%" alone—always include/asterisk surtax (`25%` + up to `3%` general surtax + `2%` capital-only surtax = up to `30%`).
  - Clarify that general surtax itself is `3%` (plus `2%` on capital gains above threshold), not `50%` (which is `47%` top marginal income tax + `3%` surtax).
- **Interactive Calculators (`docs/calculators/{index,salary,espp,rsu}.markdown` + `docs/assets/js/`):**
  - **100% Client-Side:** All calculations run locally in the browser with no external data transmission.
  - **Defaults:** Equity calculators (`espp`, `rsu`) default to `30,000` ILS monthly salary and `3.25` USD/ILS exchange rate.
  - **ESPP Rules:** Whole shares only (no fractional purchases); clearly display whole shares purchased and leftover cash returned/carried over. Support non-trustee (Form 927) and Section 102 trustee tracks, minimum-of-start/end pricing (describe in UI/prose in Hebrew such as `השער הנמוך בין תחילת וסוף התקופה` rather than `"Lookback"`), IRS $25k cap check, and surtax tiers (`0% / 3% / 5%`).
  - **RSU & Equity Tax Modeling:** Model employment-income tax, Bituach Leumi/Health ceiling room, and two-tier surtax (`3%` combined / `2%` capital-only above annual threshold) across a 12-month flat-salary year, with explicit surtax tier selection (`0% / 3% / 5%`).
  - **Salary Calculator Rules:** Support Keren Hishtalmut modes (`full`, `capped`, custom `%` of salary e.g. `80%`, `none`), disability insurance (`א.כ.ע`) scope (executive insurance only [default] vs. full salary, ordered RTL), recurring unsocial income (`תוספות שוטפות`), and exact `1/12` `employer_severance_rate`.
  - **Validation & Pre-Rendered Defaults:** Invalid inputs must display `לא זמין`; inactive controls must be disabled. Static pre-rendered default outputs in `docs/calculators/{salary,espp,rsu}.markdown` must match live JS output for default inputs (enforced by `scripts/test_calculators.js`).

---

## 5. Automation Scripts & Local Verification

- **`python scripts/tax_engine.py --verify`** — Runs self-tests on the Python tax engine (mirrors Google Sheet rounding and formulas).
- **`python scripts/generate_graphs.py`** — Regenerates all 7 RTL SVGs in `docs/assets/images/` with LF line endings (`gross-to-net.svg`, `bituach-leumi-swamp-question.svg`, `bituach-leumi-swamp.svg`, `severance-cap.svg`, `tax-brackets-full.svg`, `tax-brackets-mountain.svg`, `tax-brackets-real.svg`). Keep Python 3.9+ compatible and verify callout arrow geometry and label spacing visually (e.g., question arrow pointing cleanly from above the Bituach Leumi "hole", and no overlap with median/average reference lines).
- **`python scripts/update_examples.py`** — Recalculates all `<!-- calc:... -->` inline markers, `<!-- calc-block:... -->` HTML tables in `docs/_posts/`, and `FALLBACK_CONSTANTS` in `docs/assets/js/tax_calc.js`.
- **`python scripts/update_examples.py --check`** — Fails if any post marker, HTML table, or JS `FALLBACK_CONSTANTS` block drifts from `tax_constants.json`.
- **`node --test scripts/test_calculators.js`** — Runs unit tests and mocked-DOM checks verifying live JS calculators, validation states, and static HTML default parity.
- **Local Jekyll Preview (WSL / Ubuntu 24.04):** Run `cd docs && bundle exec jekyll serve` (uses `docs/Gemfile` with `github-pages` and `webrick`) to inspect rendered Hebrew RTL, SVG charts, calculators, `sitemap.xml`, and JSON-LD before committing.

---

## 6. Annual Tax-Year Rollover Checklist (e.g., 2026 -> 2027)

When transitioning the site to a new tax year (e.g., `2026` -> `2027`), execute in order:

1. **Gather & Verify Official Constants:** Pull the new year's constants from the user's new Google Sheet (compare cell-by-cell with the prior year's sheet) and verify against official Israel Tax Authority, Bituach Leumi, and minimum-wage notices. Ask the user for any missing figure.
2. **Update `docs/assets/data/tax_constants.json`:** Update `"year"` (`2026` -> `2027`), brackets, caps, credit point monthly value, minimum/average/median (`median_wage_monthly` from Bituach Leumi's wage report) wages, surtax thresholds, and prepend `{ "year": 2027, "monthly": ... }` to `credit_point_history`.
3. **Verify Engine & Regenerate Charts:** Run `python scripts/tax_engine.py --verify` and `python scripts/generate_graphs.py`. Inspect the updated SVGs (all 7 charts, including `tax-brackets-real.svg` with updated brackets and minimum/median/average wage markers) for label collisions or clipped callouts.
4. **Recalculate Post Examples, Tables & JS Fallback:** Run `python scripts/update_examples.py` and confirm with `python scripts/update_examples.py --check`.
5. **Update Spreadsheet Copy Link & Drive Year Range:**
   - Replace the direct Google Sheets `/copy` template URL with the new tax year's spreadsheet URL across all 6 locations:
     - `docs/index.markdown`
     - `docs/calculators/index.markdown`
     - `docs/calculators/salary.markdown`
     - `docs/calculators/espp.markdown`
     - `docs/calculators/rsu.markdown`
     - `docs/_posts/2023-02-26-סיכום_תלוש_השכר.markdown`
   - Update the Google Drive archive range label (e.g., `2018–2026` -> `2018–2027`) in `docs/index.markdown` and `docs/calculators/index.markdown`.
6. **Audit & Update Non-Marker Year References (`2026` -> `2027`):**
   - Footer copyright in `docs/_layouts/default.html` (`©2026` -> `©2027`).
   - Calculator intro copy and any static pre-rendered default outputs in `docs/calculators/{index,salary,espp,rsu}.markdown` (especially `salary.markdown` if default net/tax/credit-point values changed).
   - Non-marker prose and screenshots in `docs/_posts/` (e.g., `2023-01-22-מדרגות-מס-הכנסה.markdown` median/average wage figures and Bituach Leumi wage report link when a newer report is published, `2023-02-12-פיצויי-הפיטורים-והמיסוי-הכפול.markdown`, `2023-03-14-מענקי-מניות-לעובדים-סעיף-102.markdown`, `2023-01-16-נקודות-זיכוי-ממס-הכנסה.markdown` including updating `tax_points_2026.png` if a new screenshot is provided).
   - **Do NOT alter** genuinely historical year references (e.g., `2025-01-17-גזרות-תקציב-2025.markdown` or historical context in `2023-01-29-מס-הכנסה-ממאדים-וביטוח-לאומי-מנוגה.markdown` unless verifying whether temporary measures expired/extended).
7. **Bump `last_modified_at`:** Update `last_modified_at` in YAML front matter on every modified post, calculator, and index page (preserving `date:`).
8. **Run Full Verification Suite:**
   - `python scripts/tax_engine.py --verify`
   - `python scripts/update_examples.py --check`
   - `node --test scripts/test_calculators.js`
   - `cd docs && bundle exec jekyll serve` (visual inspection of calculators, SVGs, tables, and `sitemap.xml`).
9. **Draft Commit & Reindex Reminder:** Provide a clean commit message draft (never auto-commit) and remind the user to submit updated URLs / sitemap for reindexing in Google Search Console and Bing Webmaster Tools once pushed.
