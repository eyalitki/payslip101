# payslip101

Open-source Hebrew guides and interactive browser calculators explaining Israeli payslips, income tax, Bituach Leumi, pension/severance, Keren Hishtalmut, and employee equity compensation (Section 102, RSU, ESPP).

- **Live Site:** [https://www.payslip101.info](https://www.payslip101.info/)
- **Telegram Channel:** [https://t.me/payslip101](https://t.me/payslip101)
- **License:** [MIT](LICENSE)

<div dir="rtl">

## סקירה כללית בעברית

**תלוש השכר – מדריך למתחילים:** [https://www.payslip101.info](https://www.payslip101.info/)

האתר מציג הסברים בגובה העיניים על סעיפי תלוש השכר והמיסוי בישראל, לצד מחשבונים אינטראקטיביים שרצים מקומית בדפדפן וגיליונות Google Sheets פתוחים לבדיקה והשוואה מול התלוש הרשמי:

- **[מחשבון שכר ברוטו לנטו](https://www.payslip101.info/calculators/salary/)** – חישוב מס הכנסה, נקודות זיכוי, ביטוח לאומי, ביטוח בריאות, פנסיה, קרן השתלמות, אובדן כושר עבודה, תוספות שוטפות ומשמעות נטו של כל העלאה בשכר.
- **[מחשבון ESPP ומחשבון מס ESPP](https://www.payslip101.info/calculators/espp/)** – חישוב מניות שנרכשות, טופס 927 וסעיף 102, מכירה באותו  יום (Same-Day-Sale) או מכירה מאוחרת (24+ חודשים), חישוב ביטוח לאומי, מס הכנסה ומס יסף.
- **[מחשבון RSU ומחשבון מס RSU](https://www.payslip101.info/calculators/rsu/)** – חישוב מס פירותי ומס רווח הון לפי סעיף 102 (לפני ואחרי 24 חודשים), ביטוח לאומי ומס יסף.
- **[גיליונות חישוב השכר (Google Sheets – 2018–2026)](https://drive.google.com/drive/folders/1JZmJg2pkD97mQ_fJOBcbuyMOiO_fFsCr?usp=sharing)** – להשוואה מפורטת שורה-אחר-שורה מול התלוש מהמעסיק.

</div>

---

## Interactive Calculators

Live on [payslip101.info/calculators](https://www.payslip101.info/calculators/) (100% client-side, zero server tracking):

- **[Gross-to-Net Salary & Raise Calculator](https://www.payslip101.info/calculators/salary/)** — Income tax, credit points, Bituach Leumi & Health, pension & severance caps, custom Keren Hishtalmut rate, disability insurance scope, unsocial income, and marginal net per raise.
- **[ESPP Tax & Net Profit Calculator](https://www.payslip101.info/calculators/espp/)** — Whole-share purchase rounding, Form 927 vs. Section 102 tracks, Lookback pricing, IRS $25k cap check, Bituach Leumi, and surtax tiers.
- **[RSU Tax & Net Proceeds Calculator](https://www.payslip101.info/calculators/rsu/)** — Section 102 24-month holding rule vs. early/disqualifying sale, Bituach Leumi ceiling room, and two-tier surtax.

## Repository Structure

- `docs/` — Jekyll site source published to GitHub Pages (`_posts/`, `calculators/`, `_layouts/`, `_includes/`, `assets/`).
- `docs/assets/data/tax_constants.json` — Single source of truth for annual Israeli tax brackets, caps, credit point value, and wage thresholds.
- `scripts/` — Automation and verification scripts (`tax_engine.py`, `generate_graphs.py`, `update_examples.py`, `test_calculators.js`).

## Annual Tax-Year Update & Verification

1. Update [`docs/assets/data/tax_constants.json`](docs/assets/data/tax_constants.json) with the verified tax year constants.
2. Regenerate all 5 progressive SVG charts:
   ```bash
   python3 scripts/generate_graphs.py
   ```
3. Recalculate `<!-- calc:... -->` markers, HTML tables in `docs/_posts/`, and `FALLBACK_CONSTANTS` in `docs/assets/js/tax_calc.js`:
   ```bash
   python3 scripts/update_examples.py
   python3 scripts/update_examples.py --check
   ```
4. Verify tax engine and calculator tests:
   ```bash
   python3 scripts/tax_engine.py --verify
   node --test scripts/test_calculators.js
   ```
5. Update spreadsheet copy links, non-marker year references, and `last_modified_at` front matter, then preview locally with Jekyll:
   ```bash
   cd docs && bundle exec jekyll serve
   ```
