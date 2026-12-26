<div dir="rtl">

<p align="center">
  <img src="./assets/img/icon-128.png" alt="CSS Layout Hack Logo" width="84" height="84" />
</p>

# CSS Layout Hack — بازرس بصری لایه‌ها و چیدمان CSS

![Version](https://img.shields.io/badge/version-3.0.0-ea580c?style=flat-square)
![Manifest](https://img.shields.io/badge/Manifest-V3-0f172a?style=flat-square)
![Privacy](https://img.shields.io/badge/Privacy-100%25%20Local%20%7C%20Zero%20Tracking-059669?style=flat-square)
![Design System](https://img.shields.io/badge/UI-Rava%20CRM%20Design%20System-ea580c?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-334155?style=flat-square)

افزونه‌ی متن‌باز، فوق‌سریع و امن برای مرورگرهای مبتنی بر Chromium (**Chrome، Edge، Brave، Arc، Opera**) که ساختار لایه‌ها، حاشیه‌ها، عمق درخت DOM، مقادیر `z-index` و سرریزهای افقی (Horizontal Overflow) هر وب‌سایت را به‌صورت آنی، دقیق و بدون برهم‌زدن DOM صفحه نمایش می‌دهد.

> **نسخه ۳.۰.۰** با بازنویسی کامل موتور تزریق و بازرسی برای حداکثر سرعت و امنیت (رفع کامل باگ‌های نسخه ۲، حذف سلکتورهای سنگین و Layout Thrashing، استفاده از Shadow DOM ایزوله و `chrome.scripting.insertCSS`) و طراحی کاملاً جدید پاپ‌آپ بر پایه‌ی **دیزاین سیستم سی‌آرام روا (Rava CRM)** منتشر شده است.

---

## فهرست مطالب

- [معرفی](#معرفی)
- [کاربردها و مخاطبان](#کاربردها-و-مخاطبان)
- [ویژگی‌ها و امکانات کلیدی](#ویژگیها-و-امکانات-کلیدی)
- [راهنمای نصب](#راهنمای-نصب)
- [راهنمای استفاده و تنظیمات](#راهنمای-استفاده-و-تنظیمات)
- [معماری فنی و بهینه‌سازی عملکرد](#معماری-فنی-و-بهینهسازی-عملکرد)
- [امنیت و حریم خصوصی](#امنیت-و-حریم-خصوصی)
- [عیب‌یابی و اجرای تست‌ها](#عیبیابی-و-اجرای-تستها)
- [تاریخچه تغییرات (Changelog)](#تاریخچه-تغییرات-changelog)
- [مشارکت، پشتیبانی و مجوز](#مشارکت-پشتیبانی-و-مجوز)
- [English Documentation](#english-documentation)

---

## معرفی

در طراحی رابط کاربری (UI) و پیاده‌سازی فرانت‌اند، تشخیص دقیق مرز عناصر، سلسله‌مراتب کانتینرها، علت ایجاد اسکرول افقی ناخواسته یا تداخل لایه‌های `z-index` معمولاً نیازمند باز کردن DevTools و بررسی تک‌تک گره‌های DOM است.

**CSS Layout Hack** این فرآیند را به **یک کلیک یا یک کلید میانبر (`Alt+Shift+L`)** کاهش می‌دهد. افزونه تنها در همان تب فعال و به‌صورت درخواستی (On-Demand) اجرا می‌شود، بدون آنکه روی سرعت تب‌های دیگر اثری بگذارد یا کوچک‌ترین تغییری در ساختار فرزندان DOM سایت (مانند React، Vue یا Next.js) ایجاد کند.

---

## کاربردها و مخاطبان

| گروه کاربری | کاربرد و مزیت کلیدی |
| --- | --- |
| **برنامه‌نویسان فرانت‌اند (Front-end Developers)** | شناسایی سریع مشکلات Grid/Flexbox، ترازبندی کانتینرها، یافتن فوری عنصر عامل اسکرول افقی (Overflow Detector) و بررسی دقیق `margin`/`padding` با بازرس شناور. |
| **طراحان رابط و تجربه کاربری (UI/UX Designers)** | بررسی تطابق پیاده‌سازی نهایی با طرح (Design QA)، مشاهده سلسله‌مراتب بلوک‌ها در حالت «خطوط تنها (Wireframe)» بدون تغییر رنگ‌های اصلی سایت و کنترل فواصل بصری. |
| **تسترهای QA و واکنش‌گرایی (Responsive Testing)** | بررسی شکستگی چیدمان در عرض‌های مختلف موبایل و دسکتاپ، تشخیص لایه‌های پوشاننده (Modal/Header/Tooltip) با نشانگرهای زنده `z-index`. |
| **مدرسان و دانشجویان وب** | نمایش عینی ساختار درخت DOM و تفاوت تگ‌های معنایی HTML (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`) روی وب‌سایت‌های واقعی. |

---

## ویژگی‌ها و امکانات کلیدی

- **سه حالت هوشمند رنگ‌بندی لایه‌ها:**
  - **عمق لایه‌ها (Depth Layers):** رنگ‌بندی سلسله‌مراتبی لایه‌ها با پالت خوانا و متمایز (با محوریت نارنجی روا) و حفظ کامل خوانایی متن صفحه.
  - **معنایی (Semantic):** تفکیک رنگی بر اساس نقش تگ‌های HTML (ساختار اصلی، کانتینرها، عناصر تعاملی، رسانه و تایپوگرافی).
  - **خطوط تنها (Wireframe):** نمایش صرفاً خطوط مرزی بدون رنگ پس‌زمینه، ایده‌آل برای بازبینی طراحی بدون دستکاری پالت رنگی سایت.
- **بازرس شناور عناصر (Live Hover Inspector):** با حرکت ماوس روی هر عنصر، کادر دقیق Box Model (عنصر + حاشیه Margin) همراه با کارت اطلاعاتی شامل سلکتور (`tag#id.class`)، ابعاد دقیق (`W × H px`)، `display`، `position`، `z-index`، اندازه فونت و خلاصه `padding`/`margin` نمایش داده می‌شود.
- **نشانگرهای Z-Index بدون دستکاری DOM:** برخلاف نسخه‌های قدیمی که تگ `<span>` به داخل عناصر صفحه تزریق می‌کردند، در نسخه ۳ تمامی نشانگرهای `z-index` درون یک **Shadow DOM بسته و ایزوله** نمایش داده می‌شوند و هیچ تداخلی با فریم‌ورک‌های SPA (React/Vue/Next.js) ندارند.
- **تشخیص خودکار سرریز افقی (Horizontal Overflow Detector):** عناصری را که بدون برش والد از عرض پنجره (`viewport`) بیرون زده‌اند و باعث اسکرول افقی ناخواسته می‌شوند، با کادر قرمز نقطه‌چین و برچسب میزان سرریز (`Overflow +Npx`) برجسته می‌کند.
- **تنظیم لحظه‌ای ضخامت خطوط و شفافیت:** کنترل دقیق ضخامت خطوط (`1px` تا `3px`) و شفافیت رنگ لایه‌ها (`0%` تا `25%`) با اعمال آنی و بدون پرش بصری روی تب فعال.
- **وضعیت مستقل برای هر تب (Per-Tab State) + بج زنده:** فعال کردن افزونه در یک تب تاثیری روی تب‌های دیگر ندارد؛ روی آیکون افزونه بج نارنجی `ON` نمایش داده می‌شود و با بازخوانی یا بستن تب به‌صورت خودکار پاکسازی می‌گردد.
- **کلید میانبر سریع (`Alt+Shift+L`):** روشن و خاموش کردن سریع لایه بازرسی بدون حتی نیاز به باز کردن پاپ‌آپ.
- **رابط کاربری بر اساس دیزاین سیستم سی‌آرام روا (Rava CRM):**
  - فونت استاندارد و محلی **وزیرمتن (`Vazirmatn` 500/700/900)** بدون هیچ درخواست اینترنتی به CDN
  - پالت رنگی نارنجی روا (`#ea580c`) و خنثی‌های Slate
  - پشتیبانی کامل از حالت **روشن و تاریک (Light / Dark Mode)**
  - رابط **دوزبانه فارسی (`RTL`) و انگلیسی (`LTR`)** با یک کلیک
  - دسترس‌پذیری استاندارد (**WAI-ARIA**، ناوبری با صفحه‌کلید و احترام به `prefers-reduced-motion`)

---

## راهنمای نصب

### روش اول: نصب دستی از سورس GitHub (حالت توسعه‌دهنده)

1. مخزن را کلون کنید یا فایل ZIP آن را دانلود و استخراج نمایید:
   ```bash
   git clone https://github.com/inforastegar/css-layout-hack-extension.git
   ```
2. در مرورگر Chrome (یا Edge / Brave / Arc) نشانی زیر را در نوار آدرس باز کنید:
   ```text
   chrome://extensions
   ```
3. از گوشه‌ی بالا، گزینه‌ی **Developer mode** (حالت توسعه‌دهنده) را فعال کنید.
4. روی دکمه‌ی **Load unpacked** (بارگذاری اکستنشن بازشده) کلیک کرده و پوشه‌ی `css-layout-hack-extension` (حاوی فایل `manifest.json`) را انتخاب کنید.
5. برای دسترسی سریع‌تر، آیکون افزونه را از بخش Extensions در نوار ابزار مرورگر **Pin** کنید.

### روش دوم: نصب از Chrome Web Store

در صورت نصب از فروشگاه رسمی کروم، روی دکمه‌ی **Add to Chrome** کلیک کنید تا افزونه به‌صورت خودکار نصب و همواره به‌روز نگه داشته شود.

---

## راهنمای استفاده و تنظیمات

پس از باز کردن هر وب‌سایت، روی آیکون **CSS Layout Hack** کلیک کنید یا کلید ترکیبی `Alt+Shift+L` را فشار دهید:

| بخش در پاپ‌آپ | کاربرد و عملکرد |
| --- | --- |
| **دکمه‌های هدر (`EN/فا` و پوسته)** | تغییر فوری زبان پاپ‌آپ بین فارسی و انگلیسی و جابه‌جایی بین پوسته **روشن** و **تاریک**. |
| **نوار وضعیت تب فعال** | نام دامنه، وضعیت اتصال (`فعال` / `آماده` / `صفحه محافظت‌شده`) و آمار زنده (تعداد عناصر، لایه‌های `z-index` یا تعداد سرریزهای افقی) را نشان می‌دهد. |
| **کلید اصلی (نمایش لایه‌های چیدمان)** | لایه‌های CSS و ابزارهای بازرسی را **فقط در تب فعلی** فعال یا غیرفعال می‌کند. با خاموش کردن، تمام استایل‌ها، Shadow DOM و شنونده‌های رویداد به‌طور کامل حذف می‌شوند. |
| **حالت رنگ‌بندی لایه‌ها** | انتخاب بین **عمق لایه‌ها**، **معنایی** و **خطوط تنها (Wireframe)** همراه با راهنمای رنگ (Legend) زنده. از کلیدهای جهت‌نما (`←` / `→`) هم پشتیبانی می‌کند. |
| **ضخامت خطوط (`1px`–`3px`)** | تنظیم ضخامت خطوط مرزی عناصر به‌صورت زنده. |
| **شفافیت پس‌زمینه (`0%`–`25%`)** | تنظیم شدت رنگ پس‌زمینه لایه‌ها (در حالت «خطوط تنها» به‌طور خودکار غیرفعال و صفر می‌شود). |
| **بازرس شناور عناصر (Hover)** | نمایش زنده مشخصات عنصر زیر نشانگر ماوس (تگ، کلاس، ابعاد، `display`، `position`، `z-index`، `padding` و `margin`). |
| **نشانگرهای Z-Index** | نمایش برچسب‌های عددی برای عناصر دارای `z-index` مشخص در محدوده دید (Viewport) بدون تغییر در DOM صفحه. |
| **تشخیص سرریز افقی (Overflow)** | کشف و کادربندی عناصری که عرض صفحه را می‌شکنند و اسکرول افقی ایجاد می‌کنند. |
| **دکمه بازنشانی (Reset)** | بازگرداندن سریع همه تنظیمات نمایش و ابزارها به مقادیر استاندارد پیش‌فرض. |

### شخصی‌سازی کلید میانبر

برای تغییر کلید میانبر پیش‌فرض (`Alt+Shift+L`)، در مرورگر به آدرس `chrome://extensions/shortcuts` بروید و کلید دلخواه خود را برای **CSS Layout Hack** تنظیم کنید.

---

## معماری فنی و بهینه‌سازی عملکرد

### ساختار پوشه‌ها و فایل‌ها

```text
css-layout-hack-extension/
├── manifest.json            # پیکربندی Manifest V3، مجوزهای حداقلی، CSP سخت‌گیرانه و کلید میانبر
├── background.js            # Service Worker رویدادمحور برای مدیریت وضعیت هر تب، تزریق CSP-Safe و بج
├── content.js               # موتور بازرسی درون Shadow DOM بسته (Hover، Z-Index و Overflow)
├── lib/
│   └── config.js            # اسکیمای تنظیمات، اعتبارسنجی سخت‌گیرانه، بررسی URL و سازنده CSS بهینه
├── popup.html               # ساختار معنایی و دسترس‌پذیر پاپ‌آپ (دیزاین سیستم روا)
├── popup.css                # توکن‌های طراحی Rava CRM، پوسته روشن/تاریک و فونت محلی Vazirmatn
├── popup.js                 # کنترلر پاپ‌آپ، همگام‌سازی زنده با تب فعال و سیستم دوزبانه (FA/EN)
├── assets/
│   ├── fonts/               # فایل‌های محلی Vazirmatn (Medium / Bold / Black)
│   └── img/                 # آیکون‌های باکیفیت در ابعاد استاندارد (16 / 32 / 48 / 128 / 512)
├── tests/
│   └── verify.mjs           # مجموعه تست‌های خودکار امنیت، عملکرد، تنظیمات و i18n با Node.js
├── .gitignore               # حذف فایل‌های سیستمی مانند .DS_Store از مخزن
├── LICENSE                  # مجوز MIT
└── README.md                # مستندات کامل فارسی و انگلیسی
```

### مقایسه‌ی مهندسی و بهینه‌سازی‌ها (نسخه ۲.۲.۲ در برابر ۳.۰.۰)

| معیار | نسخه قدیمی (`v2.2.2`) | نسخه جدید (`v3.0.0`) |
| --- | --- | --- |
| **عملکرد سلکتورهای CSS** | ۹ سطح سلکتور تو در توی `* * * * * * * * *` با پیچیدگی نمایی در Style Recalculation | سلکتورهای مستقیم فرزند `body > *` با بررسی `O(1)` بدون Backtracking + `outline-offset: -1px` |
| **تأثیر بر Reflow و حافظه** | خواندن `getComputedStyle` و `appendChild` داخل یک حلقه (Layout Thrashing شدید) + نشت `<style>` در `<head>` | الگوی سخت‌گیرانه **Read-Then-Write** + کش کردن `WeakMap` + محدودسازی Viewport + همگام‌سازی با `requestAnimationFrame` |
| **ایزوله‌سازی DOM صفحه** | تزریق مستقیم `<span>` به داخل عناصر سایت (اختلال در React/Vue و `:last-child`) | **Shadow DOM بسته (`mode: 'closed'`)** + `adoptedStyleSheets` — صفر تغییر در فرزندان DOM سایت |
| **سازگاری با CSP سخت‌گیرانه** | تزریق تگ `<style>` درون‌خطی (مسدودشدنی در سایت‌های با CSP سخت‌گیرانه) | تزریق و حذف رسمی از طریق `chrome.scripting.insertCSS` / `removeCSS` (کاملاً سازگار با CSP) |
| **مدیریت وضعیت تب‌ها** | باگ `result.buttonOn && false` (همیشه خاموش!) و وضعیت سراسری بدون `currentWindow` | وضعیت مستقل به ازای هر تب در `chrome.storage.session` + بررسی زنده DOM + بج نارنجی per-tab |
| **خوانایی صفحه** | اجبار `color: #0f0 !important` (متن سبز فسفری ناخوانا روی همه سایت‌ها) | عدم دستکاری رنگ متن؛ تفکیک هوشمند با `outline` و شفافیت قابل تنظیم |
| **مصرف در حالت بیکاری** | — | **صفر CPU و صفر رم** در تب‌های دیگر (تزریق صرفاً On-Demand با `activeTab`) |

---

## امنیت و حریم خصوصی

حریم خصوصی و امنیت کاربر اصل اول در طراحی **CSS Layout Hack** است:

### ۱. حداقل مجوز ممکن (Least Privilege)

| مجوز در `manifest.json` | علت دقیق و شفاف |
| --- | --- |
| `activeTab` | دسترسی موقت **فقط به تب فعلی** و **تنها زمانی که خود کاربر** روی آیکون کلیک کند یا کلید میانبر را بزند. افزونه هیچ دسترسی به تاریخچه مرور، تب‌های دیگر یا سایر سایت‌ها (`<all_urls>`) ندارد. |
| `scripting` | برای تزریق و حذف امن CSS لایه‌ها (`insertCSS`/`removeCSS`) و اجرای موتور بازرسی درخواستی روی تب فعال. |
| `storage` | صرفاً برای ذخیره محلی تنظیمات ظاهری کاربر (حالت رنگ‌بندی، ضخامت خطوط، شفافیت، زبان و پوسته) روی دستگاه خودش. |

### ۲. سخت‌سازی امنیتی کد

- **سیاست امنیتی سخت‌گیرانه (`CSP`):** تعریف صریح `script-src 'self'; object-src 'none'; style-src 'self'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none';` در `manifest.json`.
- **حذف کامل الگوهای ناامن XSS:** صفر استفاده از `innerHTML`، `outerHTML`، `insertAdjacentHTML`، `eval` یا `new Function` در کل پروژه؛ تمام عناصر صرفاً با DOM API و `textContent` ساخته می‌شوند.
- **مقاوم در برابر CSS Injection:** تمام ورودی‌های ذخیره‌شده پیش از تولید CSS در `lib/config.js` اعتبارسنجی، به مقادیر مجاز محدود (Clamp/Allowlist) و نرمال‌سازی می‌شوند.
- **احراز هویت پیام‌های داخلی:** تمامی شنونده‌های `chrome.runtime.onMessage` پیش از پردازش، `sender.id === chrome.runtime.id` را بررسی می‌کنند.
- **محافظت در برابر Reverse Tabnabbing:** تمام لینک‌های خارجی دارای `rel="noopener noreferrer"` هستند.
- **ایزوله‌سازی محیط صفحه:** استفاده از Closed Shadow DOM و IIFE در Isolated World مانع هرگونه تداخل یا دسترسی اسکریپت‌های صفحه میزبان به افزونه می‌شود.
- **بدون تب ناخواسته پس از نصب:** برخلاف نسخه قدیمی، هنگام نصب هیچ صفحه یا تب تبلیغاتی باز نمی‌شود.

### ۳. سیاست حفظ حریم خصوصی (Privacy Policy)

- **جمع‌آوری داده:** صفر. این افزونه هیچ‌گونه داده شخصی، نشانی وب‌سایت، محتوای صفحه، کوکی یا آمار استفاده (Analytics/Telemetry) جمع‌آوری، ذخیره یا ارسال نمی‌کند.
- **ارتباطات شبکه‌ای:** صفر. فونت‌های `Vazirmatn` به‌صورت کامل و محلی داخل بسته افزونه قرار دارند و هیچ درخواستی به هیچ سرور خارجی یا CDN ارسال نمی‌شود.
- **ذخیره‌سازی محلی:** تنها تنظیمات ترجیحی شما در `chrome.storage.local` مرورگر خودتان باقی می‌ماند و با حذف افزونه به‌طور کامل پاک می‌شود.
- **تماس در خصوص حریم خصوصی:** برای هرگونه پرسش یا گزارش امنیتی از طریق ایمیل `support@rastegar.info` یا بخش [GitHub Issues](https://github.com/inforastegar/css-layout-hack-extension/issues) در ارتباط باشید.

---

## عیب‌یابی و اجرای تست‌ها

### مشکلات رایج

- **کلید اصلی روی برخی صفحات غیرفعال است:** مرورگرهای مبتنی بر Chromium به‌دلیل سیاست‌های امنیتی، اجرای اسکریپت را روی صفحات داخلی (`chrome://`، `edge://`، تب جدید `New Tab` و فروشگاه Chrome Web Store) مسدود می‌کنند. پاپ‌آپ این وضعیت را به‌وضوح اطلاع می‌دهد؛ کافی است روی هر وب‌سایت معمولی امتحان کنید.
- **عدم عملکرد روی فایل‌های محلی (`file://`):** برای استفاده روی فایل‌های HTML محلی روی سیستم خود، در صفحه `chrome://extensions` وارد جزئیات **CSS Layout Hack** شوید و گزینه‌ی **Allow access to file URLs** را فعال کنید.
- **پس از بازخوانی صفحه (Reload) خطوط محو شدند:** این رفتار عمدی است تا پس از ناوبری، وضعیت صفحه و افزونه همیشه همگام باشند؛ کافی است با `Alt+Shift+L` دوباره فعال کنید.

### اجرای مجموعه تست‌های خودکار

برای بررسی خودکار سلامت `manifest.json`، قواعد امنیتی، عملکرد CSS، نرمال‌سازی تنظیمات، تطابق کلیدهای دوزبانه (FA/EN) و ایزوله‌سازی موتور DOM، دستور زیر را با Node.js (نسخه ۱۸ یا بالاتر) اجرا کنید:

```bash
node tests/verify.mjs
```

---

## تاریخچه تغییرات (Changelog)

### نسخه `3.0.0`
- **طراحی مجدد کامل پاپ‌آپ با دیزاین سیستم سی‌آرام روا (Rava CRM):** پالت نارنجی روا، خنثی‌های Slate، فونت محلی `Vazirmatn`، حالت روشن و تاریک (Light/Dark) و پشتیبانی دوزبانه (فارسی/انگلیسی).
- **رفع کامل باگ‌های نسخه ۲:** اصلاح باگ دائمی خاموش‌شدن (`result.buttonOn && false`)، افزودن `currentWindow: true`، مدیریت صفحات محافظت‌شده (`chrome://` و Web Store)، اصلاح مسیرهای شکسته فونت و تصویر، و پیاده‌سازی وضعیت مستقل per-tab با بج زنده.
- **بهینه‌سازی چشمگیر عملکرد:** جایگزینی سلکتورهای سنگین `* * * * * * * * *` با سلکتورهای مستقیم `body > *`، حذف کامل Layout Thrashing با الگوی Read-Then-Write و `requestAnimationFrame`.
- **سخت‌سازی امنیتی:** حذف کامل `innerHTML`، افزودن CSP سخت‌گیرانه، `rel="noopener noreferrer"`، اعتبارسنجی تمام تنظیمات و پیام‌های داخلی، مهاجرت به `chrome.scripting.insertCSS` و حذف باز کردن تب ناخواسته پس از نصب.
- **امکانات جدید توسعه‌دهندگان:** سه حالت رنگ‌بندی (عمق، معنایی، Wireframe)، بازرس شناور Box Model، نشانگرهای Z-Index درون Shadow DOM بسته، تشخیص سرریز افقی (Overflow Detector) و کلید میانبر `Alt+Shift+L`.

### نسخه‌های پیشین (`2.2.2` و قبل)
- نسخه اولیه نمایش خطوط و رنگ‌بندی لایه‌ها و نشانگر ساده `z-index`.

---

## مشارکت، پشتیبانی و مجوز

مشارکت شما از طریق ارسال **Issue** یا **Pull Request** در مخزن گیت‌هاب مایه خوشحالی است:

- **مخزن پروژه:** [github.com/inforastegar/css-layout-hack-extension](https://github.com/inforastegar/css-layout-hack-extension)
- **گزارش خطا و پیشنهاد ویژگی:** [GitHub Issues](https://github.com/inforastegar/css-layout-hack-extension/issues)
- **وب‌سایت توسعه‌دهنده:** [rastegar.info](https://rastegar.info)
- **ایمیل پشتیبانی:** `support@rastegar.info`
- **مجوز انتشار:** منتشر شده تحت مجوز آزاد [MIT License](./LICENSE)

</div>

---

## English Documentation

<p>
  <strong>CSS Layout Hack</strong> is a fast, privacy-first, open-source Chrome extension (Manifest V3) built for UI/UX designers, front-end engineers, and QA testers. With a single click or keyboard shortcut (<code>Alt+Shift+L</code>), it visualizes DOM layer structure, inspects box models on hover, reveals stacking contexts (<code>z-index</code>), and detects horizontal overflow—without mutating the host page DOM or making a single network request.
</p>

### Key Features

- **Three Visualization Modes:**
  - **Depth Layers:** High-contrast hierarchical color-coding using fast direct-child (`body > *`) CSS combinators while preserving text legibility.
  - **Semantic:** Color-codes elements by HTML role (landmarks, containers, interactive controls, media, and typography).
  - **Wireframe:** Pure outlines with zero background tint so brand colors remain untouched.
- **Live Hover Box-Model Inspector:** Displays element selector (`tag#id.class`), rendered dimensions (`W × H px`), margin/padding summary, `display`, `position`, `z-index`, and font size in a smart viewport-clamped tooltip.
- **Non-Invasive Z-Index Badges:** Rendered inside a **closed Shadow DOM** overlay with `adoptedStyleSheets`—zero mutations to React/Vue/Next.js DOM trees and zero `:last-child` breakage.
- **Horizontal Overflow Detector:** Finds and highlights unclipped elements extending past `documentElement.clientWidth` (`Overflow +Npx`).
- **Live Controls & Per-Tab Isolation:** Real-time outline thickness (`1px`–`3px`), fill opacity (`0%`–`25%`), per-tab active state with a Rava Orange `ON` toolbar badge, and instant toggle via `Alt+Shift+L`.
- **Rava CRM Design System UI:** Built with locally bundled `Vazirmatn` typography, Rava Orange + Tailwind Slate tokens, Light & Dark modes, bilingual Persian (`RTL`) / English (`LTR`) switcher, and WAI-ARIA keyboard accessibility.

### Installation (Developer Mode)

```bash
git clone https://github.com/inforastegar/css-layout-hack-extension.git
```

1. Open `chrome://extensions` in Chrome, Edge, Brave, Arc, or Opera.
2. Enable **Developer mode** in the top corner.
3. Click **Load unpacked** and select the `css-layout-hack-extension` directory.
4. Pin **CSS Layout Hack** to your toolbar and press `Alt+Shift+L` on any webpage.

### Security & Privacy Policy

- **Zero Data Collection & Zero Network Requests:** All processing happens 100% locally in your browser. No analytics, no telemetry, no remote fonts or CDNs, and no unsolicited tabs on install.
- **Minimal Permissions:** Uses only `activeTab` (temporary access to the current tab only when explicitly triggered), `scripting` (CSP-safe `insertCSS`/`removeCSS` and on-demand inspector injection), and `storage` (local preferences only).
- **Hardened Codebase:** Strict MV3 Content Security Policy, zero `innerHTML`/`eval`, allowlisted settings sanitization against CSS injection, strict `sender.id` message validation, and `rel="noopener noreferrer"` on external links.

### Running Automated Verification Tests

```bash
node tests/verify.mjs
```

### Contact & License

- **Repository:** [https://github.com/inforastegar/css-layout-hack-extension](https://github.com/inforastegar/css-layout-hack-extension)
- **Website:** [https://rastegar.info](https://rastegar.info)
- **Support:** `support@rastegar.info`
- **License:** [MIT](./LICENSE)
