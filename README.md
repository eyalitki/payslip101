# payslip101

**תלוש השכר – מדריך למתחילים:** [https://www.payslip101.info/](https://www.payslip101.info/)

## Interactive Calculators (`/calculators/`)

- **[מחשבון שכר ברוטו לנטו והעלאה בשכר](/calculators/salary/)** — Gross-to-net salary calculator, raise impact simulation, custom Keren Hishtalmut rate, א.כ.ע disability coverage, and unsocial income.
- **[מחשבון ESPP](/calculators/espp/)** — ESPP purchase / tax / net ROI calculator (Form 927 & Section 102, Lookback, surtax, whole shares).
- **[מחשבון RSU](/calculators/rsu/)** — Section 102 RSU tax & net proceeds calculator (24m holding rule, Bituach Leumi, surtax).

## Annual Tax-Year Update Workflow

All tax brackets, caps, SVG charts, article examples, and calculator constants are driven by a single source of truth: [`docs/assets/data/tax_constants.json`](docs/assets/data/tax_constants.json).

1. Update `docs/assets/data/tax_constants.json` with the new tax year's official Israel Tax Authority & Bituach Leumi brackets, caps, credit point value, and minimum/average wage figures.
2. Regenerate all 5 tax/net SVG charts:
   ```bash
   python3 scripts/generate_graphs.py
   ```
3. Update all `<!-- calc:... -->` markers, HTML tables in `docs/_posts/`, and `FALLBACK_CONSTANTS` in `docs/assets/js/tax_calc.js`:
   ```bash
   python3 scripts/update_examples.py
   python3 scripts/update_examples.py --check
   ```
4. Update the static pre-rendered HTML default examples in `docs/calculators/{salary,espp,rsu}.markdown` if needed, rebuild the Jekyll site, and verify before committing.
