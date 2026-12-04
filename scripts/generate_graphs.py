#!/usr/bin/env python3
"""Generate the 5 progressive Israeli gross-to-net marginal SVG charts from tax_constants.json."""

from __future__ import annotations

import argparse
import html
from pathlib import Path
import sys
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tax_engine import (
    DEFAULT_CONSTANTS_PATH,
    detect_kinks,
    load_constants,
    marginal_net_agorot,
    marginal_net_curve,
)

DEFAULT_OUT_DIR = Path(__file__).resolve().parent.parent / "docs" / "assets" / "images"

# SVG canvas geometry
WIDTH = 960
HEIGHT = 540
LEFT = 72
RIGHT = 924
TOP = 74
BOTTOM = 482
PLOT_W = RIGHT - LEFT
PLOT_H = BOTTOM - TOP
MAX_GROSS = 65000
MAX_AGOROT = 100


def map_x(gross: float) -> float:
    return LEFT + (gross / MAX_GROSS) * PLOT_W


def map_y(agorot: float) -> float:
    return BOTTOM - (agorot / MAX_AGOROT) * PLOT_H


def render_callout(
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    targets: list[tuple[float, float]],
    lines: list[str],
    stroke: str,
    fill: str = "#ffffff",
) -> str:
    """Render an oval speech-bubble callout with clean triangular pointer(s) toward target points."""
    parts: list[str] = []
    poly_data: list[tuple[float, float, float, float, float, float]] = []
    for tx, ty in targets:
        dx = tx - cx
        dy = ty - cy
        dist = max(1.0, (dx * dx + dy * dy) ** 0.5)
        nx, ny = -dy / dist, dx / dist
        spread = min(11.0, rx * 0.18)
        bx1 = cx + (dx / dist) * (rx * 0.40) + nx * spread
        by1 = cy + (dy / dist) * (ry * 0.40) + ny * spread
        bx2 = cx + (dx / dist) * (rx * 0.40) - nx * spread
        by2 = cy + (dy / dist) * (ry * 0.40) - ny * spread
        poly_data.append((bx1, by1, tx, ty, bx2, by2))

    # 1. Draw all pointer borders first
    for bx1, by1, tx, ty, bx2, by2 in poly_data:
        parts.append(
            f'<polygon points="{bx1:.1f},{by1:.1f} {tx:.1f},{ty:.1f} {bx2:.1f},{by2:.1f}" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="2" stroke-linejoin="round" />'
        )
    # 2. Draw main ellipse body
    parts.append(
        f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" '
        f'fill="{fill}" stroke="{stroke}" stroke-width="2.4" />'
    )
    # 3. Mask inner pointer seams cleanly inside the ellipse
    for bx1, by1, tx, ty, bx2, by2 in poly_data:
        parts.append(
            f'<polygon points="{bx1:.1f},{by1:.1f} {tx:.1f},{ty:.1f} {bx2:.1f},{by2:.1f}" '
            f'fill="{fill}" />'
        )

    line_h = 20
    start_y = cy - ((len(lines) - 1) * line_h) / 2.0 + 5.0
    tspans = "".join(
        f'<tspan x="{cx:.1f}" y="{start_y + i * line_h:.1f}">{html.escape(line)}</tspan>'
        for i, line in enumerate(lines)
    )
    parts.append(
        f'<text text-anchor="middle" direction="rtl" font-size="14.5" font-weight="600" '
        f'fill="#374151">{tspans}</text>'
    )
    return "\n  ".join(parts)


def render_question_arrow(tx: float, ty: float) -> str:
    """Render the blue downward arrow + Hebrew question above the salary swamp."""
    ax = tx + 24
    ay = ty - 125
    dx, dy = tx - ax, ty - ay
    dist = max(1.0, (dx * dx + dy * dy) ** 0.5)
    ux, uy = dx / dist, dy / dist
    nx, ny = -uy, ux

    shaft_end_x = tx - ux * 26
    shaft_end_y = ty - uy * 26
    p1 = (ax + nx * 12, ay + ny * 12)
    p2 = (shaft_end_x + nx * 12, shaft_end_y + ny * 12)
    p3 = (shaft_end_x + nx * 24, shaft_end_y + ny * 24)
    tip = (tx, ty)
    p4 = (shaft_end_x - nx * 24, shaft_end_y - ny * 24)
    p5 = (shaft_end_x - nx * 12, shaft_end_y - ny * 12)
    p6 = (ax - nx * 12, ay - ny * 12)
    pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in [p1, p2, p3, tip, p4, p5, p6])
    return (
        f'<polygon points="{pts}" fill="#3b7ddd" stroke="#1e4f99" stroke-width="1.8" stroke-linejoin="round" />\n'
        f'  <text x="{ax:.1f}" y="{ay - 30:.1f}" text-anchor="middle" direction="rtl" '
        f'font-size="17" font-weight="700" fill="#1f2937">רגע מה?</text>\n'
        f'  <text x="{ax:.1f}" y="{ay - 8:.1f}" text-anchor="middle" direction="rtl" '
        f'font-size="17" font-weight="700" fill="#1f2937">מה גרם לבור הזה?</text>'
    )


def build_svg(
    title: str,
    curve: list[tuple[float, float]],
    overlays: list[str],
) -> str:
    """Assemble a complete self-contained RTL SVG chart."""
    line_pts = " ".join(f"{map_x(x):.2f},{map_y(y):.2f}" for x, y in curve)
    area_pts = (
        f"{map_x(curve[0][0]):.2f},{BOTTOM:.2f} "
        + line_pts
        + f" {map_x(curve[-1][0]):.2f},{BOTTOM:.2f}"
    )

    grid_lines: list[str] = []
    # Horizontal gridlines every 5 agorot (major every 10)
    for yv in range(0, MAX_AGOROT + 1, 5):
        yp = map_y(yv)
        is_major = yv % 10 == 0
        stroke = "#b8c0cc" if is_major else "#e5e7eb"
        sw = "1.1" if is_major else "0.8"
        grid_lines.append(
            f'<line x1="{LEFT}" y1="{yp:.1f}" x2="{RIGHT}" y2="{yp:.1f}" '
            f'stroke="{stroke}" stroke-width="{sw}" />'
        )
        if is_major:
            grid_lines.append(
                f'<text x="{LEFT - 10}" y="{yp + 5:.1f}" text-anchor="end" '
                f'font-size="14" fill="#4b5563">{yv}</text>'
            )

    # Vertical gridlines every 10,000 ILS
    for xv in range(10000, MAX_GROSS, 10000):
        xp = map_x(xv)
        grid_lines.append(
            f'<line x1="{xp:.1f}" y1="{TOP}" x2="{xp:.1f}" y2="{BOTTOM}" '
            f'stroke="#cbd5e1" stroke-width="1.1" />'
        )
        grid_lines.append(
            f'<text x="{xp:.1f}" y="{BOTTOM + 24}" text-anchor="middle" '
            f'font-size="14" fill="#4b5563">{xv:,}</text>'
        )

    # Left & right outer vertical borders
    grid_lines.append(
        f'<line x1="{LEFT}" y1="{TOP}" x2="{LEFT}" y2="{BOTTOM}" stroke="#cbd5e1" stroke-width="1.1" />'
    )
    grid_lines.append(
        f'<line x1="{RIGHT}" y1="{TOP}" x2="{RIGHT}" y2="{BOTTOM}" stroke="#cbd5e1" stroke-width="1.1" />'
    )

    grid_str = "\n  ".join(grid_lines)
    overlay_str = "\n  ".join(overlays)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" width="100%" role="img" aria-label="{html.escape(title)}">
  <style>
    text {{ font-family: 'Open Sans', Arial, Helvetica, sans-serif; }}
  </style>
  <rect x="0" y="0" width="{WIDTH}" height="{HEIGHT}" rx="8" fill="#ffffff" />
  <text x="{WIDTH / 2:.1f}" y="40" text-anchor="middle" direction="rtl" font-size="22" font-weight="700" fill="#4b5563">{html.escape(title)}</text>
  <text x="{LEFT}" y="{TOP - 14}" text-anchor="middle" direction="rtl" font-size="12.5" fill="#6b7280">אגורות נטו</text>
  <text x="{WIDTH / 2:.1f}" y="{BOTTOM + 48}" text-anchor="middle" direction="rtl" font-size="13" fill="#6b7280">שכר חודשי ברוטו (ש"ח)</text>

  {grid_str}

  <polygon points="{area_pts}" fill="rgba(43, 120, 228, 0.24)" />
  <polyline points="{line_pts}" fill="none" stroke="#2b78e4" stroke-width="2.6" stroke-linejoin="round" />
  <line x1="{LEFT}" y1="{BOTTOM}" x2="{RIGHT}" y2="{BOTTOM}" stroke="#1f2937" stroke-width="1.6" />

  {overlay_str}
</svg>
'''


def generate_all(constants: dict[str, Any], out_dir: Path) -> list[Path]:
    year = constants["year"]
    title = f"אגורות נטו על כל שקל העלאה ברוטו (שכירים) – {year}"
    curve = marginal_net_curve(constants, max_gross=MAX_GROSS, step=100, credit_points=2.25, full_kh=True)
    kinks = detect_kinks(constants, credit_points=2.25, full_kh=True)

    def pt(key: str, dx: float = 0.0) -> tuple[float, float]:
        gx = kinks[key]
        gy = marginal_net_agorot(max(0.0, gx + dx), constants, credit_points=2.25, full_kh=True)
        return (map_x(gx), map_y(gy))

    # Key targets on the curve
    p_cred = pt("credit_exhaustion", -5)
    p_it1 = pt("it_bracket_1", -5)
    p_bl1 = pt("bl_tier1", -5)
    p_it2 = pt("it_bracket_2", -5)
    p_pcred = pt("pension_credit_cap", -5)
    p_kh = pt("kh_cap", -5)
    p_it3 = pt("it_bracket_3", -5)
    p_it4 = pt("it_bracket_4", -5)
    p_pens_sal = pt("pension_salary_cap", 5)
    p_pens_er = pt("pension_employer_tax_cap", -5)
    p_it5 = pt("it_bracket_5", -5)
    p_sev = pt("severance_cap", -5)
    p_bl_ceil = pt("bl_ceiling", +5)
    p_surtax = pt("it_bracket_6", -5)

    swamp_mid_x = (kinks["it_bracket_5"] + kinks["bl_ceiling"]) / 2.0
    swamp_mid_y = marginal_net_agorot(swamp_mid_x, constants)

    C_PURPLE = "#8e44ad"
    C_GOLD = "#eab308"
    C_GREEN = "#2e7d32"
    C_BLUE_LIGHT = "#3b82f6"
    C_NAVY = "#1e40af"
    C_BRONZE = "#b45309"

    outputs: dict[str, list[str]] = {
        "gross-to-net.svg": [],
        "bituach-leumi-swamp-question.svg": [
            render_callout(335, 165, 76, 40, [p_cred, p_it2, p_it3, p_it4], ["מדרגות", "מס הכנסה"], C_GOLD),
            render_callout(590, 145, 74, 38, [p_it5], ["מדרגת מס", "הכנסה"], C_GOLD),
            render_question_arrow(map_x(swamp_mid_x), map_y(36.0)),
            render_callout(865, 225, 58, 30, [p_surtax], ["מס יסף"], C_BRONZE),
        ],
        "bituach-leumi-swamp.svg": [
            render_callout(140, 325, 74, 38, [p_bl1], ["מדרגת", "ביטוח לאומי"], C_GREEN),
            render_callout(335, 165, 76, 40, [p_cred, p_it2, p_it3, p_it4], ["מדרגות", "מס הכנסה"], C_GOLD),
            render_callout(575, 150, 92, 46, [p_it5], ["מדרגת מס הכנסה", "שמחליפה (?) את", "ביטוח לאומי"], C_GOLD),
            render_callout(805, 125, 78, 40, [p_bl_ceil], ["תקרת", "ביטוח לאומי"], C_GREEN),
            render_callout(870, 235, 58, 30, [p_surtax], ["מס יסף"], C_BRONZE),
        ],
        "severance-cap.svg": [
            render_callout(605, 175, 72, 38, [p_sev], ["תקרת קרן", "פיצויים"], C_NAVY),
        ],
        "tax-brackets-full.svg": [
            render_callout(290, 98, 86, 26, [p_cred], ["מיצוי נק' זיכוי ממס"], C_PURPLE),
            render_callout(335, 175, 74, 38, [p_it1, p_it2, p_it3, p_it4], ["מדרגות", "מס הכנסה"], C_GOLD),
            render_callout(138, 315, 72, 38, [p_bl1], ["מדרגת", "ביטוח לאומי"], C_GREEN),
            render_callout(155, 425, 74, 38, [p_pcred], ["תקרת זיכוי", "על פנסיה"], C_BLUE_LIGHT),
            render_callout(310, 425, 76, 38, [p_kh], ["תקרת קרן", "השתלמות"], C_BLUE_LIGHT),
            render_callout(470, 425, 76, 42, [p_pens_sal], ["תחילת ביטוח", "מנהלים", "(אין שינוי)"], C_NAVY),
            render_callout(500, 225, 72, 36, [p_pens_er], ["תקרת פנסיה", "+ א.כ.ע"], C_NAVY),
            render_callout(585, 118, 66, 34, [p_it5], ["מדרגת", "מס הכנסה"], C_GOLD),
            render_callout(705, 205, 68, 34, [p_sev], ["תקרת קרן", "פיצויים"], C_NAVY),
            render_callout(810, 122, 72, 36, [p_bl_ceil], ["תקרת", "ביטוח לאומי"], C_GREEN),
            render_callout(868, 235, 52, 28, [p_surtax], ["מס יסף"], C_BRONZE),
        ],
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for filename, overlays in outputs.items():
        svg_text = build_svg(title, curve, overlays)
        dest = out_dir / filename
        dest.write_text(svg_text, encoding="utf-8")
        written.append(dest)
    return written


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Payslip101 2026 SVG graphs")
    parser.add_argument("--constants", type=Path, default=DEFAULT_CONSTANTS_PATH)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR)
    args = parser.parse_args()

    constants = load_constants(args.constants)
    written = generate_all(constants, args.out_dir)
    for p in written:
        print(f"Generated: {p}")


if __name__ == "__main__":
    main()
