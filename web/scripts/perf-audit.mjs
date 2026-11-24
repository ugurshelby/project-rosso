import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const BASE = 'http://localhost:3847';

function loadEnv() {
  const raw = readFileSync('.env.local', 'utf8');
  const env = {};
  for (const line of raw.split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 1) continue;
    env[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^['"]|['"]$/g, '');
  }
  return env;
}

const routesToAudit = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Playlists', path: '/playlists' },
  { name: 'Journey', path: '/journey' },
  { name: 'Recap Index', path: '/recap' },
  { name: 'August 2026 Recap', path: '/recap/August 2026' },
  { name: 'Taste', path: '/taste' },
  { name: 'History (Geçmiş)', path: '/gecmis' },
  { name: 'Settings', path: '/settings' },
  { name: 'Profile', path: '/profile' },
];

async function main() {
  const env = loadEnv();
  console.log('Starting Performance & Web Vitals Audit on Rosso (Port 3847)...');
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  // Login
  console.log(`Authenticating as ${env.ROSSO_EMAIL}...`);
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await page.fill('input[type="email"]', env.ROSSO_EMAIL);
  await page.fill('input[type="password"]', env.ROSSO_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 });
  console.log('Authenticated successfully.\n');

  const results = [];

  for (const route of routesToAudit) {
    console.log(`Auditing ${route.name} (${route.path})...`);
    
    // Inject PerformanceObserver before navigation
    await page.addInitScript(() => {
      window.__perfMetrics = {
        lcp: 0,
        cls: 0,
        longTasksCount: 0,
        longTasksTotalDuration: 0,
      };

      try {
        const lcpObserver = new PerformanceObserver((entryList) => {
          const entries = entryList.getEntries();
          const lastEntry = entries[entries.length - 1];
          if (lastEntry) {
            window.__perfMetrics.lcp = lastEntry.startTime;
          }
        });
        lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });

        const clsObserver = new PerformanceObserver((entryList) => {
          for (const entry of entryList.getEntries()) {
            if (!entry.hadRecentInput) {
              window.__perfMetrics.cls += entry.value;
            }
          }
        });
        clsObserver.observe({ type: 'layout-shift', buffered: true });

        const longTaskObserver = new PerformanceObserver((entryList) => {
          for (const entry of entryList.getEntries()) {
            window.__perfMetrics.longTasksCount++;
            window.__perfMetrics.longTasksTotalDuration += entry.duration;
          }
        });
        longTaskObserver.observe({ type: 'longtask', buffered: true });
      } catch (e) {
        // ignore
      }
    });

    const response = await page.goto(`${BASE}${route.path}`, { waitUntil: 'networkidle' });
    const status = response ? response.status() : 0;

    // Settle metrics
    await page.waitForTimeout(1000);

    const timingData = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const resources = performance.getEntriesByType('resource');
      
      let jsBytes = 0;
      let cssBytes = 0;
      let imgBytes = 0;
      let totalBytes = 0;

      for (const res of resources) {
        const size = res.encodedBodySize || res.transferSize || 0;
        totalBytes += size;
        if (res.initiatorType === 'script') jsBytes += size;
        else if (res.initiatorType === 'css' || res.name.endsWith('.css')) cssBytes += size;
        else if (res.initiatorType === 'img' || res.name.match(/\.(webp|png|jpg|jpeg|svg|gif)/i)) imgBytes += size;
      }

      return {
        ttfb: nav ? Math.round(nav.responseStart - nav.requestStart) : 0,
        domInteractive: nav ? Math.round(nav.domInteractive) : 0,
        domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
        loadComplete: nav ? Math.round(nav.loadEventEnd) : 0,
        resourceCount: resources.length,
        totalBytes,
        jsBytes,
        cssBytes,
        imgBytes,
        metrics: window.__perfMetrics || {}
      };
    });

    results.push({
      ...route,
      status,
      ...timingData
    });
  }

  await browser.close();

  console.log('\n========================================================================================');
  console.log('                          ROSSO WEB PERFORMANCE AUDIT REPORT                            ');
  console.log('========================================================================================');
  console.table(results.map(r => ({
    Route: r.name,
    Status: r.status,
    'TTFB (ms)': r.ttfb,
    'DCL (ms)': r.domContentLoaded,
    'LCP (ms)': Math.round(r.metrics.lcp || 0),
    'CLS': Number((r.metrics.cls || 0).toFixed(4)),
    'LongTasks (count/ms)': `${r.metrics.longTasksCount || 0} (${Math.round(r.metrics.longTasksTotalDuration || 0)}ms)`,
    'JS (KB)': Math.round(r.jsBytes / 1024),
    'Total (KB)': Math.round(r.totalBytes / 1024),
  })));
  console.log('========================================================================================\n');
}

main().catch(err => {
  console.error('Audit failed:', err);
  process.exit(1);
});
