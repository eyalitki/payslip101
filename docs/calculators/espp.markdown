---
layout: default
title: "מחשבון ESPP ומחשבון מס ESPP – חישוב רווח נטו ומס בישראל"
description: 'מחשבון ESPP אינטראקטיבי לחישוב הרווח נטו, מס ההכנסה, ביטוח לאומי, מס רווח הון (כולל מס יסף) ומנגנון בחירת השער הנמוך – 100% מקומי בדפדפן'
date: 2026-12-04 01:30:00 +0200
last_modified_at: 2026-12-04 16:16:00 +0200
permalink: /calculators/espp/
---

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "מחשבון ESPP ומחשבון מס ESPP בישראל",
  "url": "https://www.payslip101.info/calculators/espp/",
  "description": "מחשבון ESPP אינטראקטיבי לחישוב רווח נטו, מס שולי, ביטוח לאומי, מס רווח הון (25% בתוספת מס יסף לבעלי הכנסות גבוהות) והשפעה על התזרים החודשי בישראל",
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

**מחשבון ESPP בישראל** מאפשר לחשב תוך שניות כמה מניות תרכשו, כמה מס הכנסה וביטוח לאומי ינוכו מהטבת הרכישה, כמה מס רווח הון תשלמו במכירה, ומה יהיה הרווח הנקי בנטו – לפי מדרגות המס המעודכנות לשנת 2026. להסבר המעמיק על כל הכללים, ראו את [מדריך ESPP מפורט](/post/מענקי-מניות-לעובדים-espp/).

החישוב מניח שנת מס מלאה (ינואר–דצמבר) עם שכר חודשי קבוע ומכירה אחת של כל המניות שנרכשו בתקופה. כדי להעריך את תוספת מס ההכנסה, הביטוח הלאומי וביטוח הבריאות, החלק שמסווג כהכנסת עבודה נפרס שווה בשווה על פני 12 חודשים, בהתאם לברירות המחדל של מחשבון השכר.

<div class="calc-privacy">
  <strong>פרטיות וקוד פתוח:</strong> כל החישובים מתבצעים מקומית בדפדפן — הנתונים שלכם לא נשלחים לשום שרת.
  קוד המחשבון פתוח לבדיקה ואימות ב-GitHub:
  <a target="_blank" rel="noopener noreferrer" href="https://github.com/eyalitki/payslip101/blob/main/docs/assets/js/espp_calculator.js">espp_calculator.js</a> ·
  <a target="_blank" rel="noopener noreferrer" href="https://github.com/eyalitki/payslip101/blob/main/docs/assets/js/tax_calc.js">tax_calc.js</a> ·
  <a target="_blank" rel="noopener noreferrer" href="https://github.com/eyalitki/payslip101/blob/main/docs/assets/data/tax_constants.json">tax_constants.json</a>
</div>

<div class="calc-card">
  <form id="espp-calc-form" onsubmit="return false;">
    <div class="calc-grid">
      <div class="calc-field">
        <label for="espp-gross">שכר חודשי ברוטו לתנאים סוציאליים (ש"ח)</label>
        <input id="espp-gross" type="number" min="0" step="0.01" value="30000" required>
      </div>

      <div class="calc-field">
        <label for="espp-track">מסלול מיסוי בישראל</label>
        <select id="espp-track">
          <option value="no_trustee" selected>ללא נאמן – טופס 927 (הנפוץ בישראל)</option>
          <option value="trustee_102_24m">עם נאמן – סעיף 102 (החזקה של 24+ חודשים)</option>
          <option value="trustee_102_early">עם נאמן – סעיף 102 (מכירה לפני 24 חודשים)</option>
        </select>
      </div>

      <div class="calc-field">
        <label for="espp-contrib-pct">אחוז הפרשה מהברוטו (%)</label>
        <input id="espp-contrib-pct" type="number" min="0" max="25" step="any" value="15" required>
      </div>

      <div class="calc-field">
        <label for="espp-period-months">אורך תקופת הצבירה (חודשים)</label>
        <input id="espp-period-months" type="number" min="1" max="24" step="1" value="6" required>
      </div>

      <div class="calc-field">
        <label for="espp-discount-pct">אחוז הנחה בתוכנית (%)</label>
        <input id="espp-discount-pct" type="number" min="0" max="50" step="any" value="15" required>
      </div>

      <div class="calc-field">
        <label for="espp-usd-ils">שער דולר-שקל (USD/ILS)</label>
        <input id="espp-usd-ils" type="number" min="0.1" step="any" value="3.25" required>
      </div>

      <div class="calc-field">
        <label for="espp-start-price">שער המניה בתחילת התקופה ($)</label>
        <input id="espp-start-price" type="number" min="0.01" step="0.01" value="100" required>
      </div>

      <div class="calc-field">
        <label for="espp-purchase-price">שער המניה ביום הרכישה ($)</label>
        <input id="espp-purchase-price" type="number" min="0.01" step="0.01" value="120" required>
      </div>

      <div class="calc-field">
        <label for="espp-sale-price">שער המניה במכירה ($)</label>
        <input id="espp-sale-price" type="number" min="0" step="0.01" value="130" required>
      </div>

      <div class="calc-field">
        <label for="espp-surtax">מס יסף (הכנסות גבוהות מעל 721,560 ש"ח בשנה)</label>
        <select id="espp-surtax">
          <option value="auto" selected>אוטומטי לפי השכר השנתי והעסקה</option>
          <option value="none">ללא מס יסף (0%)</option>
          <option value="3pct">כולל מס יסף רגיל (+3%)</option>
          <option value="5pct_cg">כולל מס יסף הוני מוגדל (+3% פירותי / +5% הוני)</option>
        </select>
      </div>

      <div class="calc-field calc-field-full">
        <label>אפשרויות תוכנית ומיסוי</label>
        <div class="calc-checkbox-row">
          <input id="espp-lookback" type="checkbox" checked>
          <label for="espp-lookback" style="font-weight: normal; margin: 0;">כולל בחירת השער הנמוך בין תחילת וסוף התקופה</label>
        </div>
        <div class="calc-checkbox-row">
          <input id="espp-include-bl" type="checkbox" checked>
          <label for="espp-include-bl" style="font-weight: normal; margin: 0;">לכלול ביטוח לאומי וביטוח בריאות (עד לתקרה)</label>
        </div>
      </div>
    </div>
  </form>

  <div class="calc-warning calc-input-error" role="status" hidden>ערך חסר או לא תקין. בדקו את הערכים שהוזנו כדי לקבל תוצאה.</div>
  <div id="espp-irs-warning" class="calc-warning" hidden></div>
  <div id="espp-loss-warning" class="calc-warning" hidden></div>

  <div class="calc-results-grid" aria-live="polite">
    <div class="calc-stat calc-stat-primary">
      <span class="calc-stat-label">רווח נטו לאחר מס</span>
      <span id="res-espp-net-profit-ils" class="calc-stat-value">8,194 ש"ח</span>
      <span id="res-espp-net-profit-usd" class="calc-stat-sub">$2,521.08</span>
    </div>

    <div class="calc-stat">
      <span class="calc-stat-label">סה"כ מס משוער</span>
      <span id="res-espp-total-tax-ils" class="calc-stat-value">5,993 ש"ח</span>
      <span id="res-espp-total-tax-usd" class="calc-stat-sub">$1,843.92</span>
    </div>

    <div class="calc-stat">
      <span class="calc-stat-label">תשואה נטו על ההפקדה (ROI)</span>
      <span id="res-espp-roi" class="calc-stat-value">30.6%</span>
      <span class="calc-stat-sub">לפני עמלות מכירה/המרה</span>
    </div>
  </div>

  <div class="calc-breakdown">
    <div class="calc-breakdown-row">
      <span>מחיר רכישה בפועל למניה (אחרי הנחה / שער נמוך)</span>
      <strong id="res-espp-buy-price">$85.00</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>כמות מניות שנרכשה (ללא שברי מניות)</span>
      <strong id="res-espp-shares">97 מניות שלמות</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>סה"כ הפקדה לתקופה / ירידה חודשית בנטו</span>
      <strong><span id="res-espp-contrib-ils">27,000 ש"ח</span> (<span id="res-espp-monthly-cashflow">4,500 ש"ח</span> / חודש)</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>עלות המניות שנרכשו בפועל</span>
      <strong id="res-espp-actual-cost-ils">26,796 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>עודף שנותר מהפקדה (לא ניתן לרכוש שברי מניות – חוזר לעובד / מועבר לתקופה הבאה)</span>
      <strong><span id="res-espp-leftover-ils">204 ש"ח</span> (<span id="res-espp-leftover-usd">$62.69</span>)</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>מס על הכנסת עבודה (שיעור אפקטיבי: <span id="res-espp-ordinary-rate">47.17%</span>)</span>
      <strong id="res-espp-ordinary-tax-ils">5,205 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>מתוכו ביטוח לאומי וביטוח בריאות</span>
      <strong id="res-espp-insurance-ils">1,343 ש"ח</strong>
    </div>
    <div class="calc-breakdown-row">
      <span>מס רווח הון (שיעור אפקטיבי: <span id="res-espp-cg-rate">25.0%</span>)</span>
      <strong id="res-espp-cg-tax-ils">788 ש"ח</strong>
    </div>
  </div>
</div>

<div class="calc-sheets-cta">
  <a class="calc-cta-btn" target="_blank" rel="noopener noreferrer" href="https://docs.google.com/spreadsheets/d/1eLogjGp_J_lCY8TWdk6whWNCb-JdGE8FUvhvFUmmhX4/copy">להעתקת מחשבון תלוש השכר המלא (Google Sheets – 2026)</a>
  <span>רוצים לבדוק את השורה התחתונה של כל תלוש השכר, כולל פנסיה, קה"ש ונקודות זיכוי? <a target="_blank" rel="noopener noreferrer" href="https://drive.google.com/drive/folders/1JZmJg2pkD97mQ_fJOBcbuyMOiO_fFsCr?usp=sharing">לתיקיית הגיליונות (2018–2026)</a>.</span>
</div>

## איך מחושב המס במחשבון ESPP?

מסלול התוכנית קובע איזה חלק מהעסקה מסווג כהכנסת עבודה ואיזה חלק כרווח הון. על הכנסת העבודה מוצג ההפרש בין המסים והביטוח עם ההטבה ובלעדיה, בהנחת 2.25 נקודות זיכוי, קרן השתלמות על מלוא השכר וללא תוספות שכר או זקיפות שהוזנו בנפרד. במצב אוטומטי, מס היסף מחושב רק על ההכנסה שמעל הספים השנתיים. בחירה ידנית מחילה את תוספת מס היסף שנבחרה על מלוא הרכיב הרלוונטי בעסקה.

1. **ללא נאמן (טופס 927 – המסלול הנפוץ בארץ):** במועד רכישת המניות נוצר אירוע מס מיידי בתלוש השכר על פער ההטבה שבין מחיר השוק ביום הרכישה לבין מחיר הקנייה בפועל (כולל ההנחה ובחירת השער הנמוך בין תחילת וסוף התקופה). על הכנסת העבודה חלות מדרגות מס הכנסה ומדרגות הביטוח, עד לתקרת הביטוח החודשית של 51,910 ש"ח. עליית ערך נוספת מיום הרכישה ועד למכירה ממוסה ב-**25% מס רווח הון**, בתוספת מס יסף כשחל.
2. **עם נאמן לפי סעיף 102 (טופס 926):** אין אירוע מס בעת הרכישה, והמס נדחה למועד המכירה. אם המניות הוחזקו **24 חודשים ומעלה** ממועד הרכישה, ההטבה המקורית ממוסה כהכנסת עבודה והרווח שמעבר לשווי ביום הרכישה ממוסה ב-**25% מס רווח הון** (בתוספת 3%–5% מס יסף לבעלי הכנסות גבוהות). מכירה לפני תום 24 החודשים ממוסה במלואה כהכנסת עבודה.
3. **רכישת מניות שלמות והחזרת עודף:** תוכניות ESPP רוכשות **מניות שלמות בלבד** (עגל מטה). הסכום הקטן שלא הספיק למניה שלמה נוספת מוחזר לעובד בתלוש השכר הקרוב או מועבר לתקופת הצבירה הבאה, ולכן חישוב המס והרווח מתבסס על מספר המניות השלמות שנרכשו בפועל.

## דוגמה מספרית מלאה (ערכי ברירת המחדל)

* עובדת בשכר ברוטו של **30,000 ש"ח** בחודש מפרישה **15%** (4,500 ש"ח בחודש, סה"כ 27,000 ש"ח ב-6 חודשים, שהם $8,307.69 בשער 3.25).
* שער המניה עלה מ-$100 בתחילת התקופה ל-$120 ביום הרכישה. בזכות **בחירת השער הנמוך בין תחילת וסוף התקופה** והנחת 15%, מחיר הרכישה הוא **$85.00** ונרכשות **97 מניות שלמות** בעלות של **26,796 ש"ח** ($8,245), ונותר עודף של **204 ש"ח** ($62.69) שחוזר לעובדת.
* במכירה מיידית של 97 המניות במחיר $130 (ללא נאמן): הטבת הרכישה ($35 למניה) ממוסה בשיעור משולב של **47.17%** (35% מס הכנסה + 12.17% ביטוח לאומי/בריאות), והעלייה הנוספת מ-$120 ל-$130 ממוסה ב-**25% מס רווח הון** (ללא חבות מס יסף ברמת הכנסה זו; לבעלי הכנסות גבוהות עשויה להתווסף תוספת של 3%–5% מס יסף).
* סה"כ המס הוא כ-**5,993 ש"ח** (5,205 ש"ח מס פירותי + 788 ש"ח מס רווח הון), והרווח הנקי מהמניות שנשאר בכיס הוא **8,194 ש"ח** (**30.6% תשואה נטו** על הסכום שהושקע בפועל בחצי שנה).

<div class="sources-box">
  <strong>מקורות וקריאה נוספת:</strong>
  <ul>
    <li><a href="/post/מענקי-מניות-לעובדים-espp/">מדריך ESPP מפורט – כל הדוגמאות, התרשימים והחריגים</a></li>
    <li><a href="/post/מענקי-מניות-לעובדים-סעיף-102/">סעיף 102 לפקודת מס הכנסה – מדריך מיסוי מענקי מניות</a></li>
    <li><a href="/calculators/salary/">מחשבון שכר ברוטו לנטו</a></li>
    <li><a href="/calculators/rsu/">מחשבון RSU – חישוב מס ונטו למענקי מניות</a></li>
    <li><a target="_blank" rel="noopener noreferrer" href="https://www.nevo.co.il/law_html/law01/255_001.htm#Seif172">סעיף 102 לפקודת מס הכנסה (אתר נבו)</a></li>
  </ul>
</div>

<script src="/assets/js/tax_calc.js"></script>
<script src="/assets/js/espp_calculator.js"></script>
