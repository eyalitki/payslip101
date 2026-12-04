---
layout: default
title: "מחשבון RSU ומחשבון מס RSU – חישוב רווח נטו ומס בישראל"
description: 'מחשבון RSU אינטראקטיבי לחישוב המס על מענקי מניות לפי סעיף 102 (לפני ואחרי 24 חודשים), מס הכנסה, ביטוח לאומי ומס רווח הון (25% בתוספת מס יסף) – 100% מקומי בדפדפן'
date: 2026-12-04 01:30:00 +0200
last_modified_at: 2026-12-04 01:30:00 +0200
permalink: /calculators/rsu/
---

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "מחשבון RSU ומחשבון מס RSU בישראל",
  "url": "https://www.payslip101.info/calculators/rsu/",
  "description": "מחשבון RSU אינטראקטיבי לחישוב מס פירותי, מס רווח הון (25% בתוספת מס יסף לבעלי הכנסות גבוהות) ונטו לבנק לפי סעיף 102 לפקודת מס הכנסה",
  "applicationCategory": "FinanceApplication",
  "operatingSystem": "Any",
  "browserRequirements": "Requires JavaScript",
  "inLanguage": "he-IL",
  "isAccessibleForFree": true,
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "ILS"
  },
  "author": {
    "@type": "Person",
    "name": "Eyal Itkin",
    "alternateName": "אייל איטקין",
    "url": "https://www.payslip101.info/about/",
    "sameAs": [
      "https://github.com/eyalitki",
      "https://www.linkedin.com/in/eyal-itkin-22387014a/",
      "https://t.me/payslip101"
    ]
  }
}
</script>

**מחשבון RSU בישראל** מחשב כמה מס הכנסה, ביטוח לאומי, מס רווח הון ומס יסף תשלמו בעת מכירת מניות RSU, וכמה כסף נטו ייכנס בפועל לחשבון הבנק לפי סעיף 102 ומדרגות המס לשנת 2026. להסבר מלא על תקופות הבשלה וכלל השנתיים, ראו את [מדריך RSU מפורט](/post/מענקי-מניות-לעובדים-rsu/).

החישוב מניח שנת מס מלאה (ינואר–דצמבר) עם שכר חודשי קבוע ומכירה אחת של כל המניות שהוזנו. כדי להעריך את תוספת מס ההכנסה, הביטוח הלאומי וביטוח הבריאות, החלק שמסווג כהכנסת עבודה נפרס שווה בשווה על פני 12 חודשים, בהתאם לברירות המחדל של מחשבון השכר.

<div class="calc-privacy">
  <strong>פרטיות וקוד פתוח:</strong> כל החישובים מתבצעים מקומית בדפדפן — הנתונים שלכם לא נשלחים לשום שרת.
  קוד המחשבון פתוח לבדיקה ואימות ב-GitHub:
  <a target="_blank" rel="noopener noreferrer" href="https://github.com/eyalitki/payslip101/blob/main/docs/assets/js/rsu_calculator.js">rsu_calculator.js</a> ·
  <a target="_blank" rel="noopener noreferrer" href="https://github.com/eyalitki/payslip101/blob/main/docs/assets/js/tax_calc.js">tax_calc.js</a> ·
  <a target="_blank" rel="noopener noreferrer" href="https://github.com/eyalitki/payslip101/blob/main/docs/assets/data/tax_constants.json">tax_constants.json</a>
</div>

<div class="calc-card">
  <form id="rsu-calc-form" onsubmit="return false;">
    <div class="calc-grid">
      <div class="calc-field">
        <label for="rsu-gross">שכר חודשי ברוטו לתנאים סוציאליים (ש"ח)</label>
        <input id="rsu-gross" type="number" min="0" step="0.01" value="30000" required>
      </div>

      <div class="calc-field">
        <label for="rsu-shares">כמות מניות למכירה</label>
        <input id="rsu-shares" type="number" min="0" step="1" value="100" required>
      </div>

      <div class="calc-field">
        <label for="rsu-grant-price">שער המניה בהענקה – ממוצע 30 ימי מסחר ($)</label>
        <input id="rsu-grant-price" type="number" min="0" step="0.01" value="100" required>
      </div>

      <div class="calc-field">
        <label for="rsu-sale-price">שער המניה במכירה ($)</label>
        <input id="rsu-sale-price" type="number" min="0" step="0.01" value="130" required>
      </div>

      <div class="calc-field">
        <label for="rsu-usd-ils">שער דולר-שקל (USD/ILS)</label>
        <input id="rsu-usd-ils" type="number" min="0.1" step="any" value="3.25" required>
      </div>

      <div class="calc-field">
        <label for="rsu-surtax">מס יסף (הכנסות גבוהות מעל 721,560 ש"ח בשנה)</label>
        <select id="rsu-surtax">
          <option value="auto" selected>אוטומטי לפי השכר השנתי והעסקה</option>
          <option value="none">ללא מס יסף (0%)</option>
          <option value="3pct">כולל מס יסף רגיל (+3%)</option>
          <option value="5pct_cg">כולל מס יסף הוני מוגדל (+3% פירותי / +5% הוני)</option>
        </select>
      </div>

      <div class="calc-field calc-field-full">
        <label>תנאי סעיף 102 וביטוח לאומי</label>
        <div class="calc-checkbox-row">
          <input id="rsu-holding-24m" type="checkbox" checked>
          <label for="rsu-holding-24m" style="font-weight: normal; margin: 0;">חלפו 24 חודשים ומעלה ממועד ההענקה (מסלול הוני – סעיף 102)</label>
        </div>
        <div class="calc-checkbox-row">
          <input id="rsu-include-bl" type="checkbox" checked>
          <label for="rsu-include-bl" style="font-weight: normal; margin: 0;">לכלול ביטוח לאומי וביטוח בריאות על החלק הפירותי (עד לתקרה)</label>
        </div>
      </div>
    </div>
  </form>

  <div class="calc-warning calc-input-error" role="status" hidden>ערך חסר או לא תקין. בדקו את הערכים שהוזנו כדי לקבל תוצאה.</div>
  <div id="rsu-loss-warning" class="calc-warning" hidden></div>

  <div class="calc-results-grid" aria-live="polite">
    <div class="calc-stat calc-stat-primary">
      <span class="calc-stat-label">נטו לבנק לאחר מס</span>
      <span id="res-rsu-net-ils" class="calc-stat-value">24,482 ש"ח</span>
      <span id="res-rsu-net-usd" class="calc-stat-sub">$7,533.00</span>
    </div>

    <div class="calc-stat">
      <span class="calc-stat-label">סה"כ מס משוער</span>
      <span id="res-rsu-total-tax-ils" class="calc-stat-value">17,768 ש"ח</span>
      <span id="res-rsu-total-tax-usd" class="calc-stat-sub">$5,467.00</span>
    </div>

    <div class="calc-stat">
      <span class="calc-stat-label">שיעור מס אפקטיבי מהמכירה</span>
      <span id="res-rsu-effective-rate" class="calc-stat-value">42.1%</span>
      <span class="calc-stat-sub">מתוך שווי מכירה כולל של <span id="res-rsu-gross-ils">42,250 ש"ח</span> (<span id="res-rsu-gross-usd">$13,000.00</span>)</span>
    </div>
  </div>

  <div class="calc-breakdown">
    <div class="calc-breakdown-row">
      <span>חלק פירותי (שווי הענקה / הנמוך ממחיר המכירה) – בסיס למס</span>
      <strong id="res-rsu-ordinary-base-ils">32,500 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>מס על הכנסת עבודה (שיעור אפקטיבי: <span id="res-rsu-ordinary-rate">47.17%</span>)</span>
      <strong id="res-rsu-ordinary-tax-ils">15,330 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>מתוכו ביטוח לאומי וביטוח בריאות</span>
      <strong id="res-rsu-insurance-ils">3,955 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>רווח הון (עליית ערך מעל שער ההענקה) – בסיס למס</span>
      <strong id="res-rsu-cg-base-ils">9,750 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>מס רווח הון (שיעור אפקטיבי: <span id="res-rsu-cg-rate">25.0%</span>)</span>
      <strong id="res-rsu-cg-tax-ils">2,438 ש"ח</strong>
    </div>
  </div>
</div>

<div class="calc-sheets-cta">
  <a class="calc-cta-btn" target="_blank" rel="noopener noreferrer" href="https://docs.google.com/spreadsheets/d/1eLogjGp_J_lCY8TWdk6whWNCb-JdGE8FUvhvFUmmhX4/copy">להעתקת מחשבון תלוש השכר המלא (Google Sheets – 2026)</a>
  <span>רוצים לחשב במדויק גם את תלוש השכר החודשי, קופות הגמל ונקודות הזיכוי? <a target="_blank" rel="noopener noreferrer" href="https://drive.google.com/drive/folders/1JZmJg2pkD97mQ_fJOBcbuyMOiO_fFsCr?usp=sharing">לתיקיית הגיליונות (2018–2026)</a>.</span>
</div>

## איך מחושב המס במחשבון RSU?

על הכנסת העבודה מוצג ההפרש בין המסים והביטוח עם המכירה ובלעדיה, בהנחת 2.25 נקודות זיכוי, קרן השתלמות על מלוא השכר וללא תוספות שכר או זקיפות שהוזנו בנפרד. במצב אוטומטי, מס היסף מחושב רק על ההכנסה שמעל הספים השנתיים. בחירה ידנית מחילה את תוספת מס היסף שנבחרה על מלוא הרכיב הרלוונטי בעסקה.

במסלול הוני עם נאמן לפי **סעיף 102 לפקודת מס הכנסה**, אין אירוע מס בעת ההענקה או בעת ההבשלה – המס משולם רק במכירה:

1. **לאחר 24 חודשים ממועד ההענקה (גם למניות שרק הבשילו):** החלק שעד שווי המניה בהענקה (ממוצע 30 ימי מסחר) ממוסה כהכנסת עבודה (מס שולי + ביטוח לאומי ובריאות עד התקרה), וכל עליית ערך מעבר לשווי ההענקה ממוסה ב-**25% מס רווח הון** (בתוספת 3%–5% מס יסף לבעלי הכנסות גבוהות).
2. **מכירה לפני תום 24 חודשים ("מכירה מפרה"):** כל תמורת המכירה ממוסה כהכנסת עבודה מלאה, ללא הטבת מס רווח הון.
3. **מכירה בהפסד (שער המכירה נמוך משער ההענקה) לאחר 24 חודשים:** המס הפירותי מחושב רק על התמורה בפועל (`כמות × שער המכירה`), ואין מס רווח הון.

## דוגמה מספרית מלאה (ערכי ברירת המחדל)

* עובדת בשכר ברוטו של **30,000 ש"ח** מוכרת **100 מניות RSU** שהוענקו בשער **$100** ונמכרות כיום בשער **$130** (שער דולר 3.25) לאחר 24+ חודשים ממועד ההענקה.
* תמורת המכירה הכוללת היא **$13,000** (**42,250 ש"ח**):
  * **חלק פירותי:** $10,000 (32,500 ש"ח) ממוסים ב-**47.17%** (35% מס הכנסה + 12.17% ביטוח לאומי/בריאות) = **15,330 ש"ח**.
  * **חלק הוני:** $3,000 (9,750 ש"ח) ממוסים ב-**25%** (ללא חבות מס יסף ברמת הכנסה זו; לבעלי הכנסות גבוהות עשויה להתווסף תוספת של 3%–5% מס יסף) = **2,438 ש"ח**.
* סה"כ מס: **17,768 ש"ח** (42.1% מס אפקטיבי), והסכום נטו שנכנס לחשבון הבנק הוא **24,482 ש"ח** ($7,533).

<div class="sources-box">
  <strong>מקורות וקריאה נוספת:</strong>
  <ul>
    <li><a href="/post/מענקי-מניות-לעובדים-rsu/">מדריך RSU מפורט – כלל השנתיים, הבשלה ודוגמאות</a></li>
    <li><a href="/post/מענקי-מניות-לעובדים-סעיף-102/">סעיף 102 לפקודת מס הכנסה – מדריך מיסוי מענקי מניות</a></li>
    <li><a href="/calculators/salary/">מחשבון שכר ברוטו לנטו והעלאה בשכר</a></li>
    <li><a href="/calculators/espp/">מחשבון ESPP – חישוב רווח נטו ומס לתוכנית רכישת מניות</a></li>
    <li><a target="_blank" rel="noopener noreferrer" href="https://www.nevo.co.il/law_html/law01/255_001.htm#Seif172">סעיף 102 לפקודת מס הכנסה (אתר נבו)</a></li>
  </ul>
</div>

<script src="/assets/js/tax_calc.js"></script>
<script src="/assets/js/rsu_calculator.js"></script>
