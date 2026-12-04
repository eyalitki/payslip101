---
layout: default
title: "מחשבון שכר ברוטו לנטו והעלאה בשכר בישראל"
description: 'מחשבון שכר ברוטו לנטו אינטראקטיבי לחישוב מס הכנסה, ביטוח לאומי, מס בריאות, פנסיה, קרן השתלמות וכמה נטו נשאר מכל העלאה בשכר – 100% מקומי בדפדפן'
date: 2026-12-04 01:30:00 +0200
last_modified_at: 2026-12-04 01:30:00 +0200
permalink: /calculators/salary/
---

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "מחשבון שכר ברוטו לנטו ומחשבון העלאה בשכר בישראל",
  "url": "https://www.payslip101.info/calculators/salary/",
  "description": "מחשבון ברוטו לנטו אינטראקטיבי לחישוב מס הכנסה, נקודות זיכוי, ביטוח לאומי, ביטוח בריאות, זקיפות הטבה, פנסיה, קרן השתלמות וכדאיות העלאה בשכר",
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

**מחשבון השכר ברוטו לנטו** מחשב את השכר הנקי שייכנס לבנק לפי מדרגות המס לשנת 2026, כולל מס הכנסה, נקודות זיכוי, ביטוח לאומי, ביטוח בריאות, זיכוי מס לפנסיה, זקיפות הטבה מעל התקרה וסימולציית העלאה בשכר. להסבר המלא על כל סעיפי התלוש, ראו את [סיכום תלוש השכר](/post/סיכום_תלוש_השכר/).

החישוב מדמה חודש שכר רגיל לפי שיעורי הביטוח לשכיר תושב ישראל מגיל 18 עד גיל הפרישה. הוא מניח הפקדות לפנסיה ולפיצויים בשיעורים שמופיעים בפירוט, על השכר שהוזן לתנאים סוציאליים.

<div class="calc-privacy">
  <strong>פרטיות וקוד פתוח:</strong> כל החישובים מתבצעים מקומית בדפדפן — הנתונים שלכם לא נשלחים לשום שרת.
  קוד המחשבון פתוח לבדיקה ואימות ב-GitHub:
  <a target="_blank" rel="noopener noreferrer" href="https://github.com/eyalitki/payslip101/blob/main/docs/assets/js/salary_calculator.js">salary_calculator.js</a> ·
  <a target="_blank" rel="noopener noreferrer" href="https://github.com/eyalitki/payslip101/blob/main/docs/assets/js/tax_calc.js">tax_calc.js</a> ·
  <a target="_blank" rel="noopener noreferrer" href="https://github.com/eyalitki/payslip101/blob/main/docs/assets/data/tax_constants.json">tax_constants.json</a>
</div>

<div class="calc-card">
  <form id="salary-calc-form" onsubmit="return false;">
    <div class="calc-grid">
      <div class="calc-field">
        <label for="salary-gross">שכר חודשי ברוטו לתנאים סוציאליים (ש"ח)</label>
        <input id="salary-gross" type="number" min="0" step="0.01" value="25000" required>
        <span id="salary-tax-note" class="calc-hint">מדרגת מס שולית: 35% + ביטוח לאומי ובריאות: 12.17%</span>
      </div>

      <div class="calc-field">
        <label for="salary-raise">העלאה מבוקשת בשכר – סימולציה (ש"ח ברוטו)</label>
        <input id="salary-raise" type="number" min="0" step="0.01" value="2000" required>
      </div>

      <div class="calc-field">
        <label for="salary-credit-points">נקודות זיכוי</label>
        <input id="salary-credit-points" type="number" min="0" step="any" value="2.25" required>
      </div>

      <div class="calc-field">
        <label for="salary-kh-mode">קרן השתלמות (2.5% עובד / 7.5% מעסיק)</label>
        <select id="salary-kh-mode">
          <option value="full" selected>מלוא השכר (כולל הטבה חייבת מעל 15,712 ש"ח)</option>
          <option value="capped">עד תקרת המס בלבד (15,712 ש"ח – ללא זקיפה)</option>
          <option value="custom">אחר – אחוז קבוע מהשכר (למשל 80%)</option>
          <option value="none">ללא קרן השתלמות</option>
        </select>
        <div id="salary-kh-custom-wrap" style="margin-top: 0.45rem;" hidden>
          <label for="salary-kh-custom-pct">אחוז מהשכר הקובע לקרן השתלמות (%)</label>
          <input id="salary-kh-custom-pct" type="number" min="0" max="100" step="any" value="80" required disabled>
        </div>
      </div>

      <div class="calc-field">
        <label for="salary-disability-scope">כיסוי אובדן כושר עבודה (א.כ.ע)</label>
        <select id="salary-disability-scope">
          <option value="executive" selected>רק על ביטוח המנהלים (מעל תקרת הפנסיה)</option>
          <option value="all">על כל השכר (כשהשכר מעל תקרת הפנסיה)</option>
        </select>
      </div>

      <div class="calc-field">
        <label for="salary-disability-rate">תשלום מעסיק לאובדן כושר עבודה – א.כ.ע (%)</label>
        <input id="salary-disability-rate" type="number" min="0" max="2.5" step="any" value="0" required>
        <span class="calc-hint">בפנסיה משלימה להשאיר על 0; בביטוח מנהלים לרוב 0.5%–1.5%</span>
      </div>

      <div class="calc-field">
        <label for="salary-unsocial">תוספות שוטפות ללא תנאים סוציאליים – נסיעות וכו' (ש"ח)</label>
        <input id="salary-unsocial" type="number" min="0" step="0.01" value="0" required>
      </div>

      <div class="calc-field">
        <label for="salary-extra-taxable">זקיפות הטבה נוספות בחודש – שווי רכב / תן ביס וכו' (ש"ח)</label>
        <input id="salary-extra-taxable" type="number" min="0" step="0.01" value="0" required>
      </div>
    </div>
  </form>

  <div class="calc-warning calc-input-error" role="status" hidden>ערך חסר או לא תקין. בדקו את הערכים שהוזנו כדי לקבל תוצאה.</div>
  <div id="salary-surtax-warning" class="calc-warning" hidden></div>

  <div class="calc-results-grid" aria-live="polite">
    <div class="calc-stat calc-stat-primary">
      <span class="calc-stat-label">שכר נטו לבנק</span>
      <span id="res-sal-net" class="calc-stat-value">16,122.00 ש"ח</span>
      <span class="calc-stat-sub"><span id="res-sal-net-ratio">64.5%</span> מתוך הברוטו (<span id="res-sal-gross">25,000 ש"ח</span>)</span>
    </div>

    <div class="calc-stat">
      <span class="calc-stat-label">סה"כ מסים והפרשות עובד</span>
      <span id="res-sal-total-out" class="calc-stat-value">8,878 ש"ח</span>
      <span class="calc-stat-sub">מסים: <span id="res-sal-total-taxes">6,753 ש"ח</span> · פנסיה וקה"ש: <span id="res-sal-emp-ded">2,125 ש"ח</span></span>
    </div>

    <div class="calc-stat">
      <span class="calc-stat-label">תוספת נטו מההעלאה (<span id="res-sal-raise-amt">2,000.00 ש"ח</span>)</span>
      <span id="res-sal-raise-gain" class="calc-stat-value">817.00 ש"ח</span>
      <span class="calc-stat-sub">נשאר בנטו <span id="res-sal-raise-kept">40.8%</span> (נטו חדש: <span id="res-sal-new-net">16,939.00 ש"ח</span>)</span>
    </div>
  </div>

  <div class="calc-breakdown">
    <div class="calc-breakdown-row">
      <span>הכנסה חייבת במס (ברוטו + זקיפות הטבה מעל התקרה)</span>
      <strong id="res-sal-taxable-income">25,697 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>זקיפות הטבה מעל תקרות המס (קה"ש / פנסיה / פיצויים)</span>
      <strong id="res-sal-zkifa">697 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>מס הכנסה (לאחר נקודות זיכוי וזיכוי פנסיה 35%)</span>
      <strong id="res-sal-income-tax">4,234 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>ביטוח לאומי (חלק העובד)</span>
      <strong id="res-sal-bl">1,340 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>ביטוח בריאות (חלק העובד)</span>
      <strong id="res-sal-health">1,179 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>הפרשת עובד לפנסיה (6%)</span>
      <strong id="res-sal-emp-pension">1,500 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>הפרשת עובד לקרן השתלמות (2.5%)</span>
      <strong id="res-sal-emp-kh">625 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>הפרשות מעסיק סוציאליות (פנסיה 6.5% + א.כ.ע + פיצויים 8.33% + קה"ש 7.5%)</span>
      <strong id="res-sal-er-deposits">5,583 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>נטו מהשקל הבא בברוטו (לפני עיגול הניכויים)</span>
      <strong id="res-sal-marginal-agorot">40.8 אג' נטו מכל שקל העלאה</strong>
    </div>
  </div>
</div>

<div class="calc-sheets-cta">
  <a class="calc-cta-btn" target="_blank" rel="noopener noreferrer" href="https://docs.google.com/spreadsheets/d/1eLogjGp_J_lCY8TWdk6whWNCb-JdGE8FUvhvFUmmhX4/copy">להעתקת גיליון תלוש השכר המלא (Google Sheets – 2026)</a>
  <span>הגיליון מציג את הפירוט המלא שורה-אחר-שורה של כל סעיפי התלוש (כולל בונוסים, קופות נפרדות, א.כ.ע וזקיפות מס) ונועד להשוואה ישירה מול התלוש הרשמי מהמעסיק · <a target="_blank" rel="noopener noreferrer" href="https://drive.google.com/drive/folders/1JZmJg2pkD97mQ_fJOBcbuyMOiO_fFsCr?usp=sharing">לתיקיית הגיליונות (2018–2026)</a>.</span>
</div>

## איך המחשבון מחשב את התלוש?

1. **זקיפות הטבה מעל התקרה וא.כ.ע:** כאשר קרן ההשתלמות מופרשת על מלוא השכר או לפי אחוז מותאם מהשכר שעובר **15,712 ש"ח**, או כאשר הפקדות המעסיק לפנסיה, אובדן כושר עבודה (א.כ.ע על ביטוח המנהלים בלבד או על כל השכר) והפיצויים עוברות את תקרות המס, חלק המעסיק העודף מצטרף להכנסה החייבת במס הכנסה ובביטוח לאומי.
2. **מס הכנסה וזיכויים:** המס מחושב לפי 7 מדרגות המס לשנת 2026, בניכוי שווי נקודות הזיכוי (242 ש"ח לנקודה) וניכוי של **35%** מזיכוי הפנסיה (עד תקרת הפקדת עובד של 679 ש"ח בחודש).
3. **ביטוח לאומי וביטוח בריאות:** ניכוי מופחת עד 7,703 ש"ח, ניכוי מלא (**7.00% + 5.17%**) עד התקרה (**51,910 ש"ח**), ו-0% מעבר לה.
4. **השפעת העלאה בשכר:** ההפרש בנטו מחושב לפי ניכויים מעוגלים לשקלים. האומדן לשקל הבא מחושב לפני עיגול הניכויים. בהעלאה קטנה, מעבר של ניכוי לשקל השלם הבא יכול להקטין זמנית את הנטו המוצג.

## דוגמה מספרית (ערכי ברירת המחדל)

בשכר ברוטו של **25,000 ש"ח**, עם 2.25 נקודות זיכוי וקרן השתלמות על מלוא השכר, הנטו החודשי הוא **16,122 ש"ח**. העלאה של **2,000 ש"ח** מביאה את הנטו ל-**16,939 ש"ח**, תוספת של **817 ש"ח**.

<div class="sources-box">
  <strong>מקורות וקריאה נוספת:</strong>
  <ul>
    <li><a href="/post/סיכום_תלוש_השכר/">סיכום תלוש השכר – המדריך המלא לכל סעיפי התלוש</a></li>
    <li><a href="/post/מדרגות-מס-הכנסה/">מדרגות מס הכנסה – כמה נטו באמת נשאר מכל העלאה בשכר</a></li>
    <li><a href="/post/קרן-השתלמות/">קרן השתלמות – הטבת המס והשלכות הפקדה מעל התקרה</a></li>
    <li><a href="/calculators/espp/">מחשבון ESPP – חישוב רווח נטו ומס לתוכנית רכישת מניות</a></li>
    <li><a href="/calculators/rsu/">מחשבון RSU – חישוב מס לפי סעיף 102 ונטו לבנק</a></li>
  </ul>
</div>

<script src="/assets/js/tax_calc.js"></script>
<script src="/assets/js/salary_calculator.js"></script>
