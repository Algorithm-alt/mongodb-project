import { chromium } from '@playwright/test';
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: edge, headless: true });
const ctx = await browser.newContext({ viewport: {width:390,height:844} });
const page = await ctx.newPage();
await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
await page.fill('#email', process.env.SEED_ADMIN_EMAIL);
await page.fill('#password', process.env.SEED_ADMIN_PASSWORD);
await page.click('button[type="submit"]');
await page.waitForURL((u)=>!u.toString().includes('/login'), {timeout:15000});
await page.waitForLoadState('networkidle').catch(()=>{});
for (const p of ['/', '/inventory']) {
  await page.goto('http://localhost:5173'+p, {waitUntil:'domcontentloaded'});
  await page.waitForTimeout(1000);
  const offenders = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    return [...document.querySelectorAll('body *')].filter(el=>{
      const r=el.getBoundingClientRect(); return r.width>0 && (r.right>vw+1 || r.left < -1);
    }).slice(0,10).map(el=>{ const r=el.getBoundingClientRect(); return {tag:el.tagName.toLowerCase(), cls:(el.className&&el.className.toString().slice(0,60))||'', left:r.left, right:r.right, width:r.width}; });
  });
  console.log('PAGE', p);
  console.log(JSON.stringify(offenders,null,2));
}
await browser.close();
