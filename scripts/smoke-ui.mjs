import { chromium } from '@playwright/test';
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const base='http://localhost:5173';
const browser = await chromium.launch({ executablePath: edge, headless: true });
const ctx = await browser.newContext({ viewport:{width:1360,height:900} });
const page = await ctx.newPage();
const stamp = Date.now();
const sku = `TST-${stamp}`;
async function login(){ await page.goto(base+'/login',{waitUntil:'networkidle'}); await page.fill('#email',process.env.SEED_ADMIN_EMAIL); await page.fill('#password',process.env.SEED_ADMIN_PASSWORD); await page.click('button[type="submit"]'); await page.waitForURL((u)=>!u.toString().includes('/login'),{timeout:15000}); await page.waitForLoadState('networkidle').catch(()=>{}); }
await login();
console.log('login ok');

// create
await page.goto(base+'/products/new',{waitUntil:'networkidle'});
await page.fill('input[placeholder="e.g. HP Pavilion 15"]','Playwright Test Product');
await page.fill('input[placeholder="e.g. LAP-HP-001"]', sku);
await page.fill('input[placeholder="e.g. HP"]','TestBrand');
await page.fill('input[placeholder="0.00"]','123.45');
await page.locator('input[type="number"]').nth(1).fill('10'); // stock
await page.fill('input[placeholder="Phone or email"]','0240000000');
await page.fill('input[value=""] >> nth=0').catch(()=>{});
await page.locator('label:has-text("Supplier name *") + input').fill('Test Supplier');
await page.click('button[type="submit"]');
await page.waitForTimeout(1500);
console.log('after create url', page.url());

// duplicate SKU
await page.goto(base+'/products/new',{waitUntil:'networkidle'});
await page.fill('input[placeholder="e.g. HP Pavilion 15"]','Playwright Duplicate');
await page.fill('input[placeholder="e.g. LAP-HP-001"]', sku);
await page.fill('input[placeholder="e.g. HP"]','TestBrand');
await page.fill('input[placeholder="0.00"]','50.00');
await page.locator('label:has-text("Supplier name *") + input').fill('Test Supplier');
await page.click('button[type="submit"]');
await page.waitForTimeout(1500);
const err = await page.locator('.auth-error').textContent().catch(()=>null);
console.log('duplicate error:', err?.slice(0,80));

// search/filter
await page.goto(base+'/products?search='+encodeURIComponent('Playwright Test'),{waitUntil:'networkidle'});
await page.waitForTimeout(1000);
const rows = await page.locator('table tbody tr').count();
console.log('search rows', rows);

// edit
await page.locator('button[title="Edit"]').first().click();
await page.waitForURL('**/edit',{timeout:10000});
await page.locator('input[placeholder="e.g. HP Pavilion 15"]').fill('Playwright Test Product Edited');
await page.click('button[type="submit"]');
await page.waitForTimeout(1500);
console.log('after edit url', page.url());

// record sale
await page.goto(base+'/sales/new',{waitUntil:'networkidle'});
await page.waitForTimeout(1000);
await page.fill('input[placeholder="Search available products..."]','Playwright Test Product Edited');
await page.waitForTimeout(500);
await page.locator('button.card').first().click();
await page.waitForTimeout(300);
await page.click('button:has-text("Complete sale")');
await page.waitForTimeout(1500);
const toast = await page.locator('.toast').first().textContent().catch(()=>null);
console.log('sale toast:', toast?.slice(0,120));

// cleanup delete created product? need to find it (stock changed by sale)
await page.goto(base+'/products?search='+encodeURIComponent('Playwright Test Product Edited'),{waitUntil:'networkidle'});
await page.waitForTimeout(1000);
const delBtn = page.locator('button[title="Delete"]').first();
if (await delBtn.count()) { await delBtn.click(); await page.locator('.modal').waitFor({timeout:3000}); await page.locator('button:has-text("Delete product")').last().click(); await page.waitForTimeout(1200); console.log('deleted'); }

console.log('done');
await browser.close();
