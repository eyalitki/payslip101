#!/usr/bin/env python3
"""Generate the 7 progressive Israeli gross-to-net and tax-bracket SVG charts."""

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
        with dest.open("w", encoding="utf-8", newline="\n") as f:
            f.write(svg_text)
        written.append(dest)

    mountain_dest = out_dir / "tax-brackets-mountain.svg"
    with mountain_dest.open("w", encoding="utf-8", newline="\n") as f:
        f.write(build_mountain_svg())
    written.append(mountain_dest)

    real_dest = out_dir / "tax-brackets-real.svg"
    with real_dest.open("w", encoding="utf-8", newline="\n") as f:
        f.write(build_real_brackets_svg(constants))
    written.append(real_dest)
    return written


def build_mountain_svg() -> str:
    """Build the RTL stepped mountain-segments illustration for income tax brackets."""
    w, h = 960, 520
    m_left, m_right, m_top, m_bottom = 80, 910, 74, 456
    plot_w = m_right - m_left
    plot_h = m_bottom - m_top
    max_km = 40.0
    max_rate = 48.0

    def mx(km: float) -> float:
        return m_left + (km / max_km) * plot_w

    def my(rate: float) -> float:
        return m_bottom - (rate / max_rate) * plot_h

    title = 'המחשת מדרגות מס: "נטל הטיפוס" לפי מקטעים בהר'

    grid: list[str] = []
    for yv in range(0, int(max_rate) + 1, 10):
        yp = my(yv)
        grid.append(
            f'<line x1="{m_left}" y1="{yp:.1f}" x2="{m_right}" y2="{yp:.1f}" '
            f'stroke="#cbd5e1" stroke-width="1.1" />'
        )
        grid.append(
            f'<text x="{m_left - 10}" y="{yp + 5:.1f}" text-anchor="end" '
            f'font-size="14" fill="#4b5563">{yv}</text>'
        )

    for xv in (0, 10, 20, 26, 30, 32, 40):
        xp = mx(xv)
        if xv in (10, 20, 30, 40):
            grid.append(
                f'<line x1="{xp:.1f}" y1="{m_top}" x2="{xp:.1f}" y2="{m_bottom}" '
                f'stroke="#cbd5e1" stroke-width="1.1" />'
            )
        color = "#16a34a" if xv == 26 else ("#d97706" if xv == 32 else "#4b5563")
        weight = "700" if xv in (26, 32) else "400"
        grid.append(
            f'<text x="{xp:.1f}" y="{m_bottom + 24}" text-anchor="middle" '
            f'font-size="13.5" font-weight="{weight}" fill="{color}">{xv}</text>'
        )

    # Stepped mountain profile (after easing segment 3 from 30 to 25 min/km)
    step_pts = [
        (0, 0), (0, 10), (10, 10),
        (10, 20), (20, 20),
        (20, 25), (30, 25),
        (30, 40), (40, 40),
        (40, 0),
    ]
    area_pts = " ".join(f"{mx(x):.2f},{my(y):.2f}" for x, y in step_pts)
    top_pts = " ".join(f"{mx(x):.2f},{my(y):.2f}" for x, y in step_pts[1:-1])

    # Purple helpers zone (0..6.4 km at height 10)
    x_help_end = mx(6.4)
    y_seg1 = my(10)
    # Segment 3 savings bands (20..26 and 26..30 between rate 25 and 30)
    x20, x26, x30, x32 = mx(20), mx(26), mx(30), mx(32)
    y25, y30, y40 = my(25), my(30), my(40)

    callout_helpers = render_callout(
        172, 276, 86, 34, [(x_help_end, y_seg1)],
        ['עוזרים לפי מנוי (נק\' זיכוי)', 'עוצרים כאן (\u200e~6.4\u200e ק"מ)'],
        "#8e44ad",
    )
    callout_26 = render_callout(
        475, 145, 104, 34, [(mx(23), y30), (x26, y25)],
        ['מטפס 26 ק"מ (26K)', 'חוסך 30 דקות (6×5)'],
        "#16a34a",
    )
    callout_32 = render_callout(
        792, 106, 114, 30, [(x32, y40)],
        ['מטפס 32 ק"מ (32K)', 'חוסך 50 דקות (כל המקטע!)'],
        "#d97706",
    )

    grid_str = "\n  ".join(grid)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" role="img" aria-label="{html.escape(title)}">
  <style>
    text {{ font-family: 'Open Sans', Arial, Helvetica, sans-serif; }}
  </style>
  <rect x="0" y="0" width="{w}" height="{h}" rx="8" fill="#ffffff" />
  <text x="{w / 2:.1f}" y="38" text-anchor="middle" direction="rtl" font-size="21" font-weight="700" fill="#4b5563">{html.escape(title)}</text>
  <text x="115" y="{m_top - 14}" text-anchor="middle" direction="rtl" font-size="12.5" fill="#6b7280">מאמץ לק"מ (דק') ≈ מס שולי</text>
  <text x="{(m_left + m_right) / 2:.1f}" y="{m_bottom + 48}" text-anchor="middle" direction="rtl" font-size="13" fill="#6b7280">מרחק בטיפוס (ק"מ) ≈ שכר חודשי (אלפי ש"ח)</text>

  {grid_str}

  <!-- Base stepped mountain profile -->
  <polygon points="{area_pts}" fill="rgba(43, 120, 228, 0.22)" />

  <!-- Purple helpers coverage (0..6.5 km) -->
  <rect x="{m_left:.2f}" y="{y_seg1:.2f}" width="{x_help_end - m_left:.2f}" height="{m_bottom - y_seg1:.2f}" fill="rgba(142, 68, 173, 0.22)" />
  <line x1="{x_help_end:.2f}" y1="{y_seg1 - 12:.2f}" x2="{x_help_end:.2f}" y2="{m_bottom:.2f}" stroke="#8e44ad" stroke-width="2" stroke-dasharray="6,4" />

  <!-- Eased segment 3 savings bands -->
  <rect x="{x20:.2f}" y="{y30:.2f}" width="{x26 - x20:.2f}" height="{y25 - y30:.2f}" fill="rgba(34, 197, 94, 0.34)" stroke="#16a34a" stroke-width="1.4" />
  <rect x="{x26:.2f}" y="{y30:.2f}" width="{x30 - x26:.2f}" height="{y25 - y30:.2f}" fill="rgba(245, 158, 11, 0.38)" stroke="#d97706" stroke-width="1.4" />
  <line x1="{x20:.2f}" y1="{y30:.2f}" x2="{x30:.2f}" y2="{y30:.2f}" stroke="#64748b" stroke-width="2" stroke-dasharray="6,4" />

  <!-- Mountain outline & baseline -->
  <polyline points="{top_pts}" fill="none" stroke="#2b78e4" stroke-width="2.6" stroke-linejoin="round" />
  <line x1="{m_left}" y1="{m_bottom}" x2="{m_right}" y2="{m_bottom}" stroke="#1f2937" stroke-width="1.6" />

  <!-- Reference vertical markers at 26 km & 32 km -->
  <line x1="{x26:.2f}" y1="{y25:.2f}" x2="{x26:.2f}" y2="{m_bottom:.2f}" stroke="#16a34a" stroke-width="2" stroke-dasharray="5,4" />
  <line x1="{x32:.2f}" y1="{y40:.2f}" x2="{x32:.2f}" y2="{m_bottom:.2f}" stroke="#d97706" stroke-width="2" stroke-dasharray="5,4" />

  <!-- Segment labels -->
  <text x="{(x_help_end + mx(10)) / 2:.1f}" y="410" text-anchor="middle" direction="rtl" font-size="13" font-weight="700" fill="#1e3a8a">מקטע 1</text>
  <text x="{(x_help_end + mx(10)) / 2:.1f}" y="429" text-anchor="middle" direction="rtl" font-size="11.5" fill="#1e40af">10 דק'/ק"מ</text>

  <text x="{(mx(10) + x20) / 2:.1f}" y="368" text-anchor="middle" direction="rtl" font-size="14" font-weight="700" fill="#1e3a8a">מקטע 2</text>
  <text x="{(mx(10) + x20) / 2:.1f}" y="389" text-anchor="middle" direction="rtl" font-size="13" fill="#1e40af">20 דק'/ק"מ</text>

  <text x="{(x20 + x26) / 2:.1f}" y="348" text-anchor="middle" direction="rtl" font-size="14" font-weight="700" fill="#1e3a8a">מקטע 3</text>
  <text x="{(x20 + x26) / 2:.1f}" y="369" text-anchor="middle" direction="rtl" font-size="12" fill="#1e40af">הוזל מ-30 ל-25 דק'/ק"מ</text>

  <text x="{(x32 + m_right) / 2:.1f}" y="290" text-anchor="middle" direction="rtl" font-size="14" font-weight="700" fill="#1e3a8a">מקטע 4</text>
  <text x="{(x32 + m_right) / 2:.1f}" y="311" text-anchor="middle" direction="rtl" font-size="13" fill="#1e40af">40 דק'/ק"מ</text>

  <!-- Savings band labels -->
  <text x="{(x20 + x26) / 2:.1f}" y="{(y30 + y25) / 2 + 5:.1f}" text-anchor="middle" direction="rtl" font-size="13" font-weight="700" fill="#14532d">חיסכון 30 דק'</text>
  <text x="{(x26 + x30) / 2:.1f}" y="{(y30 + y25) / 2 + 5:.1f}" text-anchor="middle" direction="rtl" font-size="13" font-weight="700" fill="#78350f">+20 דק'</text>

  {callout_helpers}
  {callout_26}
  {callout_32}
</svg>
'''


def build_real_brackets_svg(constants: dict[str, Any]) -> str:
    """Build the RTL scaled real income-tax brackets SVG from tax_constants.json."""
    w, h = 960, 520
    r_left, r_right, r_top, r_bottom = 76, 918, 78, 454
    plot_w = r_right - r_left
    plot_h = r_bottom - r_top
    max_gross = 70000.0
    max_pct = 58.0

    def rx(gross: float) -> float:
        return r_left + (gross / max_gross) * plot_w

    def ry(pct: float) -> float:
        return r_bottom - (pct / max_pct) * plot_h

    year = constants["year"]
    min_wage = float(constants["minimum_wage_monthly"])
    median_wage = float(constants["median_wage_monthly"])
    avg_wage = float(constants["avg_wage_income_tax"])
    brackets = constants["income_tax_brackets"]
    title = f"מדרגות מס הכנסה האמיתיות בישראל בקנה מידה – {year}"

    grid: list[str] = []
    for yv in range(0, 51, 10):
        yp = ry(yv)
        grid.append(
            f'<line x1="{r_left}" y1="{yp:.1f}" x2="{r_right}" y2="{yp:.1f}" '
            f'stroke="#cbd5e1" stroke-width="1.1" />'
        )
        grid.append(
            f'<text x="{r_left - 10}" y="{yp + 5:.1f}" text-anchor="end" '
            f'font-size="13.5" fill="#4b5563">{yv}%</text>'
        )

    for xv in range(0, 70001, 10000):
        xp = rx(xv)
        if xv > 0:
            grid.append(
                f'<line x1="{xp:.1f}" y1="{r_top}" x2="{xp:.1f}" y2="{r_bottom}" '
                f'stroke="#e2e8f0" stroke-width="1.0" />'
            )
        grid.append(
            f'<text x="{xp:.1f}" y="{r_bottom + 24}" text-anchor="middle" '
            f'font-size="13.5" fill="#4b5563">{xv:,}</text>'
        )

    bars: list[str] = []
    labels: list[str] = []
    step_pts: list[tuple[float, float]] = []

    for idx, b in enumerate(brackets):
        b_min = float(b["min"])
        b_max = float(b["max"]) if b["max"] is not None else max_gross
        pct = float(b["rate"]) * 100.0
        x1, x2 = rx(b_min), rx(b_max)
        y1, y2 = ry(pct), ry(0.0)
        step_pts.extend([(x1, y1), (x2, y1)])

        if pct < 30.0:
            fill = "rgba(43, 120, 228, 0.22)"
            stroke = "#2b78e4"
            text_col = "#1e3a8a"
        elif pct < 45.0:
            fill = "rgba(245, 158, 11, 0.28)"
            stroke = "#d97706"
            text_col = "#92400e"
        else:
            fill = "rgba(220, 38, 38, 0.24)"
            stroke = "#dc2626"
            text_col = "#991b1b"

        bars.append(
            f'<rect x="{x1:.2f}" y="{y1:.2f}" width="{x2 - x1:.2f}" height="{y2 - y1:.2f}" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="1.4" />'
        )

        cx = (x1 + x2) / 2.0
        pct_lbl = f"{pct:.0f}%"
        if idx == 0:
            labels.append(
                f'<text x="{rx(min_wage / 2.0):.1f}" y="{r_bottom - 26}" text-anchor="middle" '
                f'font-size="13.5" font-weight="700" fill="#4c1d95">{pct_lbl}</text>'
            )
        elif idx == 1:
            labels.append(
                f'<text x="{cx:.1f}" y="{r_bottom - 38}" text-anchor="middle" '
                f'font-size="12.5" font-weight="700" fill="{text_col}">{pct_lbl}</text>'
            )
        elif idx == 2:
            b3_cx = (rx(avg_wage) + x2) / 2.0
            labels.append(
                f'<text x="{b3_cx:.1f}" y="{(y1 + y2) / 2 + 5:.1f}" text-anchor="middle" '
                f'font-size="15" font-weight="700" fill="{text_col}">{pct_lbl}</text>'
            )
        elif idx == 3:
            labels.append(
                f'<text x="{cx:.1f}" y="{(y1 + y2) / 2 - 4:.1f}" text-anchor="middle" '
                f'font-size="17" font-weight="700" fill="{text_col}">{pct_lbl}</text>'
            )
            labels.append(
                f'<text x="{cx:.1f}" y="{(y1 + y2) / 2 + 16:.1f}" text-anchor="middle" '
                f'font-size="11.5" fill="{text_col}">{b_min / 1000:.0f}K – {b_max / 1000:.1f}K</text>'
            )
        elif idx == 4:
            labels.append(
                f'<text x="{cx:.1f}" y="{(y1 + y2) / 2 - 6:.1f}" text-anchor="middle" '
                f'font-size="20" font-weight="700" fill="{text_col}">{pct_lbl}</text>'
            )
            labels.append(
                f'<text x="{cx:.1f}" y="{(y1 + y2) / 2 + 17:.1f}" text-anchor="middle" '
                f'font-size="13" fill="{text_col}">{b_min / 1000:.1f}K – {b_max / 1000:.1f}K</text>'
            )
        elif idx == 5:
            labels.append(
                f'<text x="{cx:.1f}" y="{(y1 + y2) / 2 - 5:.1f}" text-anchor="middle" '
                f'font-size="18" font-weight="700" fill="{text_col}">{pct_lbl}</text>'
            )
            labels.append(
                f'<text x="{cx:.1f}" y="{(y1 + y2) / 2 + 17:.1f}" text-anchor="middle" '
                f'font-size="12" fill="{text_col}">{b_min / 1000:.1f}K – {b_max / 1000:.1f}K</text>'
            )
        else:
            labels.append(
                f'<text x="{cx:.1f}" y="{(y1 + y2) / 2 - 14:.1f}" text-anchor="middle" '
                f'font-size="18" font-weight="700" fill="{text_col}">{pct_lbl}</text>'
            )
            labels.append(
                f'<text x="{cx:.1f}" y="{(y1 + y2) / 2 + 8:.1f}" text-anchor="middle" direction="rtl" '
                f'font-size="12" fill="{text_col}">כולל מס יסף</text>'
            )
            labels.append(
                f'<text x="{cx:.1f}" y="{(y1 + y2) / 2 + 27:.1f}" text-anchor="middle" '
                f'font-size="12" fill="{text_col}">{b_min / 1000:.1f}K+</text>'
            )

    # Purple minimum-wage coverage overlay inside bracket 1 + median/avg dashed lines
    x_mw = rx(min_wage)
    x_med = rx(median_wage)
    x_avg = rx(avg_wage)
    y_b1 = ry(float(brackets[0]["rate"]) * 100.0)
    mw_overlay = (
        f'<rect x="{r_left:.2f}" y="{y_b1:.2f}" width="{x_mw - r_left:.2f}" height="{r_bottom - y_b1:.2f}" '
        f'fill="rgba(142, 68, 173, 0.24)" />\n'
        f'  <line x1="{x_mw:.2f}" y1="{y_b1 - 10:.2f}" x2="{x_mw:.2f}" y2="{r_bottom:.2f}" '
        f'stroke="#8e44ad" stroke-width="2" stroke-dasharray="5,4" />\n'
        f'  <line x1="{x_med:.2f}" y1="194.00" x2="{x_med:.2f}" y2="{r_bottom:.2f}" '
        f'stroke="#0f766e" stroke-width="2" stroke-dasharray="5,4" />\n'
        f'  <line x1="{x_avg:.2f}" y1="130.00" x2="{x_avg:.2f}" y2="{r_bottom:.2f}" '
        f'stroke="#0369a1" stroke-width="2" stroke-dasharray="5,4" />'
    )

    b4 = brackets[3]
    b5 = brackets[4]
    b4_pct = float(b4["rate"]) * 100.0
    b5_pct = float(b5["rate"]) * 100.0
    mid_width_k = round((float(b5["max"]) - float(b4["min"])) / 1000.0)

    callout_mw = render_callout(
        134, 276, 66, 28, [(x_mw, y_b1)],
        [f'מינימום (\u200e~{min_wage / 1000:.1f}K\u200e)', 'מכוסה בזיכויים'],
        "#8e44ad",
    )
    callout_med = render_callout(
        158, 172, 74, 22, [],
        [f'שכר חציוני (\u200e~{median_wage / 1000:.1f}K\u200e)'],
        "#0f766e",
    )
    callout_avg = render_callout(
        212, 108, 76, 22, [],
        [f'שכר ממוצע (\u200e~{avg_wage / 1000:.1f}K\u200e)'],
        "#0369a1",
    )
    callout_mid = render_callout(
        455, 142, 134, 34,
        [(rx(float(b4["min"])), ry(b4_pct)), (rx((float(b5["min"]) + float(b5["max"])) / 2.0), ry(b5_pct))],
        [f'מדרגות מעמד הביניים (\u200e{b4_pct:.0f}% – {b5_pct:.0f}%\u200e)', f'קפיצה חדה ורוחב של כ-{mid_width_k}K ש"ח'],
        "#d97706",
    )

    b6_pct = float(brackets[5]["rate"]) * 100.0
    b7_pct = float(brackets[6]["rate"]) * 100.0
    top_label = (
        f'<text x="778" y="108" text-anchor="middle" direction="rtl" font-size="14" '
        f'font-weight="700" fill="#991b1b">מצוק המס העליון (\u200e{b6_pct:.0f}% – {b7_pct:.0f}%\u200e)</text>'
    )

    top_line_pts = " ".join(f"{px:.2f},{py:.2f}" for px, py in step_pts)
    grid_str = "\n  ".join(grid)
    bars_str = "\n  ".join(bars)
    labels_str = "\n  ".join(labels)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" role="img" aria-label="{html.escape(title)}">
  <style>
    text {{ font-family: 'Open Sans', Arial, Helvetica, sans-serif; }}
  </style>
  <rect x="0" y="0" width="{w}" height="{h}" rx="8" fill="#ffffff" />
  <text x="{w / 2:.1f}" y="38" text-anchor="middle" direction="rtl" font-size="21" font-weight="700" fill="#4b5563">{html.escape(title)}</text>
  <text x="110" y="{r_top - 14}" text-anchor="middle" direction="rtl" font-size="12.5" fill="#6b7280">שיעור מס שולי (%)</text>
  <text x="{(r_left + r_right) / 2:.1f}" y="{r_bottom + 48}" text-anchor="middle" direction="rtl" font-size="13" fill="#6b7280">שכר חודשי ברוטו (ש"ח)</text>

  {grid_str}
  {bars_str}
  {mw_overlay}
  <polyline points="{top_line_pts}" fill="none" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round" />
  <line x1="{r_left}" y1="{r_bottom}" x2="{r_right}" y2="{r_bottom}" stroke="#1f2937" stroke-width="1.6" />
  {labels_str}

  {callout_mw}
  {callout_med}
  {callout_avg}
  {callout_mid}
  {top_label}
</svg>
'''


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
