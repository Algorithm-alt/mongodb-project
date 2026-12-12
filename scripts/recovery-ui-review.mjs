import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const base = 'http://127.0.0.1:5173';
const edge = process.env.BROWSER_PATH || (process.platform === 'win32'
  ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  : undefined);
const out = path.resolve('docs/evidence/ui/password-recovery');
fs.mkdirSync(out, { recursive:true });

const browser = await chromium.launch({ executablePath:edge, headless:true });
try {
  for (const viewport of [{width:1440,height:900,name:'desktop'},{width:390,height:844,name:'mobile'}]) {
    for (const theme of ['light','dark']) {
      const context = await browser.newContext({viewport:{width:viewport.width,height:viewport.height},isMobile:viewport.width<500,hasTouch:viewport.width<500});
      const page = await context.newPage();
      await page.goto(`${base}/login`, {waitUntil:'networkidle'});
      await page.evaluate(value=>localStorage.setItem('inventra_theme',value),theme);
      await page.evaluate(value=>document.documentElement.setAttribute('data-theme',value),theme);

      await page.goto(`${base}/forgot-password`, {waitUntil:'networkidle'});
      assert.equal(await page.locator('#recovery-email').count(),1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
      await page.screenshot({path:path.join(out,`forgot-${viewport.name}-${theme}.png`),fullPage:true});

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
      await page.screenshot({path:path.join(out,`verify-${viewport.name}-${theme}.png`),fullPage:true});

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
