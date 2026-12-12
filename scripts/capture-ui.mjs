import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';
const base = 'http://localhost:5173';
const out = path.resolve('docs/evidence/ui');
fs.mkdirSync(out, { recursive: true });
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
async function shot(page, name, opts={}) { await page.waitForTimeout(600); await page.screenshot({ path: path.join(out, name), fullPage: !!opts.fullPage }); console.log('shot', name); }
async function login(page){
  await page.goto(base + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  await page.fill('#email', process.env.SEED_ADMIN_EMAIL);
  await page.fill('#password', process.env.SEED_ADMIN_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL((u)=>!u.toString().includes('/login'), {timeout:15000});
  await page.waitForLoadState('networkidle').catch(()=>{});
  await page.waitForTimeout(800);
}

const browser = await chromium.launch({ executablePath: edge, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
const page = await context.newPage();
await page.goto(base + '/login', { waitUntil: 'networkidle' }); await shot(page, '01-login-desktop-light.png', { fullPage: true });
await login(page);
await shot(page, '02-dashboard-desktop-light.png', { fullPage: true });
await page.goto(base + '/products', { waitUntil: 'networkidle' }); await page.waitForTimeout(800); await shot(page, '03-products-desktop-light.png', { fullPage: true });
await page.goto(base + '/products/new', { waitUntil: 'networkidle' }); await shot(page, '04-add-product-desktop-light.png', { fullPage: true });
await page.goto(base + '/products', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
const editBtn = page.locator('button[title="Edit"]').first();
if (await editBtn.count()) { await editBtn.click(); await page.waitForURL('**/edit', {timeout:10000}); await page.waitForLoadState('networkidle').catch(()=>{}); await shot(page, '05-edit-product-desktop-light.png', { fullPage: true }); }
await page.goto(base + '/products', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
const viewBtn = page.locator('button[title="View"]').first();
if (await viewBtn.count()) { await viewBtn.click(); await page.locator('.modal').waitFor({timeout:5000}); await shot(page, '06-product-preview-modal-desktop-light.png'); await page.keyboard.press('Escape'); }
await page.goto(base + '/inventory', { waitUntil: 'networkidle' }); await page.waitForTimeout(800); await shot(page, '07-inventory-desktop-light.png', { fullPage: true });
const adj = page.locator('button:has-text("Adjust")').first();
if (await adj.count()) { await adj.click(); await page.locator('.modal').waitFor({timeout:5000}); await shot(page, '08-stock-adjustment-modal-desktop-light.png'); await page.keyboard.press('Escape'); }
await page.goto(base + '/sales', { waitUntil: 'networkidle' }); await page.waitForTimeout(800); await shot(page, '09-sales-desktop-light.png', { fullPage: true });
const rec = page.locator('button:has-text("Record sale")').first();
if (await rec.count()) { await rec.click(); await page.locator('.modal').waitFor({timeout:5000}); await shot(page, '10-record-sale-modal-desktop-light.png'); await page.keyboard.press('Escape'); }
await page.goto(base + '/analytics', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200); await shot(page, '11-analytics-desktop-light.png', { fullPage: true });
await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
await page.locator('button[aria-label="Toggle theme"]').click(); await page.waitForTimeout(500); await shot(page, '12-dashboard-desktop-dark.png', { fullPage: true });
await page.goto(base + '/products', { waitUntil: 'networkidle' }); await page.waitForTimeout(800); await shot(page, '13-products-desktop-dark.png', { fullPage: true });
await context.close();

const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
const mp = await mctx.newPage(); await login(mp);
await mp.screenshot({ path: path.join(out, '14-dashboard-mobile-light.png'), fullPage: true }); console.log('shot 14-dashboard-mobile-light.png');
await mp.goto(base + '/products', { waitUntil: 'networkidle' }); await mp.waitForTimeout(800); await mp.screenshot({ path: path.join(out, '15-products-mobile-light.png'), fullPage: true }); console.log('shot 15-products-mobile-light.png');
await mp.goto(base + '/products/new', { waitUntil: 'networkidle' }); await mp.waitForTimeout(500); await mp.screenshot({ path: path.join(out, '16-add-product-mobile-light.png'), fullPage: true }); console.log('shot 16-add-product-mobile-light.png');
await mp.goto(base + '/', { waitUntil: 'networkidle' }); await mp.waitForTimeout(500); await mp.screenshot({ path: path.join(out, '17-mobile-navigation-bottom.png'), fullPage: false }); console.log('shot 17-mobile-navigation-bottom.png');
await mctx.close();

const tctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, colorScheme: 'light' });
const tp = await tctx.newPage(); await login(tp);
await tp.screenshot({ path: path.join(out, '18-dashboard-tablet-light.png'), fullPage: true }); console.log('shot 18-dashboard-tablet-light.png');
await tp.goto(base + '/products', { waitUntil: 'networkidle' }); await tp.waitForTimeout(800); await tp.screenshot({ path: path.join(out, '19-products-tablet-light.png'), fullPage: true }); console.log('shot 19-products-tablet-light.png');
await tctx.close();
await browser.close(); console.log('done');
