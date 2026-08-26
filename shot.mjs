import puppeteer from 'puppeteer-core';
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args:['--no-sandbox','--window-size=1400,1000'] });
const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 1000 });
page.on('pageerror', e => console.log('[pageerror]', e.message));
page.on('console', m => { if(m.type()==='error') console.log('[console.error]', m.text().slice(0,200)); });
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle0', timeout: 30000 });

// click Контрагенти in sidebar
try {
  const clicked = await page.evaluate(() => {
    const els = [...document.querySelectorAll('button, [role=tab], a, div')];
    const el = els.find(e => e.textContent && e.textContent.trim().includes('Контраген') && e.textContent.trim().length < 30);
    if (el) { el.click(); return true; }
    return false;
  });
  await new Promise(r=>setTimeout(r,800));
} catch(e){ console.log('nav err', e.message); }

await page.screenshot({ path: '/tmp/cp_list.png', fullPage: true });

// open Add dialog
const opened = await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')];
  const b = btns.find(x => x.textContent && x.textContent.includes('Додати контрагента'));
  if (b) { b.click(); return true; } return false;
});
await new Promise(r=>setTimeout(r,800));
await page.screenshot({ path: '/tmp/cp_dialog.png', fullPage: true });

// also fill with user's sample data to see layout with real text
await page.evaluate(() => {
  const inputs = [...document.querySelectorAll('input, textarea')];
  const label = (el) => { const l = el.closest('.MuiFormControl-root'); return l ? (l.querySelector('label')?.textContent || '') : ''; };
  const setVal = (el, v) => {
    const proto = el instanceof HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const data = {
    'Юридичне найменування': 'ТОВАРИСТВО З ОБМЕЖЕНОЮ ВІДПОВІДАЛЬНІСТЮ «ГОТЕЛЬНО-КУРОРТНИЙ КОМПЛЕКС «КАРПАТИ»',
    'Скорочена назва': 'ГК «Карпати»',
    'Код ЄДРПОУ': '05311710',
    'ІПН': '053117113127',
    'Юридична адреса': 'Україна, 82200, Львівська обл., м. Трускавець, вул. Карпатська, 2',
    'Контактна особа': 'Петренко Оксана Василівна',
    'Телефон': '+380 51408',
    'Email': 'info@karpaty.travel',
  };
  inputs.forEach(el => {
    const l = label(el);
    for (const k in data) { if (l.includes(k)) { setVal(el, data[k]); break; } }
  });
});
await new Promise(r=>setTimeout(r,400));
await page.screenshot({ path: '/tmp/cp_dialog_filled.png', fullPage: true });

await browser.close();
console.log('done');
