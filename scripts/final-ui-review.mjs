import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';

const base = 'http://127.0.0.1:5173';
const out = path.resolve('docs/evidence/ui/final-review');
const edge = process.env.BROWSER_PATH || (process.platform === 'win32' ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' : undefined);
fs.mkdirSync(out, { recursive: true });

const results = {
  generatedAt: new Date().toISOString(),
  base,
  widths: [],
  interactions: {},
  files: [],
};

async function login(page) {
  await page.goto(base + '/login', { waitUntil: 'networkidle' });
  await page.waitForSelector('#email');
  await page.screenshot({path:path.join(out, 'login.png')});
  await page.fill('#email', process.env.SEED_ADMIN_EMAIL);
  await page.fill('#password', process.env.SEED_ADMIN_PASSWORD);
  await page.click('button[type="submit"]');
  try {
    await page.waitForURL((u) => !u.toString().includes('/login'), { timeout: 20000 });
  } catch (err) {
    const message = await page.locator('.auth-error').textContent().catch(() => null);
    await page.screenshot({ path: path.join(out, '_login-failure.png'), fullPage: true });
    throw new Error(`Login did not navigate${message ? `: ${message}` : ''}`);
  }
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(700);
}

async function shot(page, name) {
  const file = path.join(out, name);
  await page.screenshot({ path: file, fullPage: true, scale: 'css', animations: 'disabled',
    style: '.mobile-nav {position:absolute;top:calc(100% - 75px);bottom:auto} .app-shell {position:relative}' });
  results.files.push(path.relative(process.cwd(), file));
  return path.relative(process.cwd(), file);
}

async function metrics(page) {
  return page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const qa = (s) => Array.from(document.querySelectorAll(s));
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x:+r.x.toFixed(1), y:+r.y.toFixed(1), width:+r.width.toFixed(1), height:+r.height.toFixed(1) }; };
    const cs = (el, props) => { if (!el) return null; const c = getComputedStyle(el); const o = {}; for (const p of props) o[p] = c[p]; return o; };
    const de = document.documentElement;
    const kpiCards = qa('.kpi-card');
    const kpiValues = qa('.kpi-value');
    const chartCards = qa('.charts-row .chart-card');
    const legendRows = qa('.category-card .legend-row:not(.legend-total)');
    const activeNav = q('.mobile-nav-item.active');
    const mobileHeader = q('.mobile-topbar');
    const mobileNav = q('.mobile-nav');
    const notifButton = qa('button[aria-label^="Notifications"]').find(e => e.offsetWidth);
    const activeSidebar = q('.sidebar .nav-item.active');
    const sidebarNav = q('.sidebar-nav');
    return {
      viewport: { width: innerWidth, height: innerHeight },
      devicePixelRatio,
      zoom: visualViewport.scale,
      theme: de.getAttribute('data-theme'),
      horizontalOverflow: de.scrollWidth - de.clientWidth,
      scroll: { width: de.scrollWidth, clientWidth: de.clientWidth, height: de.scrollHeight },
      greeting: q('.welcome-title')?.textContent?.trim(),
      kpi: {
        columns: q('.kpi-grid') ? getComputedStyle(q('.kpi-grid')).gridTemplateColumns : null,
        heights: kpiCards.map((e) => +e.getBoundingClientRect().height.toFixed(1)),
        labels: kpiCards.map((e) => e.querySelector('.kpi-label')?.textContent?.trim()),
        values: kpiValues.map((e) => e.textContent?.trim()),
        truncatedValues: kpiValues.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent?.trim()),
      },
      charts: {
        columns: q('.charts-row') ? getComputedStyle(q('.charts-row')).gridTemplateColumns : null,
        cards: chartCards.map((e) => ({ title: e.querySelector('.chart-title')?.textContent?.trim(), rect: rect(e), containerType: getComputedStyle(e).containerType })),
      },
      category: {
        total: q('.category-total')?.textContent?.trim(),
        legendCount: legendRows.length,
        sum: legendRows.reduce((n, row) => n + parseInt(row.querySelector('.legend-meta').textContent), 0),
        names: legendRows.map((e) => e.querySelector('.legend-label')?.textContent?.trim()),
        truncatedNames: legendRows.filter((e) => { const l = e.querySelector('.legend-label'); return l && l.scrollWidth > l.clientWidth + 1; }).map((e) => e.querySelector('.legend-label')?.textContent?.trim()),
        percentages: legendRows.map((e) => e.querySelector('.legend-meta')?.textContent?.trim()),
      },
      sidebar: {
        display: q('.sidebar') ? getComputedStyle(q('.sidebar')).display : null,
        scrollbarWidth: sidebarNav ? getComputedStyle(sidebarNav).scrollbarWidth : null,
        activeItem: activeSidebar?.textContent?.trim(),
      },
      mobileHeader: {
        display: mobileHeader ? getComputedStyle(mobileHeader).display : null,
        background: mobileHeader ? getComputedStyle(mobileHeader).backgroundColor : null,
        color: mobileHeader ? getComputedStyle(mobileHeader).color : null,
        height: rect(mobileHeader)?.height ?? null,
      },
      mobileNav: {
        display: mobileNav ? getComputedStyle(mobileNav).display : null,
        background: mobileNav ? getComputedStyle(mobileNav).backgroundColor : null,
        activeColor: activeNav ? getComputedStyle(activeNav).color : null,
        activeBackground: activeNav ? getComputedStyle(activeNav).backgroundColor : null,
        itemHeights: qa('.mobile-nav-item').map((e) => +e.getBoundingClientRect().height.toFixed(1)),
      },
      touch: {
        notif: notifButton ? rect(notifButton) : null,
        navMinHeight: qa('.mobile-nav-item').length ? Math.min(...qa('.mobile-nav-item').map((e) => e.getBoundingClientRect().height)) : null,
      },
      contentPadding: q('.content') ? getComputedStyle(q('.content')).padding : null,
    };
  });
}

async function setRange(page, value) {
  const wait = page.waitForResponse((r) => r.url().includes(`/api/v1/analytics/dashboard?range=${value}`), { timeout: 15000 });
  await page.selectOption('select.date-select', value);
  const { data } = await (await wait).json();
  assert.equal(data.range.days, Number(value));
  for (const field of ['revenuePesewas','orders','units']) {
    assert.equal(data.charts.salesRange.reduce((n, x) => n + x[field], 0), data.range[field]);
  }
  await page.locator('.charts-row .chart-sub').filter({hasText:`Last ${value} days`}).waitFor();
  return page.evaluate(() => ({
    subtitle: document.querySelector('.charts-row .chart-sub')?.textContent?.trim(),
    revenue: document.querySelectorAll('.kpi-value')[2]?.textContent?.trim(),
    description: document.querySelectorAll('.kpi-desc')[2]?.textContent?.trim(),
  }));
}

const browser = await chromium.launch({ executablePath: edge, headless: true });

try {
  const widths = [
    { width: 1440, height: 900, mobile: false },
    { width: 1920, height: 1080, mobile: false },
    { width: 1280, height: 720, mobile: false },
    { width: 1024, height: 768, mobile: false },
    { width: 768, height: 1024, mobile: true },
    { width: 390, height: 844, mobile: true },
    { width: 375, height: 812, mobile: true },
    { width: 320, height: 640, mobile: true },
  ];

  let storageState;
  for (const vp of widths) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
      deviceScaleFactor: vp.mobile ? 2 : 1,
      colorScheme: 'light',
      storageState,
    });
    const page = await context.newPage();
    if (!storageState) {
      await login(page);
      storageState = await context.storageState();
    } else await page.goto(base);
    await page.locator('.category-total').waitFor();
    await page.locator('.category-card .recharts-pie-sector').first().waitFor();

    const key = `${vp.width}x${vp.height}`;
    const lightFile = await shot(page, `dashboard-${key}-light.png`);
    const light = await metrics(page);
    if (vp.mobile) {
      await page.screenshot({path: path.join(out, `viewport-${key}.png`), scale:'css'});
      await page.getByRole('button', {name:/Notifications/}).click();
      const panel = page.locator('.notif-menu');
      await panel.getByText('View activity log').waitFor();
      light.notificationPanel = await panel.boundingBox();
      const {x,y,width,height} = light.notificationPanel;
      assert(x >= 0 && x + width <= vp.width && y >= 58 && y + height <= vp.height - 72);
      await page.keyboard.press('Escape');
      await panel.waitFor({state:'hidden'});
    }

    if (vp.width === 1440) {
      results.interactions.greeting = light.greeting;
      results.interactions.range7 = await setRange(page, '7');
      results.interactions.range90 = await setRange(page, '90');
      results.interactions.range30 = await setRange(page, '30');

      const notifButton = page.locator('.topbar button[aria-label^="Notifications"]');
      await notifButton.click();
      await page.waitForTimeout(300);
      results.interactions.notifications = await page.evaluate(() => ({
        visible: !!document.querySelector('.notif-menu'),
        count: document.querySelector('.notif-badge')?.textContent?.trim(),
        lowStockRows: document.querySelectorAll('.notif-menu .notif-item:not(.static)').length,
        activityRows: document.querySelectorAll('.notif-menu .notif-item.static').length,
      }));
      await page.locator('.notif-menu .notif-item').first().click();
      await page.waitForURL('**/inventory', { timeout: 10000 });
      results.interactions.notificationNavigation = page.url();
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
    }

    const themeButton = vp.mobile
      ? page.locator('.mobile-topbar button[aria-label="Toggle theme"]')
      : page.locator('.topbar button[aria-label="Toggle theme"]');
    await themeButton.click();
    await page.waitForTimeout(500);
    const darkFile = await shot(page, `dashboard-${key}-dark.png`);
    const dark = await metrics(page);

    for (const state of [light, dark]) {
      assert.equal(state.horizontalOverflow, 0, key);
      assert.equal(new Set(state.kpi.heights).size, 1, key);
      assert.deepEqual(state.kpi.truncatedValues, [], key);
      assert.deepEqual(state.category.truncatedNames, [], key);
      assert.equal(state.category.sum, Number(state.category.total));
      assert.equal(state.category.sum, Number(state.kpi.values[0]));
      assert.equal(state.charts.cards[0].rect.y === state.charts.cards[1].rect.y, vp.width >= 768);
      if (vp.mobile) assert(state.touch.notif.width >= 44 && state.touch.navMinHeight >= 44);
    }
    assert.equal(light.theme,'light');
    assert.equal(dark.theme,'dark');
    results.widths.push({ key, lightFile, darkFile, light, dark });
    if (vp.width === 320 || vp.width === 1440) {
      await page.getByRole('button',{name:'Units',exact:true}).click();
      assert.equal(await page.getByRole('button',{name:'Units',exact:true}).getAttribute('aria-pressed'),'true');
      await page.goto(base + '/sales');
      await page.getByRole('button',{name:'Next',exact:true}).click();
      await page.getByText(/^Page 2 of/).waitFor();
      await page.getByLabel('Search sales').fill('DEMO-HISTORICAL-V1-001');
      await page.getByText('1 of 1 sales',{exact:true}).waitFor();
      await page.getByText('Fictional sale',{exact:true}).waitFor();
      await page.screenshot({path:path.join(out, `sales-${key}.png`)});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      await page.goto(base + '/products');
      await page.getByLabel('Category',{exact:true}).selectOption('Laptops');
      await page.waitForURL('**/products?category=Laptops*');
      await page.getByLabel('Sort products').selectOption('pricePesewas:asc');
      await page.waitForURL(/sortBy=pricePesewas/);
      await page.getByText('Price low-high',{exact:true}).waitFor({state:'attached'});
      await page.locator('.product-table tbody tr').first().waitFor();
      assert((await page.locator('.product-table tbody tr td:nth-child(2)').allTextContents()).every(c=>c==='Laptops'));
      await page.screenshot({path:path.join(out, `products-${key}.png`)});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      if (vp.mobile) await page.getByRole('button',{name:'More'}).click();
      else {
        await page.keyboard.press('Control+k');
        assert(await page.getByLabel('Search products',{exact:true}).evaluate(el=>el===document.activeElement));
        await page.locator('.profile-trigger').click();
      }
      await page.getByText('Log out',{exact:true}).click();
      await page.waitForURL('**/login');
    }
    console.log(`captured ${key}`);
    await context.close();
  }
} finally {
  await browser.close();
}

fs.writeFileSync(path.join(out, 'measurements.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify({ files: results.files.length, interactions: results.interactions, widths: results.widths.map((w) => ({ key: w.key, overflow: [w.light.horizontalOverflow, w.dark.horizontalOverflow], kpiHeights: w.light.kpi.heights, truncated: w.light.kpi.truncatedValues, legend: w.light.category.names.length, chartCols: w.light.charts.columns })) }, null, 2));
