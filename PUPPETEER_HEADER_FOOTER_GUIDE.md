# ساختار استاندارد Header و Footer برای Puppeteer

بهترین خروجی برای استفاده مستقیم در Puppeteer یک **HTML Fragment مستقل و Responsive** است؛ نه خروجی canvas با مختصات `absolute` و اندازه ثابت.

## قرارداد پیشنهادی

کدی که Header و Footer را تولید می‌کند باید:

- عرض عنصر ریشه را `100%` قرار دهد.
- ارتفاع را با واحد `mm` مشخص کند.
- تمام CSS را داخل خود فایل قرار دهد.
- فونت را با Base64 داخل `@font-face` قرار دهد.
- عکس و لوگو را به‌صورت Base64 یا SVG inline قرار دهد.
- از `zoom`، `transform: scale` و عرض ثابت خودداری کند.
- از عناصر absolute خارج از محدوده استفاده نکند.
- از JavaScript استفاده نکند.
- به استایل صفحه اصلی وابسته نباشد؛ Header و Footer در محیط جداگانه رندر می‌شوند.

## ساختار استاندارد Header

```html
<style>
  @font-face {
    font-family: "Vazirmatn";
    src: url("data:font/woff2;base64,FONT_BASE64_HERE") format("woff2");
    font-weight: 100 900;
  }

  * {
    box-sizing: border-box;
  }

  html,
  body {
    width: 100%;
    margin: 0;
    padding: 0;
  }

  .pdf-header {
    width: 100%;
    height: 30mm;
    padding: 3mm 12mm 2mm;
    direction: rtl;
    font-family: "Vazirmatn", Tahoma, sans-serif;
    background: #fff;
    color: #313531;
  }

  .pdf-header__content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 21mm;
  }

  .pdf-header__logo {
    display: block;
    max-width: 45mm;
    max-height: 14mm;
    object-fit: contain;
  }

  .pdf-header__line {
    position: relative;
    width: 100%;
    height: 1px;
    margin-top: 2mm;
    background: #d3cec5;
  }

  .pdf-header__line::after {
    content: "";
    position: absolute;
    top: -1mm;
    left: 50%;
    width: 34mm;
    height: 2mm;
    transform: translateX(-50%);
    background: #d6af66;
  }
</style>

<header class="pdf-header" lang="fa" dir="rtl">
  <div class="pdf-header__content">
    <img
      class="pdf-header__logo"
      src="data:image/png;base64,LOGO_BASE64_HERE"
      alt="DENIZ"
    />

    <div class="pdf-header__line"></div>
  </div>
</header>
```

اگر لوگو متنی است، به‌جای عکس می‌توان از این ساختار استفاده کرد:

```html
<div class="pdf-header__brand">DENIZ</div>
<div class="pdf-header__subtitle">پالایش پادیوم</div>
```

## ساختار استاندارد Footer

```html
<style>
  @font-face {
    font-family: "Vazirmatn";
    src: url("data:font/woff2;base64,FONT_BASE64_HERE") format("woff2");
    font-weight: 100 900;
  }

  * {
    box-sizing: border-box;
  }

  html,
  body {
    width: 100%;
    margin: 0;
    padding: 0;
  }

  .pdf-footer {
    width: 100%;
    height: 16mm;
    padding: 2mm 12mm;
    direction: rtl;
    font-family: "Vazirmatn", Tahoma, sans-serif;
    background: #fff;
    color: #64748b;
  }

  .pdf-footer__line {
    width: 100%;
    height: 1px;
    margin-bottom: 2mm;
    background: #d3cec5;
  }

  .pdf-footer__content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 9px;
  }

  .pdf-footer__pages {
    direction: rtl;
    white-space: nowrap;
  }
</style>

<footer class="pdf-footer" lang="fa" dir="rtl">
  <div class="pdf-footer__line"></div>

  <div class="pdf-footer__content">
    <span>پالایش پادیوم</span>

    <span class="pdf-footer__pages">
      صفحه
      <span class="pageNumber"></span>
      از
      <span class="totalPages"></span>
    </span>
  </div>
</footer>
```

## متغیرهای داخلی Puppeteer

Puppeteer کلاس‌های زیر را هنگام ساخت PDF مقداردهی می‌کند:

```html
<span class="pageNumber"></span>
<span class="totalPages"></span>
<span class="date"></span>
<span class="title"></span>
<span class="url"></span>
```

## تنظیمات هماهنگ Puppeteer

```ts
await page.pdf({
  format: paperSize,
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: headerHtml,
  footerTemplate: footerHtml,
  margin: {
    top: '30mm',
    bottom: '16mm',
    right: '12mm',
    left: '12mm',
  },
});
```

در محتوای اصلی نباید دوباره padding افقی قرار داده شود:

```css
body {
  margin: 0;
  padding: 0;
}
```

## موارد ممنوع در خروجی

از ساختاری مشابه موارد زیر استفاده نشود:

```css
width: 630px;
height: 145px;
height: 891px;
zoom: 4;
inset: -43px 0 auto;
transform: translate(...);
container-type: inline-size;
position: absolute;
```

فونت نیز نباید داخل SVG مخفی قرار بگیرد:

```html
<svg style="display: none">
  <style>
    @font-face {
      /* font */
    }
  </style>
</svg>
```

در عوض باید مستقیماً در HTML قرار بگیرد:

```html
<style>
  @font-face {
    /* font */
  }
</style>
```

## اندازه‌های نهایی پیشنهادی

| بخش | ارتفاع | فاصله افقی |
|---|---:|---:|
| Header | `30mm` | `12mm` |
| Footer | `16mm` | `12mm` |
| Content | خودکار | از طریق margin پیاده‌سازی شود |

این ساختار بدون تغییر روی کاغذهای A4 و A5 قابل استفاده است.
