#!/usr/bin/env python3
"""Pure-Python Israeli payslip tax engine mirroring the Payslip101 Google Sheet formulas."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Any

DEFAULT_CONSTANTS_PATH = (
    Path(__file__).resolve().parent.parent / "docs" / "assets" / "data" / "tax_constants.json"
)


def excel_round(value: float, digits: int = 0) -> float:
    """Match Excel ROUND(x, digits) half-away-from-zero behavior for non-negative numbers."""
    scale = 10**digits
    if value >= 0:
        return math.floor(value * scale + 0.5 + 1e-12) / scale
    return -math.floor(-value * scale + 0.5 + 1e-12) / scale


def load_constants(path: Path | str | None = None) -> dict[str, Any]:
    """Load Israeli tax constants JSON from disk."""
    target = Path(path) if path else DEFAULT_CONSTANTS_PATH
    with target.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _lookup_bracket(value: float, brackets: list[dict[str, Any]]) -> dict[str, Any]:
    """Return the bracket where bracket['min'] <= value (Excel XLOOKUP match_mode=-1)."""
    chosen = brackets[0]
    for b in brackets:
        if value >= b["min"]:
            chosen = b
        else:
            break
    return chosen


def calculate_payslip(
    gross: float,
    constants: dict[str, Any],
    credit_points: float = 2.25,
    full_kh: bool = True,
    round_taxes: bool = True,
) -> dict[str, float]:
    """
    Calculate monthly Israeli payslip deductions and net salary.

    Mirrors the exact formulas of the Payslip101 Google Sheet 'Salary' tab:
    - full_kh=True corresponds to B9=100% (Keren Hishtalmut on full gross salary).
    - full_kh=False corresponds to B9=0 (Keren Hishtalmut capped at Tax!B9).
    """
    kh_cap = constants["keren_hishtalmut_cap"]
    kh_salary = gross if full_kh else min(gross, kh_cap)

    kh_taxable = max(0.0, kh_salary - kh_cap) * constants["employer_kh_rate"]

    pension_cap = constants["pension_salary_cap"]
    emp_pension_reg = min(gross, pension_cap) * constants["employee_pension_rate"]
    emp_pension_comp = max(0.0, gross - pension_cap) * constants["employee_pension_rate"]
    employee_pension = emp_pension_reg + emp_pension_comp

    er_pension_reg = min(gross, pension_cap) * constants["employer_pension_rate"]
    er_pension_comp = max(0.0, gross - pension_cap) * constants["employer_pension_rate"]
    er_pension_tax_exempt_limit = excel_round(
        constants["pension_employer_tax_cap_salary"] * constants["pension_employer_max_rate_for_cap"],
        2,
    )
    pension_taxable = max(0.0, er_pension_reg + er_pension_comp - er_pension_tax_exempt_limit)

    er_sev_reg = min(gross, pension_cap) * constants["employer_severance_rate"]
    er_sev_comp = max(0.0, gross - pension_cap) * constants["employer_severance_rate"]
    sev_taxable = max(0.0, er_sev_reg + er_sev_comp - constants["severance_monthly_cap"] / 12.0)

    taxable_income = gross + kh_taxable + pension_taxable + sev_taxable

    it_b = _lookup_bracket(taxable_income, constants["income_tax_brackets"])
    gross_income_tax = it_b["rate"] * (taxable_income - it_b["min"]) + it_b["prior_tax"]
    credits_shield = credit_points * constants["credit_point_monthly"]
    pension_credit = (
        min(constants["pension_credit_employee_cap"], employee_pension)
        * constants["pension_credit_rate"]
    )
    income_tax_raw = max(0.0, gross_income_tax - credits_shield - pension_credit)

    bl_b = _lookup_bracket(taxable_income, constants["bituach_leumi_brackets"])
    bituach_leumi_raw = bl_b["bl_rate"] * (taxable_income - bl_b["min"]) + bl_b["bl_prior"]
    health_tax_raw = bl_b["health_rate"] * (taxable_income - bl_b["min"]) + bl_b["health_prior"]

    if round_taxes:
        income_tax = excel_round(income_tax_raw, 0)
        bituach_leumi = excel_round(bituach_leumi_raw, 0)
        health_tax = excel_round(health_tax_raw, 0)
    else:
        income_tax = income_tax_raw
        bituach_leumi = bituach_leumi_raw
        health_tax = health_tax_raw

    employee_kh = kh_salary * constants["employee_kh_rate"]
    employee_deductions = employee_pension + employee_kh
    net = gross - employee_deductions - income_tax - bituach_leumi - health_tax

    return {
        "gross": gross,
        "kh_taxable": kh_taxable,
        "pension_taxable": pension_taxable,
        "sev_taxable": sev_taxable,
        "taxable_income": taxable_income,
        "gross_income_tax": gross_income_tax,
        "credits_shield": credits_shield,
        "pension_credit": pension_credit,
        "income_tax_raw": income_tax_raw,
        "income_tax": income_tax,
        "bituach_leumi_raw": bituach_leumi_raw,
        "bituach_leumi": bituach_leumi,
        "health_tax_raw": health_tax_raw,
        "health_tax": health_tax,
        "employee_pension": employee_pension,
        "employee_kh": employee_kh,
        "employee_deductions": employee_deductions,
        "net": net,
    }


def solve_gross_for_net(
    target_net: float,
    constants: dict[str, Any],
    credit_points: float = 2.25,
    full_kh: bool = True,
    round_taxes: bool = True,
) -> int:
    """Find the lowest integer gross salary yielding at least target_net."""
    lo, hi = 0.0, max(200000.0, target_net * 4.0)
    while hi - lo > 0.01:
        mid = (lo + hi) / 2.0
        res = calculate_payslip(
            mid, constants, credit_points=credit_points, full_kh=full_kh, round_taxes=round_taxes
        )
        if res["net"] < target_net:
            lo = mid
        else:
            hi = mid
    cand = int(math.floor(hi))
    while (
        calculate_payslip(
            cand, constants, credit_points=credit_points, full_kh=full_kh, round_taxes=round_taxes
        )["net"]
        < target_net
    ):
        cand += 1
    while (
        cand > 0
        and calculate_payslip(
            cand - 1,
            constants,
            credit_points=credit_points,
            full_kh=full_kh,
            round_taxes=round_taxes,
        )["net"]
        >= target_net
    ):
        cand -= 1
    return cand


def marginal_net_agorot(
    gross: float,
    constants: dict[str, Any],
    credit_points: float = 2.25,
    full_kh: bool = True,
) -> float:
    """Unrounded marginal net agorot retained from a 1 ILS raise at `gross`."""
    n0 = calculate_payslip(
        gross, constants, credit_points=credit_points, full_kh=full_kh, round_taxes=False
    )["net"]
    n1 = calculate_payslip(
        gross + 1.0, constants, credit_points=credit_points, full_kh=full_kh, round_taxes=False
    )["net"]
    return (n1 - n0) * 100.0


def marginal_net_curve(
    constants: dict[str, Any],
    max_gross: int = 65000,
    step: int = 100,
    credit_points: float = 2.25,
    full_kh: bool = True,
) -> list[tuple[float, float]]:
    """Sample `(gross, marginal_agorot)` across `[0, max_gross]` including exact kink transitions."""
    kinks = detect_kinks(constants, credit_points=credit_points, full_kh=full_kh)
    xs_set = set(range(0, max_gross + 1, step))
    for kx in kinks.values():
        if 1 <= kx < max_gross:
            xs_set.add(round(kx - 1.5, 2))
            xs_set.add(round(kx + 1.5, 2))
    xs = sorted(x for x in xs_set if 0 <= x <= max_gross)
    return [
        (x, marginal_net_agorot(x, constants, credit_points=credit_points, full_kh=full_kh))
        for x in xs
    ]


def gross_for_taxable_threshold(
    target_taxable: float,
    constants: dict[str, Any],
    full_kh: bool = True,
) -> float:
    """Invert `taxable_income(gross)` by binary search to pinpoint exact gross kinks."""
    lo, hi = 0.0, target_taxable * 1.5
    for _ in range(60):
        mid = (lo + hi) / 2.0
        ti = calculate_payslip(mid, constants, full_kh=full_kh, round_taxes=False)["taxable_income"]
        if ti < target_taxable:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2.0


def detect_kinks(
    constants: dict[str, Any],
    credit_points: float = 2.25,
    full_kh: bool = True,
) -> dict[str, float]:
    """Compute exact gross-salary coordinates of all marginal-net kinks."""
    lo, hi = 0.0, 20000.0
    for _ in range(60):
        mid = (lo + hi) / 2.0
        res = calculate_payslip(
            mid, constants, credit_points=credit_points, full_kh=full_kh, round_taxes=False
        )
        if res["income_tax_raw"] <= 0.0:
            lo = mid
        else:
            hi = mid
    credit_exhaustion = (lo + hi) / 2.0

    kinks: dict[str, float] = {
        "credit_exhaustion": credit_exhaustion,
        "pension_credit_cap": constants["pension_credit_employee_cap"]
        / constants["employee_pension_rate"],
        "kh_cap": constants["keren_hishtalmut_cap"],
        "pension_salary_cap": constants["pension_salary_cap"],
        "pension_employer_tax_cap": (
            constants["pension_employer_tax_cap_salary"]
            * constants["pension_employer_max_rate_for_cap"]
        )
        / constants["employer_pension_rate"],
        "severance_cap": constants["severance_monthly_cap"],
    }

    bl_b = constants["bituach_leumi_brackets"]
    kinks["bl_tier1"] = gross_for_taxable_threshold(bl_b[0]["max"], constants, full_kh=full_kh)
    kinks["bl_ceiling"] = gross_for_taxable_threshold(bl_b[1]["max"], constants, full_kh=full_kh)

    for idx, br in enumerate(constants["income_tax_brackets"][:-1], start=1):
        kinks[f"it_bracket_{idx}"] = gross_for_taxable_threshold(
            br["max"], constants, full_kh=full_kh
        )

    return kinks


def verify_against_sheet(constants: dict[str, Any]) -> None:
    """Verify engine matches 2026 Google Sheet Salary tab test vector."""
    res = calculate_payslip(10000.0, constants, credit_points=2.25, full_kh=False, round_taxes=True)
    assert res["income_tax"] == 365, f"Expected income_tax 365, got {res['income_tax']}"
    assert res["bituach_leumi"] == 241, f"Expected bl 241, got {res['bituach_leumi']}"
    assert res["health_tax"] == 368, f"Expected health 368, got {res['health_tax']}"
    assert res["net"] == 8176, f"Expected net 8176, got {res['net']}"

    kinks = detect_kinks(constants, credit_points=2.25, full_kh=True)
    print("Verified 2026 Google Sheet test vector (10,000 ILS -> net 8,176 ILS, tax 365, BL 241, health 368).")
    print("Detected 2026 kink gross salaries:")
    for k, v in sorted(kinks.items(), key=lambda kv: kv[1]):
        m_before = marginal_net_agorot(max(0.0, v - 10.0), constants)
        m_after = marginal_net_agorot(v + 10.0, constants)
        print(f"  {k:26s}: {v:9.2f} ILS | {m_before:5.2f} -> {m_after:5.2f} agorot")


def main() -> None:
    parser = argparse.ArgumentParser(description="Israeli payslip tax engine")
    parser.add_argument("--constants", type=Path, default=DEFAULT_CONSTANTS_PATH)
    parser.add_argument("--verify", action="store_true", help="Run Google Sheet verification")
    args = parser.parse_args()

    constants = load_constants(args.constants)
    if args.verify:
        verify_against_sheet(constants)


if __name__ == "__main__":
    main()
