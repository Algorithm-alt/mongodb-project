import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const edge = process.env.BROWSER_PATH || (process.platform === 'win32'
  ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  : undefined);
const out = path.resolve('docs/evidence/ui/password-recovery');
fs.mkdirSync(out, { recursive:true });

const browser = await chromium.launch({ executablePath:edge, headless:true });
try {
  for (const viewport of [
    {width:1440,height:900,name:'desktop'},
    {width:768,height:1024,name:'tablet'},
    {width:390,height:844,name:'mobile'},
  ]) {
    for (const theme of ['light','dark']) {
      const context = await browser.newContext({viewport:{width:viewport.width,height:viewport.height},isMobile:viewport.width<500,hasTouch:viewport.width<500});
      const page = await context.newPage();
      let requestNumber = 0;
      let resendNumber = 0;
      await page.route('**/api/v1/auth/forgot-password', async route=>{
        requestNumber++;
        const now = Date.now();
        await route.fulfill({status:202,contentType:'application/json',body:JSON.stringify({data:{
          message:'If an eligible account exists, password recovery instructions will be sent.',
          challengeId:`00000000-0000-4000-8000-${String(requestNumber).padStart(12,'0')}`,
          issuedAt:new Date(now).toISOString(),
          expiresAt:new Date(now+15*60*1000).toISOString(),
          resendAvailableAt:new Date(now-1000).toISOString(),
          serverTime:new Date(now).toISOString(),
        }})});
      });
      await page.route('**/api/v1/auth/resend-reset-code', async route=>{
        resendNumber++;
        const now=Date.now();
        await route.fulfill({status:202,contentType:'application/json',body:JSON.stringify({data:{
          challengeId:`00000000-0000-4000-8000-${String(requestNumber+resendNumber).padStart(12,'0')}`,
          issuedAt:new Date(now).toISOString(),
          expiresAt:new Date(now+15*60*1000).toISOString(),
          resendAvailableAt:new Date(now+60*1000).toISOString(),
          serverTime:new Date(now).toISOString(),
        }})});
      });
      await page.goto(`${base}/login`, {waitUntil:'networkidle'});
      await page.evaluate(value=>localStorage.setItem('inventra_theme',value),theme);
      await page.evaluate(value=>document.documentElement.setAttribute('data-theme',value),theme);

      await page.goto(`${base}/forgot-password`, {waitUntil:'networkidle'});
      assert.equal(await page.locator('#recovery-email').count(),1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
      await page.screenshot({path:path.join(out,`forgot-${viewport.name}-${theme}.png`),fullPage:true});

      await page.locator('#recovery-email').fill('alex.morgan@example.test');
      await page.locator('button[type="submit"]').click();
      await page.locator('.recovery-notice').waitFor();
      const registeredFeedback=await page.locator('.recovery-notice').innerText();
      const headingBox=await page.locator('#verify-title').boundingBox();
      const noticeBox=await page.locator('.recovery-notice').boundingBox();
      assert(headingBox && noticeBox && noticeBox.y >= headingBox.y+headingBox.height+8,
        'Recovery notice should sit below the verification heading without overlap');
      assert.match(registeredFeedback,/^Password recovery requested\n\s*\nIf the email address you entered is registered with Inventra,/);
      assert.equal(await page.locator('.recovery-notice').getAttribute('role'),'status');
      assert.equal(await page.locator('.recovery-notice').getAttribute('aria-live'),'polite');
      assert.equal(await page.locator('.sub strong').innerText(),'a***n@example.test');

      await page.getByRole('link',{name:'Change email'}).click();
      await page.locator('#recovery-email').fill('not.registered@example.test');
      await page.locator('button[type="submit"]').click();
      await page.locator('.recovery-notice').waitFor();
      const unregisteredFeedback=await page.locator('.recovery-notice').innerText();
      assert.equal(unregisteredFeedback,registeredFeedback);
      await page.getByRole('button',{name:'Resend code'}).click();
      await page.getByRole('button',{name:/Resend in/}).waitFor();
      assert.equal(await page.locator('.recovery-notice').innerText(),registeredFeedback);
      assert.equal(await page.locator('.sub strong').innerText(),'n***d@example.test');
      await page.screenshot({path:path.join(out,`verify-${viewport.name}-${theme}.png`),fullPage:true});

      await page.evaluate(()=>{
        sessionStorage.setItem('inventra_recovery',JSON.stringify({email:'person@example.com',recovery:{
          challengeId:'00000000-0000-4000-8000-000000000001',
          expiresAt:new Date(Date.now()+15*60*1000).toISOString(),
          resendAvailableAt:new Date(Date.now()+60*1000).toISOString(),
        }}));
      });
      await page.goto(`${base}/verify-reset-code`, {waitUntil:'networkidle'});
      await page.locator('.otp-input').first().waitFor();
      assert.equal(await page.locator('.otp-input').count(),6);
      await page.locator('.otp-input').first().fill('1');

      await page.evaluate(()=>{
        sessionStorage.setItem('inventra_reset',JSON.stringify({email:'person@example.com',
          challengeId:'00000000-0000-4000-8000-000000000001',
          resetToken:'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
          resetTokenExpiresAt:new Date(Date.now()+5*60*1000).toISOString()}));
      });
      await page.goto(`${base}/reset-password`, {waitUntil:'networkidle'});
      await page.locator('#new-password').waitFor();
      await page.screenshot({path:path.join(out,`reset-${viewport.name}-${theme}.png`),fullPage:true});

      await page.goto(`${base}/password-reset-success`, {waitUntil:'networkidle'});
      await page.locator('#success-title').waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
      await page.screenshot({path:path.join(out,`success-${viewport.name}-${theme}.png`),fullPage:true});
      await context.close();
    }
  }
  console.log('Password recovery responsive UI review passed.');
} finally {
  await browser.close();
}
