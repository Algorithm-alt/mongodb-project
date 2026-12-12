import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const base = 'http://127.0.0.1:5173';
const out = path.resolve('docs/evidence/ui/current-review');
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
fs.mkdirSync(out, { recursive: true });

const results = { generatedAt: new Date().toISOString(), base, desktop: null, mobile: null, tablet: null, files: [] };

async function shot(page, name, fullPage = true) {
  await page.waitForTimeout(700);
  const file = path.join(out, name);
  await page.screenshot({ path: file, fullPage });
  results.files.push(path.relative(process.cwd(), file));
  console.log('shot', file);
}

async function login(page) {
  await page.goto(base + '/login', { waitUntil: 'networkidle' });
  await page.fill('#email', process.env.SEED_ADMIN_EMAIL);
  await page.fill('#password', process.env.SEED_ADMIN_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.toString().includes('/login'), { timeout: 20000 });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(900);
}

function rectOf(el) {
  const r = el.getBoundingClientRect();
  return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1), docTop: +(r.top + window.scrollY).toFixed(1) };
}

async function measureDashboard(page) {
  return page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const qa = (s) => Array.from(document.querySelectorAll(s));
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x:+r.x.toFixed(1), y:+r.y.toFixed(1), width:+r.width.toFixed(1), height:+r.height.toFixed(1), docTop:+(r.top+window.scrollY).toFixed(1) }; };
    const cs = (el, props) => { if (!el) return null; const c = getComputedStyle(el); const o = {}; for (const p of props) o[p] = c[p]; return o; };
    const sidebar = q('.sidebar');
    const topbar = q('.topbar');
    const welcome = q('.welcome-title');
    const kpis = qa('.kpi-card');
    const charts = qa('.chart-card');
    const insights = q('.insights-card');
    const lists = qa('.alerts-row .list-card');
    const tableCard = q('.table-card');
    const analyticsRow = q('.analytics-row');
    const content = q('.content');
    const recentHeading = qa('h2').find((h) => h.textContent?.trim() === 'Recent Products');
    const recentSection = recentHeading ? recentHeading.closest('section') : null;
    const headings = qa('.dashboard h2').map((h) => h.textContent?.trim());
    const de = document.documentElement;
    return {
      viewport: { width: innerWidth, height: innerHeight },
      sidebar: { rect: rect(sidebar), display: sidebar ? getComputedStyle(sidebar).display : null, position: sidebar ? getComputedStyle(sidebar).position : null },
      topbar: { rect: rect(topbar), display: topbar ? getComputedStyle(topbar).display : null, heightVar: getComputedStyle(document.documentElement).getPropertyValue('--header-height').trim() },
      welcome: { rect: rect(welcome), style: cs(welcome, ['fontSize','fontWeight','lineHeight','letterSpacing']) },
      kpiGrid: { rect: rect(q('.kpi-grid')), columns: q('.kpi-grid') ? getComputedStyle(q('.kpi-grid')).gridTemplateColumns : null, gap: q('.kpi-grid') ? getComputedStyle(q('.kpi-grid')).gap : null },
      kpiCards: kpis.map((e) => ({ rect: rect(e), label: e.querySelector('.kpi-label')?.textContent, value: e.querySelector('.kpi-value')?.textContent })),
      analyticsRow: { rect: rect(analyticsRow), columns: analyticsRow ? getComputedStyle(analyticsRow).gridTemplateColumns : null, gap: analyticsRow ? getComputedStyle(analyticsRow).gap : null },
      charts: charts.map((e) => ({ rect: rect(e), title: e.querySelector('.chart-title')?.textContent })),
      insights: { rect: rect(insights) },
      listCards: lists.map((e) => ({ rect: rect(e), title: e.querySelector('.list-title')?.textContent })),
      recentProducts: { rect: rect(tableCard), docTop: rect(recentSection)?.docTop ?? rect(tableCard)?.docTop ?? null, headingDocTop: recentHeading ? +(recentHeading.getBoundingClientRect().top + window.scrollY).toFixed(1) : null },
      sectionOrder: headings,
      content: { rect: rect(content), padding: content ? getComputedStyle(content).padding : null, maxWidth: content ? getComputedStyle(content).maxWidth : null },
      document: { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, horizontalOverflow: de.scrollWidth - de.clientWidth, scrollHeight: de.scrollHeight },
      dashboardGap: q('.dashboard') ? getComputedStyle(q('.dashboard')).gap : null,
      cssVars: {
        sidebarWidth: getComputedStyle(document.documentElement).getPropertyValue('--sidebar-width').trim(),
        headerHeight: getComputedStyle(document.documentElement).getPropertyValue('--header-height').trim(),
        contentPadding: getComputedStyle(document.documentElement).getPropertyValue('--content-padding').trim()
      }
    };
  });
}

async function mobileState(page) {
  return page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { width:+r.width.toFixed(1), height:+r.height.toFixed(1), x:+r.x.toFixed(1), y:+r.y.toFixed(1) }; };
    const de = document.documentElement;
    const nav = q('.mobile-nav');
    return {
      viewport: { width: innerWidth, height: innerHeight },
      sidebarDisplay: q('.sidebar') ? getComputedStyle(q('.sidebar')).display : null,
      topbarDisplay: q('.topbar') ? getComputedStyle(q('.topbar')).display : null,
      mobileTopbarDisplay: q('.mobile-topbar') ? getComputedStyle(q('.mobile-topbar')).display : null,
      mobileNavDisplay: nav ? getComputedStyle(nav).display : null,
      mobileNavRect: rect(nav),
      mobileNavColumns: q('.mobile-nav-inner') ? getComputedStyle(q('.mobile-nav-inner')).gridTemplateColumns : null,
      mobileNavLabels: Array.from(document.querySelectorAll('.mobile-nav-item')).map((e) => e.textContent?.trim()),
      kpiColumns: q('.kpi-grid') ? getComputedStyle(q('.kpi-grid')).gridTemplateColumns : null,
      contentPadding: q('.content') ? getComputedStyle(q('.content')).padding : null,
      horizontalOverflow: de.scrollWidth - de.clientWidth,
      scrollWidth: de.scrollWidth,
      clientWidth: de.clientWidth
    };
  });
}

async function overflow(page) {
  return page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
}

const browser = await chromium.launch({ executablePath: edge, headless: true });

try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  const page = await desktop.newPage();
  await page.goto(base + '/login', { waitUntil: 'networkidle' });
  await shot(page, '01-login-desktop.png');
  await login(page);
  await shot(page, '02-dashboard-desktop.png');
  results.desktop = await measureDashboard(page);

  for (const [route, name] of [['/products', '03-products-desktop.png'], ['/inventory', '04-inventory-desktop.png'], ['/sales', '05-sales-desktop.png'], ['/analytics', '06-analytics-desktop.png']]) {
    await page.goto(base + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    results.desktop[route] = await overflow(page);
    await shot(page, name);
  }

  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.locator('button[aria-label="Toggle theme"]').first().click();
  await page.waitForTimeout(600);
  await shot(page, '07-dashboard-desktop-dark.png');
  results.desktop.darkTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await desktop.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light', isMobile: true, deviceScaleFactor: 2 });
  const mp = await mobile.newPage();
  await login(mp);
  await shot(mp, '08-dashboard-mobile.png');
  results.mobile = { dashboard: await mobileState(mp), routes: {} };
  for (const [route, name] of [['/products', '09-products-mobile.png'], ['/products/new', '10-product-form-mobile.png'], ['/sales', '11-sales-mobile.png']]) {
    await mp.goto(base + route, { waitUntil: 'networkidle' });
    await mp.waitForTimeout(700);
    results.mobile.routes[route] = await overflow(mp);
    await shot(mp, name);
  }
  await mobile.close();

  const tablet = await browser.newContext({ viewport: { width: 768, height: 1024 }, colorScheme: 'light' });
  const tp = await tablet.newPage();
  await login(tp);
  await shot(tp, '12-dashboard-tablet.png');
  results.tablet = { dashboard: await mobileState(tp), overflow: await overflow(tp) };
  await tablet.close();
} finally {
  await browser.close();
}

fs.writeFileSync(path.join(out, 'measurements.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
