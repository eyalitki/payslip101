#!/usr/bin/env python3
"""Generate 1200x630 RTL Hebrew Open Graph / social preview PNG cards."""

from __future__ import annotations

import functools
import html
import http.server
import json
from pathlib import Path
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading

REPO_ROOT = Path(__file__).resolve().parent.parent
DOCS_DIR = REPO_ROOT / "docs"
CONSTANTS_PATH = DOCS_DIR / "assets" / "data" / "tax_constants.json"
OUT_DIR = DOCS_DIR / "assets" / "images" / "og"

EDGE_CANDIDATES = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    shutil.which("msedge") or "",
    shutil.which("google-chrome") or "",
    shutil.which("chromium") or "",
]


def load_tax_year() -> int:
    data = json.loads(CONSTANTS_PATH.read_text(encoding="utf-8"))
    return int(data["year"])


def build_cards(year: int) -> list[dict[str, str]]:
    return [
        {
            "filename": "default.png",
            "badge": "מדריך פתוח · קוד פתוח",
            "title": "תלוש השכר – מדריכים ומחשבונים למתחילים",
            "subtitle": 'מדרגות מס הכנסה, ביטוח לאומי, נקודות זיכוי, פנסיה, קה"ש ומענקי מניות (RSU / ESPP)',
            "footer_tag": f"מעודכן לשנת המס {year} · קוד פתוח · חישוב מקומי בדפדפן ללא שליחת נתונים",
        },
        {
            "filename": "calculators.png",
            "badge": "מחשבונים אינטראקטיביים",
            "title": "מחשבוני שכר ומניות בישראל",
            "subtitle": "חישוב ברוטו לנטו, תוספת נטו מהעלאה, ESPP ו-RSU לפי סעיף 102 וגיליונות Google Sheets",
            "footer_tag": "קוד פתוח · חישוב מקומי בדפדפן ללא שליחת נתונים",
        },
        {
            "filename": "calc-salary.png",
            "badge": "מחשבון אינטראקטיבי",
            "title": "מחשבון שכר ברוטו לנטו בישראל",
            "subtitle": "מס הכנסה, נקודות זיכוי, ביטוח לאומי, ביטוח בריאות, זקיפות הטבה וכמה נטו נשאר מכל העלאה",
            "footer_tag": "קוד פתוח · חישוב מקומי בדפדפן ללא שליחת נתונים",
        },
        {
            "filename": "calc-espp.png",
            "badge": "מחשבון אינטראקטיבי",
            "title": "מחשבון ESPP ומס ESPP בישראל",
            "subtitle": "הנחת תוכנית (לרוב 15%), השער הנמוך (תחילה/סוף תקופה), מס שולי, ביטוח לאומי, סעיף 102 ומס רווח הון",
            "footer_tag": "קוד פתוח · חישוב מקומי בדפדפן ללא שליחת נתונים",
        },
        {
            "filename": "calc-rsu.png",
            "badge": "מחשבון אינטראקטיבי",
            "title": "מחשבון RSU ומס RSU בישראל",
            "subtitle": "חישוב מס פירותי, מס רווח הון (25% + מס יסף), כלל השנתיים ממועד ההענקה והסכום נטו לבנק",
            "footer_tag": "קוד פתוח · חישוב מקומי בדפדפן ללא שליחת נתונים",
        },
        {
            "filename": "guide-credit-points.png",
            "badge": "מדריך תלוש שכר",
            "title": "נקודות זיכוי ממס הכנסה – שווי נקודה ובדיקת זכאות",
            "subtitle": "כמה שווה נקודת זיכוי בחודש ובשנה, איך בודקים זכאות בטופס 101 ולמה לא כולם מושפעים מהן",
            "footer_tag": f"מעודכן לשנת {year} · כולל טבלה היסטורית ומחשבון שכר",
        },
        {
            "filename": "guide-tax-brackets.png",
            "badge": "מדריך תלוש שכר",
            "title": "מדרגות מס הכנסה – כמה נטו נשאר מכל העלאה בשכר",
            "subtitle": "טבלת המדרגות המעודכנת לשכירים, מיתוס העלייה במדרגה ואיך זקיפות הטבה משנות את המס השולי",
            "footer_tag": f"מעודכן ל-{year} · כולל גרפים ומחשבון שכר",
        },
        {
            "filename": "guide-constant-net.png",
            "badge": "מדריך תלוש שכר",
            "title": "חוק הנטו הקבוע ומס היסף",
            "subtitle": "למה מהעלאה בשכר נשארות מעט אגורות נטו, מהי תקרת מס היסף וכמה משלמים על רווחי הון מעליה",
            "footer_tag": f"מעודכן לשנת {year} · כולל מס יסף +2% על רווחי הון",
        },
        {
            "filename": "guide-bituach-leumi.png",
            "badge": "מדריך תלוש שכר",
            "title": "מדרגות ביטוח לאומי ובריאות – טבלה וביצת השכר",
            "subtitle": 'שיעורי ותקרות ביטוח לאומי ובריאות לשכירים, הקפאת השכר הממוצע והיווצרות "ביצת השכר"',
            "footer_tag": f"מעודכן ל-{year} · כולל גרפים ומחשבון שכר",
        },
        {
            "filename": "guide-pension.png",
            "badge": "מדריך תלוש שכר",
            "title": "הפקדות לפנסיה וזיכוי המיסוי עליהן",
            "subtitle": "איך מתחלקות הפקדות העובד והמעסיק לפנסיה, מהי תקרת ההפקדה הפטורה ואיך מחשבים זיכוי של 35%",
            "footer_tag": f"מעודכן ל-{year} · תקרות פנסיה ומחשבון שכר",
        },
        {
            "filename": "guide-severance.png",
            "badge": "מדריך תלוש שכר",
            "title": "פיצויי פיטורים – הפקדות, משיכה ומיסוי",
            "subtitle": "הפקדות סעיף 14, תקרת המס החודשית בתלוש, פטור במשיכת פיצויים והסבר על המיסוי הכפול",
            "footer_tag": f"מעודכן ל-{year} · כולל גרף השפעה על הנטו",
        },
        {
            "filename": "guide-keren-hishtalmut.png",
            "badge": "מדריך תלוש שכר",
            "title": "מדריך על קרן ההשתלמות, מיסוי והגבלות המחוקק",
            "subtitle": 'יתרונות הפטור ממס רווח הון (עד התקרה; מעליה 25% + מס יסף) ומגבלת ניוד קה"ש מרובות',
            "footer_tag": f"מעודכן ל-{year} · כולל סימולציה במחשבון השכר",
        },
        {
            "filename": "guide-payslip-summary.png",
            "badge": "מדריך תלוש שכר",
            "title": "סיכום תלוש השכר, עד לאגורה האחרונה",
            "subtitle": "חוק עיגול סכומים וסיכום מלא של חישוב התלוש: נקודות זיכוי, מדרגות מס, ביטוח לאומי ותנאים סוציאליים",
            "footer_tag": f"מעודכן ל-{year} · השוואה מול מחשבון השכר ו-Google Sheets",
        },
        {
            "filename": "guide-102.png",
            "badge": "מדריך מענקי מניות",
            "title": "סעיף 102 למס הכנסה – מדריך מיסוי מניות לעובדים",
            "subtitle": "השוואת המסלול ההוני (25% + מס יסף), המסלול הפירותי והמסלול ללא נאמן ותקופת החסימה של 24 חודשים",
            "footer_tag": "בסיס המיסוי למענקי RSU ו-ESPP בישראל",
        },
        {
            "filename": "guide-rsu.png",
            "badge": "מדריך מענקי מניות",
            "title": "מדריך RSU – מיסוי סעיף 102, הבשלה ודוגמאות",
            "subtitle": "איך מחשבים מס על מניות RSU בישראל, מה ההבדל בין הענקה להבשלה ואיך לחשב מכירה ברווח או בהפסד",
            "footer_tag": "כולל דוגמאות מספריות ומחשבון RSU אינטראקטיבי",
        },
        {
            "filename": "guide-espp.png",
            "badge": "מדריך מענקי מניות",
            "title": "מדריך ESPP – חישוב מס, השער הנמוך ודוגמאות",
            "subtitle": "הנחת 15%, השער הנמוך (תחילה/סוף תקופה), מסלול עם ובלי נאמן (סעיף 102), השפעה על התלוש ודוגמאות",
            "footer_tag": "כולל שאלות נפוצות ומחשבון ESPP אינטראקטיבי",
        },
        {
            "filename": "guide-budget-2025.png",
            "badge": "עדכוני חקיקה ומיסוי",
            "title": "גזרות תקציב 2025",
            "subtitle": "הקפאת מדרגות מס הכנסה ונקודות הזיכוי, העלאת דמי ביטוח הבריאות והרחבת מס היסף לרווחי הון",
            "footer_tag": "סקירת השפעת התקציב על סעיפי תלוש השכר",
        },
    ]


def find_browser() -> str:
    for candidate in EDGE_CANDIDATES:
        if candidate and Path(candidate).exists():
            return candidate
    raise FileNotFoundError("Could not find Edge or Chrome executable for headless rendering.")


def render_card_html(card: dict[str, str], base_url: str) -> str:
    badge = html.escape(card["badge"])
    title = html.escape(card["title"])
    subtitle = html.escape(card["subtitle"])
    footer_tag = html.escape(card["footer_tag"])
    return f"""<!DOCTYPE html>
<html lang="he-IL" dir="rtl">
<head>
<meta charset="UTF-8">
<style>
  @font-face {{
    font-family: 'Open Sans';
    font-weight: 400;
    src: url('{base_url}/assets/fonts/memvYaGs126MiZpBA-UvWbX2vVnXBbObj2OVTS2mu1aB.woff2') format('woff2');
    unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F;
  }}
  @font-face {{
    font-family: 'Open Sans';
    font-weight: 400;
    src: url('{base_url}/assets/fonts/memvYaGs126MiZpBA-UvWbX2vVnXBbObj2OVTS-muw.woff2') format('woff2');
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 1200px;
    height: 630px;
    overflow: hidden;
    font-family: 'Open Sans', 'Segoe UI', Arial, sans-serif;
    background: linear-gradient(125deg, #0f3f73 0%, #155799 42%, #159957 100%);
    color: #ffffff;
  }}
  .canvas {{
    position: relative;
    width: 1200px;
    height: 630px;
    padding: 58px 72px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }}
  .bg-orb {{
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.06);
    pointer-events: none;
  }}
  .orb-1 {{ width: 420px; height: 420px; left: -110px; top: -120px; }}
  .orb-2 {{ width: 320px; height: 320px; left: 110px; bottom: -140px; background: rgba(255, 255, 255, 0.045); }}
  .top-row {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    z-index: 1;
  }}
  .brand {{
    display: flex;
    align-items: center;
    gap: 16px;
    direction: ltr;
  }}
  .brand img {{
    width: 52px;
    height: 52px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.95);
    padding: 4px;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.2);
  }}
  .brand-text {{
    display: flex;
    flex-direction: column;
  }}
  .brand-name {{
    font-size: 28px;
    font-weight: 700;
    letter-spacing: 0.3px;
  }}
  .brand-domain {{
    font-size: 18px;
    opacity: 0.85;
  }}
  .badge {{
    display: inline-block;
    padding: 10px 22px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    border: 1px solid rgba(255, 255, 255, 0.32);
    font-size: 23px;
    font-weight: 700;
  }}
  .main-copy {{
    z-index: 1;
    max-width: 1030px;
  }}
  .title {{
    font-size: 58px;
    font-weight: 700;
    line-height: 1.18;
    margin-bottom: 22px;
    text-shadow: 0 2px 12px rgba(0, 0, 0, 0.18);
  }}
  .subtitle {{
    font-size: 29px;
    line-height: 1.45;
    color: rgba(255, 255, 255, 0.92);
  }}
  .footer-bar {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 22px;
    border-top: 1px solid rgba(255, 255, 255, 0.25);
    font-size: 22px;
    color: rgba(255, 255, 255, 0.9);
    z-index: 1;
  }}
  .footer-left {{
    direction: ltr;
    font-weight: 700;
    letter-spacing: 0.3px;
  }}
</style>
</head>
<body>
  <div class="canvas">
    <div class="bg-orb orb-1"></div>
    <div class="bg-orb orb-2"></div>
    <div class="top-row">
      <div class="badge">{badge}</div>
      <div class="brand">
        <img src="{base_url}/assets/images/favicon.png" alt="Payslip101">
        <div class="brand-text">
          <span class="brand-name">Payslip101</span>
          <span class="brand-domain">www.payslip101.info</span>
        </div>
      </div>
    </div>
    <div class="main-copy">
      <h1 class="title">{title}</h1>
      <p class="subtitle">{subtitle}</p>
    </div>
    <div class="footer-bar">
      <span>{footer_tag}</span>
      <span class="footer-left">payslip101.info</span>
    </div>
  </div>
</body>
</html>
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass


def main() -> int:
    browser = find_browser()
    cards = build_cards(load_tax_year())
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_path = Path(tmp_dir)
        # Symlink or copy assets into tmp_dir or serve DOCS_DIR and write html files to a sibling map
        cards_dir = tmp_path / "cards"
        cards_dir.mkdir()
        # Serve DOCS_DIR on port A and cards_dir? Easier: serve a temp root with junctions/copies of fonts+favicon
        (tmp_path / "assets" / "fonts").mkdir(parents=True)
        (tmp_path / "assets" / "images").mkdir(parents=True)
        for font_file in (DOCS_DIR / "assets" / "fonts").glob("*.woff2"):
            shutil.copy2(font_file, tmp_path / "assets" / "fonts" / font_file.name)
        shutil.copy2(DOCS_DIR / "assets" / "images" / "favicon.png", tmp_path / "assets" / "images" / "favicon.png")

        handler = functools.partial(QuietHandler, directory=str(tmp_path))
        with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
            port = httpd.server_address[1]
            thread = threading.Thread(target=httpd.serve_forever, daemon=True)
            thread.start()
            base_url = f"http://127.0.0.1:{port}"
            user_data_dir = tmp_path / "edge_profile"

            try:
                for card in cards:
                    html_path = tmp_path / f"{card['filename']}.html"
                    html_path.write_text(render_card_html(card, base_url), encoding="utf-8")
                    out_png = OUT_DIR / card["filename"]
                    cmd = [
                        browser,
                        "--headless=new",
                        "--disable-gpu",
                        "--no-first-run",
                        "--no-default-browser-check",
                        "--force-device-scale-factor=1",
                        "--hide-scrollbars",
                        f"--user-data-dir={user_data_dir}",
                        "--window-size=1200,630",
                        f"--screenshot={out_png}",
                        f"{base_url}/{html_path.name}",
                    ]
                    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    print(f"Generated {out_png.relative_to(REPO_ROOT)} ({out_png.stat().st_size} bytes)")
            finally:
                httpd.shutdown()
    return 0


if __name__ == "__main__":
    sys.exit(main())
