#!/usr/bin/env python3
"""Update numeric examples and HTML tax tables across Payslip101 posts from tax_constants.json."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tax_engine import (
    DEFAULT_CONSTANTS_PATH,
    calculate_payslip,
    detect_kinks,
    excel_round,
    load_constants,
    marginal_net_agorot,
    solve_gross_for_net,
)

DEFAULT_POSTS_DIR = Path(__file__).resolve().parent.parent / "docs" / "_posts"
DEFAULT_JS_CALC_PATH = (
    Path(__file__).resolve().parent.parent / "docs" / "assets" / "js" / "tax_calc.js"
)

INLINE_RE = re.compile(r"(<!--\s*calc:([a-zA-Z0-9_]+)\s*-->)(.*?)(<!--\s*/calc\s*-->)", re.S)
BLOCK_RE = re.compile(
    r"(<!--\s*calc-block:([a-zA-Z0-9_]+)\s*-->\n)(.*?)(\n<!--\s*/calc-block\s*-->)",
    re.S,
)
FALLBACK_CONSTANTS_RE = re.compile(r"  var FALLBACK_CONSTANTS = \{.*?\n  \};", re.S)


def fmt_int(n: float) -> str:
    return f"{int(excel_round(n, 0)):,}"


def fmt_dec(n: float, digits: int = 2) -> str:
    return f"{n:,.{digits}f}"


def fmt_trim(n: float) -> str:
    if abs(n - round(n)) < 1e-6:
        return f"{int(round(n)):,}"
    return f"{n:,.2f}"


def build_income_tax_table(c: dict[str, Any]) -> str:
    rows: list[str] = []
    brackets = c["income_tax_brackets"]
    for idx, b in enumerate(brackets):
        lo = 0 if idx == 0 else int(b["min"]) + 1
        hi = b["max"]
        rate_pct = int(round(b["rate"] * 100))
        prior = fmt_trim(b["prior_tax"])
        if idx == 0:
            range_txt = f"עד {int(hi):,}"
            rate_txt = f"<strong>{rate_pct}%</strong>"
        elif hi is not None:
            star = "*" if idx == len(brackets) - 2 else ""
            range_txt = f"{lo:,} – {int(hi):,}{star}"
            rate_txt = f"<strong>{rate_pct}%</strong>"
        else:
            base_top = int(round((b["rate"] - c["surtax_rate"]) * 100))
            surtax_pct = int(round(c["surtax_rate"] * 100))
            range_txt = f"{lo:,} ומעלה*"
            rate_txt = f"<strong>{rate_pct}%</strong> ({base_top}% + {surtax_pct}% מס יסף)"
        rows.append(
            f"      <tr>\n"
            f"        <td>{range_txt}</td>\n"
            f"        <td>{rate_txt}</td>\n"
            f'        <td>{prior} ש"ח</td>\n'
            f"      </tr>"
        )
    return (
        '<div class="rtl-table-wrap">\n'
        '  <table class="rtl-table">\n'
        "    <thead>\n"
        "      <tr>\n"
        '        <th>טווח הכנסה חודשית (ש"ח)</th>\n'
        "        <th>שיעור מס שולי</th>\n"
        "        <th>מס מצטבר ממדרגות קודמות</th>\n"
        "      </tr>\n"
        "    </thead>\n"
        "    <tbody>\n"
        + "\n".join(rows)
        + "\n    </tbody>\n"
        "  </table>\n"
        "</div>"
    )


def build_bituach_leumi_table(c: dict[str, Any]) -> str:
    b0, b1, b2 = c["bituach_leumi_brackets"]
    t1_max = int(b0["max"])
    t2_min = t1_max + 1
    t2_max = int(b1["max"])
    t3_min = t2_max + 1
    avg_bl = int(c["avg_wage_bituach_leumi"])

    bl0, h0 = b0["bl_rate"] * 100, b0["health_rate"] * 100
    tot0 = bl0 + h0
    bl1, h1 = b1["bl_rate"] * 100, b1["health_rate"] * 100
    tot1 = bl1 + h1
    max_ded = int(excel_round(b2["bl_prior"], 0) + excel_round(b2["health_prior"], 0))

    return (
        '<div class="rtl-table-wrap">\n'
        '  <table class="rtl-table">\n'
        "    <thead>\n"
        "      <tr>\n"
        '        <th>טווח שכר חודשי (ש"ח)</th>\n'
        "        <th>דמי ביטוח לאומי (עובד)</th>\n"
        "        <th>דמי ביטוח בריאות (עובד)</th>\n"
        '        <th>סה"כ ניכוי מהשכר</th>\n'
        "      </tr>\n"
        "    </thead>\n"
        "    <tbody>\n"
        "      <tr>\n"
        f'        <td>עד {t1_max:,} (60% מהשכר הממוצע לביטוח לאומי: {avg_bl:,} ש"ח)</td>\n'
        f"        <td>{bl0:.2f}%</td>\n"
        f"        <td>{h0:.2f}%</td>\n"
        f"        <td><strong>{tot0:.2f}%</strong></td>\n"
        "      </tr>\n"
        "      <tr>\n"
        f"        <td>{t2_min:,} – {t2_max:,} (עד תקרת ההכנסה המרבית)</td>\n"
        f"        <td>{bl1:.2f}%</td>\n"
        f"        <td>{h1:.2f}%</td>\n"
        f"        <td><strong>{tot1:.2f}%</strong></td>\n"
        "      </tr>\n"
        "      <tr>\n"
        f"        <td>{t3_min:,} ומעלה (מעל התקרה)</td>\n"
        "        <td>0%</td>\n"
        "        <td>0%</td>\n"
        f'        <td><strong>0%</strong> (תקרת ניכוי חודשית: {max_ded:,} ש"ח)</td>\n'
        "      </tr>\n"
        "    </tbody>\n"
        "  </table>\n"
        "</div>"
    )


def build_credit_point_history_table(c: dict[str, Any]) -> str:
    rows: list[str] = []
    for idx, entry in enumerate(c["credit_point_history"]):
        yr = entry["year"]
        mo = entry["monthly"]
        an = mo * 12
        if idx == 0:
            rows.append(
                f"      <tr>\n"
                f"        <td><strong>{yr}</strong></td>\n"
                f'        <td><strong>{mo:,} ש"ח</strong></td>\n'
                f'        <td><strong>{an:,} ש"ח</strong></td>\n'
                f"      </tr>"
            )
        else:
            rows.append(
                f"      <tr>\n"
                f"        <td>{yr}</td>\n"
                f'        <td>{mo:,} ש"ח</td>\n'
                f'        <td>{an:,} ש"ח</td>\n'
                f"      </tr>"
            )
    return (
        '<div class="rtl-table-wrap">\n'
        '  <table class="rtl-table">\n'
        "    <thead>\n"
        "      <tr>\n"
        "        <th>שנת מס</th>\n"
        "        <th>שווי חודשי לנקודת זיכוי</th>\n"
        "        <th>שווי שנתי לנקודת זיכוי</th>\n"
        "      </tr>\n"
        "    </thead>\n"
        "    <tbody>\n"
        + "\n".join(rows)
        + "\n    </tbody>\n"
        "  </table>\n"
        "</div>"
    )


def compute_replacements(c: dict[str, Any]) -> tuple[dict[str, str], dict[str, str]]:
    """Compute all inline and block replacement strings from tax constants."""
    kinks = detect_kinks(c, credit_points=2.25, full_kh=True)
    cp = c["credit_point_monthly"]
    min_w = c["minimum_wage_monthly"]
    min_tax_10 = excel_round(min_w * c["income_tax_brackets"][0]["rate"], 2)
    min_tax_after_cp = excel_round(min_tax_10 - 2.25 * cp, 2)
    min_pens_credit = excel_round(
        min_w * c["employee_pension_rate"] * c["pension_credit_rate"], 2
    )

    pay_30k = calculate_payslip(30000.0, c, credit_points=3.25, full_kh=True, round_taxes=True)
    pay_20k = calculate_payslip(20000.0, c, credit_points=2.75, full_kh=True, round_taxes=False)
    pay_veteran_10k = calculate_payslip(10000.0, c, credit_points=2.25 + 0.5 + 2, full_kh=True)

    bl_b0, bl_b1, bl_b2 = c["bituach_leumi_brackets"]
    bl_max_ded = int(excel_round(bl_b2["bl_prior"], 0) + excel_round(bl_b2["health_prior"], 0))
    swamp_mid = (kinks["it_bracket_5"] + kinks["bl_ceiling"]) / 2.0
    swamp_agorot = marginal_net_agorot(swamp_mid, c, credit_points=2.25, full_kh=True)
    swamp_width = kinks["bl_ceiling"] - kinks["it_bracket_5"]

    pens_er_max_dep = c["pension_employer_tax_cap_salary"] * c["pension_employer_max_rate_for_cap"]
    pens_ex_sal = int(excel_round(c["pension_employer_tax_cap_salary"] + 577, -2))
    if pens_ex_sal <= c["pension_employer_tax_cap_salary"]:
        pens_ex_sal = int(c["pension_employer_tax_cap_salary"]) + 1000
    pens_ex_excess = pens_ex_sal - c["pension_employer_tax_cap_salary"]
    pens_ex_taxable = excel_round(pens_ex_excess * c["pension_employer_max_rate_for_cap"], 2)

    pens_credit_max = excel_round(c["pension_credit_employee_cap"] * c["pension_credit_rate"], 2)

    sev_ex_sal = int(c["severance_monthly_cap"] + 900)
    sev_ex_excess = sev_ex_sal - c["severance_monthly_cap"]
    sev_ex_taxable = excel_round(sev_ex_excess * c["employer_severance_rate"], 2)

    pay_36k = calculate_payslip(36000.0, c, credit_points=2.25, full_kh=True, round_taxes=True)
    espp_ded = 36000.0 * 0.15
    espp_net_with = pay_36k["net"] - espp_ded
    espp_equiv_gross = solve_gross_for_net(espp_net_with, c, credit_points=2.25, full_kh=True)

    inline: dict[str, str] = {
        "year": str(c["year"]),
        "credit_point_monthly": fmt_int(cp),
        "credit_point_annual": fmt_int(cp * 12),
        "credit_225_monthly": fmt_dec(2.25 * cp, 2),
        "credit_275_monthly": fmt_dec(2.75 * cp, 2),
        "min_wage": fmt_dec(min_w, 2),
        "min_wage_tax_10pct": fmt_dec(min_tax_10, 2),
        "min_wage_tax_after_credits": fmt_dec(min_tax_after_cp, 2),
        "min_wage_pension_credit": fmt_dec(min_pens_credit, 2),
        "hightech_30k_income_tax": fmt_int(pay_30k["income_tax"]),
        "veteran_10k_income_tax": fmt_int(pay_veteran_10k["income_tax"]),
        "it_b1_max": fmt_int(c["income_tax_brackets"][0]["max"]),
        "it_b6_min_plus1": fmt_int(c["income_tax_brackets"][5]["min"] + 1),
        "surtax_annual": fmt_int(c["surtax_annual_threshold"]),
        "surtax_monthly": fmt_int(c["surtax_monthly_threshold"]),
        "surtax_effective_gross": fmt_int(kinks["it_bracket_6"]),
        "gross_for_10k_net": fmt_int(solve_gross_for_net(10000, c, credit_points=2.25, full_kh=True)),
        "gross_for_20k_net": fmt_int(solve_gross_for_net(20000, c, credit_points=2.25, full_kh=True)),
        "gross_for_30k_net": fmt_int(solve_gross_for_net(30000, c, credit_points=2.25, full_kh=True)),
        "bl_tier1_cap": fmt_int(bl_b0["max"]),
        "bl_tier2_cap": fmt_int(bl_b1["max"]),
        "bl_avg_wage": fmt_int(c["avg_wage_bituach_leumi"]),
        "bl_tier1_total_pct": f"{(bl_b0['bl_rate'] + bl_b0['health_rate']) * 100:.2f}%",
        "bl_tier2_total_pct": f"{(bl_b1['bl_rate'] + bl_b1['health_rate']) * 100:.2f}%",
        "bl_max_monthly_deduction": fmt_int(bl_max_ded),
        "swamp_marginal_agorot": f"{swamp_agorot:.2f}",
        "swamp_width_gross": fmt_int(excel_round(swamp_width, -2)),
        "pension_salary_cap": fmt_int(c["pension_salary_cap"]),
        "pension_employer_cap": fmt_int(c["pension_employer_tax_cap_salary"]),
        "pension_employer_cap_65pct": fmt_int(excel_round(kinks["pension_employer_tax_cap"], -2)),
        "pension_employer_max_deposit": fmt_int(pens_er_max_dep),
        "pension_example_salary": fmt_int(pens_ex_sal),
        "pension_example_excess": fmt_int(pens_ex_excess),
        "pension_example_taxable": fmt_dec(pens_ex_taxable, 2),
        "pension_credit_cap": fmt_int(c["pension_credit_income_cap"]),
        "pension_credit_employee_cap": fmt_int(c["pension_credit_employee_cap"]),
        "pension_credit_cap_6pct": fmt_int(excel_round(kinks["pension_credit_cap"], -2)),
        "pension_credit_max": fmt_dec(pens_credit_max, 2),
        "avg_wage_income_tax": fmt_int(c["avg_wage_income_tax"]),
        "severance_cap": fmt_int(c["severance_monthly_cap"]),
        "severance_example_salary": fmt_int(sev_ex_sal),
        "severance_example_excess": fmt_int(sev_ex_excess),
        "severance_example_taxable": fmt_int(sev_ex_taxable),
        "kh_cap": fmt_int(c["keren_hishtalmut_cap"]),
        "rounding_20k_tax_raw": fmt_dec(pay_20k["income_tax_raw"], 2),
        "rounding_20k_tax_int": fmt_dec(excel_round(pay_20k["income_tax_raw"], 0), 2),
        "rounding_20k_bl_raw": fmt_dec(pay_20k["bituach_leumi_raw"], 2),
        "rounding_20k_bl_int": fmt_dec(excel_round(pay_20k["bituach_leumi_raw"], 0), 2),
        "rounding_20k_health_raw": fmt_dec(pay_20k["health_tax_raw"], 2),
        "rounding_20k_health_int": fmt_dec(excel_round(pay_20k["health_tax_raw"], 0), 2),
        "espp_36k_net_without": fmt_int(pay_36k["net"]),
        "espp_36k_net_with": fmt_int(espp_net_with),
        "espp_36k_equiv_gross": fmt_int(espp_equiv_gross),
        "espp_36k_equiv_diff": fmt_int(36000 - espp_equiv_gross),
    }

    blocks: dict[str, str] = {
        "income_tax_table": build_income_tax_table(c),
        "bituach_leumi_table": build_bituach_leumi_table(c),
        "credit_point_history_table": build_credit_point_history_table(c),
    }
    return inline, blocks


def process_posts(
    posts_dir: Path,
    inline: dict[str, str],
    blocks: dict[str, str],
    check_only: bool,
) -> tuple[int, list[str]]:
    changed_files: list[str] = []
    total_markers = 0

    for md_path in sorted(posts_dir.glob("*.markdown")):
        orig = md_path.read_text(encoding="utf-8")
        updated = orig

        def repl_inline(m: re.Match[str]) -> str:
            nonlocal total_markers
            key = m.group(2)
            if key not in inline:
                raise KeyError(f"Unknown <!-- calc:{key} --> in {md_path.name}")
            total_markers += 1
            return f"{m.group(1)}{inline[key]}{m.group(4)}"

        def repl_block(m: re.Match[str]) -> str:
            nonlocal total_markers
            key = m.group(2)
            if key not in blocks:
                raise KeyError(f"Unknown <!-- calc-block:{key} --> in {md_path.name}")
            total_markers += 1
            return f"{m.group(1)}{blocks[key]}{m.group(4)}"

        updated = INLINE_RE.sub(repl_inline, updated)
        updated = BLOCK_RE.sub(repl_block, updated)

        if updated != orig:
            changed_files.append(md_path.name)
            if not check_only:
                md_path.write_text(updated, encoding="utf-8")

    return total_markers, changed_files


_JS_SCALAR_KEYS = (
    "year",
    "credit_point_monthly",
    "pension_credit_income_cap",
    "pension_credit_employee_cap",
    "pension_credit_rate",
    "pension_salary_cap",
    "pension_employer_tax_cap_salary",
    "pension_employer_max_rate_for_cap",
    "keren_hishtalmut_cap",
    "severance_monthly_cap",
    "employee_pension_rate",
    "employer_pension_rate",
    "employer_severance_rate",
    "employee_kh_rate",
    "employer_kh_rate",
    "surtax_annual_threshold",
    "surtax_monthly_threshold",
    "surtax_rate",
    "surtax_capital_extra_rate",
    "capital_gains_rate",
)


def _js_val(val: Any, min_decimals: int = 0) -> str:
    if val is None:
        return "null"
    if isinstance(val, int) and min_decimals == 0:
        return str(val)
    if min_decimals > 0:
        s = f"{float(val):.6f}".rstrip("0")
        int_part, _, dec_part = s.partition(".")
        if len(dec_part) < min_decimals:
            dec_part = dec_part.ljust(min_decimals, "0")
        return f"{int_part}.{dec_part}"
    return str(val)


def _build_js_year_lines(c: dict[str, Any], indent: str) -> list[str]:
    lines: list[str] = []
    for key in _JS_SCALAR_KEYS:
        lines.append(f"{indent}{key}: {_js_val(c[key])},")

    lines.append(f"{indent}income_tax_brackets: [")
    it_items = []
    for b in c["income_tax_brackets"]:
        it_items.append(
            f"{indent}  {{ min: {_js_val(b['min'])}, max: {_js_val(b['max'])}, "
            f"rate: {_js_val(b['rate'], 2)}, prior_tax: {_js_val(b['prior_tax'])} }}"
        )
    lines.append(",\n".join(it_items))
    lines.append(f"{indent}],")

    lines.append(f"{indent}bituach_leumi_brackets: [")
    bl_items = []
    for b in c["bituach_leumi_brackets"]:
        bl_items.append(
            f"{indent}  {{ min: {_js_val(b['min'])}, max: {_js_val(b['max'])}, "
            f"bl_rate: {_js_val(b['bl_rate'], 1)}, bl_prior: {_js_val(b['bl_prior'], 1 if b['bl_prior'] == 0 else 0)}, "
            f"health_rate: {_js_val(b['health_rate'], 1)}, health_prior: {_js_val(b['health_prior'], 1 if b['health_prior'] == 0 else 0)} }}"
        )
    lines.append(",\n".join(bl_items))
    lines.append(f"{indent}]")
    return lines


def build_js_fallback_constants(c: dict[str, Any]) -> str:
    lines = ["  var FALLBACK_CONSTANTS = {"]
    lines.extend(_build_js_year_lines(c, "    "))

    historical = c.get("historical_years") or {}
    if historical:
        lines[-1] = lines[-1] + ","
        lines.append("    historical_years: {")
        sorted_years = sorted(historical.keys(), key=lambda y: int(y), reverse=True)
        for idx, yr in enumerate(sorted_years):
            lines.append(f'      "{yr}": {{')
            lines.extend(_build_js_year_lines(historical[yr], "        "))
            closing = "      }," if idx < len(sorted_years) - 1 else "      }"
            lines.append(closing)
        lines.append("    }")

    lines.append("  };")
    return "\n".join(lines)


def sync_js_fallback_constants(c: dict[str, Any], js_path: Path, check_only: bool) -> bool:
    if not js_path.exists():
        return False
    orig = js_path.read_text(encoding="utf-8")
    if not FALLBACK_CONSTANTS_RE.search(orig):
        raise RuntimeError(f"Could not find FALLBACK_CONSTANTS block in {js_path}")
    block = build_js_fallback_constants(c)
    updated = FALLBACK_CONSTANTS_RE.sub(lambda _m: block, orig, count=1)
    if updated != orig:
        if not check_only:
            js_path.write_bytes(updated.replace("\r\n", "\n").encode("utf-8"))
        return True
    return False


def main() -> None:
    parser = argparse.ArgumentParser(description="Update numeric examples and tables in posts")
    parser.add_argument("--constants", type=Path, default=DEFAULT_CONSTANTS_PATH)
    parser.add_argument("--posts-dir", type=Path, default=DEFAULT_POSTS_DIR)
    parser.add_argument("--js-calc", type=Path, default=DEFAULT_JS_CALC_PATH)
    parser.add_argument(
        "--check",
        action="store_true",
        help="Dry-run mode: exit with code 1 if any post or JS fallback constant is out of sync",
    )
    parser.add_argument("--dump", action="store_true", help="Print computed values and exit")
    args = parser.parse_args()

    constants = load_constants(args.constants)
    inline, blocks = compute_replacements(constants)
    if args.dump:
        for k, v in inline.items():
            print(f"{k:30s} = {v}")
        return

    total_markers, changed = process_posts(args.posts_dir, inline, blocks, check_only=args.check)
    js_changed = sync_js_fallback_constants(constants, args.js_calc, check_only=args.check)
    if js_changed:
        changed.append(str(args.js_calc.relative_to(args.js_calc.parent.parent.parent.parent)))

    if args.check:
        if changed:
            print(f"OUT OF SYNC ({len(changed)} files across {total_markers} markers):")
            for fn in changed:
                print(f"  - {fn}")
            sys.exit(1)
        print(
            f"All {total_markers} calc markers across posts and tax_calc.js FALLBACK_CONSTANTS "
            f"are up to date with {constants['year']}."
        )
    else:
        print(f"Processed {total_markers} calc markers; updated {len(changed)} file(s):")
        for fn in changed:
            print(f"  - {fn}")


if __name__ == "__main__":
    main()
