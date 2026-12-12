import { chromium } from '@playwright/test';
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: edge, headless: true });
async function check(name, vp) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
  await page.fill('#email', process.env.SEED_ADMIN_EMAIL);
  await page.fill('#password', process.env.SEED_ADMIN_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL((u)=>!u.toString().includes('/login'), {timeout:15000});
  await page.waitForLoadState('networkidle').catch(()=>{});
  await page.waitForTimeout(800);
  const pages = ['/', '/products', '/products/new', '/inventory', '/sales', '/analytics'];
  for (const p of pages) {
    await page.goto('http://localhost:5173'+p, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(900);
    const overflow = await page.evaluate(() => {
      const el = document.documentElement;
      return {sw: el.scrollWidth, cw: el.clientWidth, overflow: el.scrollWidth - el.clientWidth, url: location.pathname};
    });
    console.log(name, overflow.url, 'overflow=', overflow.overflow, 'sw=', overflow.sw, 'cw=', overflow.cw);
  }
  await ctx.close();
}
await check('desktop', {width:1440,height:900});
await check('tablet', {width:768,height:1024});
await check('mobile', {width:390,height:844});
await browser.close();
